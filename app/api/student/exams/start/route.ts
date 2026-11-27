import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const { examinationId } = await req.json();

    if (!examinationId) {
      return NextResponse.json({ error: "examinationId is required" }, { status: 400 });
    }

    const exam = await prisma.examination.findUnique({
      where: { id: examinationId },
      include: { sections: { orderBy: { orderIndex: "asc" } } },
    });

    if (!exam || !exam.isEnabled || !exam.isPublished) {
      return NextResponse.json({ error: "Examination is not available." }, { status: 404 });
    }

    // Check existing active or completed attempt
    let attempt = await prisma.examAttempt.findFirst({
      where: { studentId: session.profileId, examinationId },
      orderBy: { startedAt: "desc" },
    });

    if (attempt && attempt.status === "COMPLETED") {
      return NextResponse.json(
        { error: "You have already completed this examination.", attemptId: attempt.id, status: "COMPLETED" },
        { status: 409 }
      );
    }

    if (attempt && attempt.status === "EXAM_SUBMITTED") {
      return NextResponse.json({
        attempt,
        redirectToInterview: true,
      });
    }

    const writtenSections = exam.sections.filter((s) => s.sectionType !== "AI_INTERVIEW");

    if (!attempt) {
      const orderMap: Record<string, string[]> = {};
      for (const sec of writtenSections) {
        const qWhere: Record<string, unknown> = { sectionType: sec.sectionType };
        if (exam.difficultyFilter && exam.difficultyFilter !== "ALL") {
          qWhere.difficulty = exam.difficultyFilter;
        }
        const pool = await prisma.question.findMany({
          where: qWhere,
          select: { id: true },
        });
        const ids = pool.map((p) => p.id);
        if (exam.randomizeQuestions) {
          for (let i = ids.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [ids[i], ids[j]] = [ids[j], ids[i]];
          }
        }
        orderMap[sec.id] = ids.slice(0, sec.questionCount);
      }

      const expiresAt = new Date(Date.now() + exam.durationMinutes * 60 * 1000);
      attempt = await prisma.examAttempt.create({
        data: {
          studentId: session.profileId,
          examinationId,
          status: "IN_PROGRESS",
          questionOrderJson: JSON.stringify(orderMap),
          expiresAt,
        },
      });

      await logAudit({
        userId: session.userId,
        action: "START_EXAM",
        entityType: "ExamAttempt",
        entityId: attempt.id,
        details: { examinationId },
      });
    }

    const orderMap: Record<string, string[]> = JSON.parse(attempt.questionOrderJson || "{}");
    const allQIds = Object.values(orderMap).flat();

    const questionsRaw = await prisma.question.findMany({
      where: { id: { in: allQIds } },
      include: {
        options: {
          select: { id: true, optionLabel: true, optionText: true }, // NEVER expose isCorrect!
          orderBy: { optionLabel: "asc" },
        },
      },
    });

    const qById = new Map(questionsRaw.map((q) => [q.id, q]));
    const sectionsWithQuestions = writtenSections.map((sec) => ({
      ...sec,
      questions: (orderMap[sec.id] || [])
        .map((id) => qById.get(id))
        .filter(Boolean)
        .map((q) => ({
          id: q!.id,
          sectionType: q!.sectionType,
          subject: q!.subject,
          topic: q!.topic,
          difficulty: q!.difficulty,
          questionType: q!.questionType,
          questionText: q!.questionText,
          marks: q!.marks,
          options: q!.options,
        })),
    }));

    const savedResponses = await prisma.studentResponse.findMany({
      where: { attemptId: attempt.id },
      select: {
        questionId: true,
        selectedOptionId: true,
        numericalResponse: true,
        descriptiveResponse: true,
      },
    });

    return NextResponse.json({
      attempt: {
        id: attempt.id,
        status: attempt.status,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
      },
      examination: {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        negativeMarking: exam.negativeMarking,
      },
      sections: sectionsWithQuestions,
      savedResponses,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Start exam error:", err);
    return NextResponse.json({ error: "Failed to start examination" }, { status: 500 });
  }
}
