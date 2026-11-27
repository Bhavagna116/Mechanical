import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";
import { PREDEFINED_INTERVIEW_QUESTIONS } from "@/lib/ai-service";

export async function GET() {
  try {
    await requireAuth(["ADMIN"]);
    const [exams, positions] = await Promise.all([
      prisma.examination.findMany({
        include: {
          sections: { orderBy: { orderIndex: "asc" } },
          jobPosition: true,
          _count: { select: { attempts: true, results: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.jobPosition.findMany({ orderBy: { title: "asc" } }),
    ]);
    return NextResponse.json({ exams, positions });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to load exams" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const body = await req.json();

    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "Examination title is required." }, { status: 400 });
    }

    const exam = await prisma.examination.create({
      data: {
        title,
        description: String(body.description || "Mechanical Engineering Recruitment Assessment"),
        durationMinutes: Number(body.durationMinutes || 90),
        totalMarks: Number(body.totalMarks || 100),
        passingPercentage: Number(body.passingPercentage || 50),
        negativeMarking: Number(body.negativeMarking || 0),
        randomizeQuestions: Boolean(body.randomizeQuestions ?? true),
        difficultyFilter: String(body.difficultyFilter || "ALL"),
        startDate: body.startDate ? new Date(body.startDate) : null,
        endDate: body.endDate ? new Date(body.endDate) : null,
        isEnabled: Boolean(body.isEnabled ?? true),
        isPublished: Boolean(body.isPublished ?? true),
        jobPositionId: body.jobPositionId || null,
        createdById: session.profileId || null,
        sections: {
          create: [
            {
              name: "Section 1: General Aptitude",
              sectionType: "APTITUDE",
              orderIndex: 1,
              maxMarks: Number(body.aptitudeMarks ?? 20),
              questionCount: Number(body.aptitudeCount ?? 10),
              durationMinutes: 20,
            },
            {
              name: "Section 2: Logical Reasoning",
              sectionType: "REASONING",
              orderIndex: 2,
              maxMarks: Number(body.reasoningMarks ?? 15),
              questionCount: Number(body.reasoningCount ?? 10),
              durationMinutes: 15,
            },
            {
              name: "Section 3: Mechanical Engineering Core",
              sectionType: "MECHANICAL",
              orderIndex: 3,
              maxMarks: Number(body.mechanicalMarks ?? 30),
              questionCount: Number(body.mechanicalCount ?? 15),
              durationMinutes: 30,
            },
            {
              name: "Section 4: English Language & Communication",
              sectionType: "ENGLISH",
              orderIndex: 4,
              maxMarks: Number(body.englishMarks ?? 15),
              questionCount: Number(body.englishCount ?? 6),
              durationMinutes: 15,
            },
            {
              name: "Section 5: AI-Powered Video Interview",
              sectionType: "AI_INTERVIEW",
              orderIndex: 5,
              maxMarks: Number(body.interviewMarks ?? 20),
              questionCount: 8,
              durationMinutes: 15,
            },
          ],
        },
      },
      include: { sections: true, jobPosition: true },
    });

    await prisma.interviewConfig.create({
      data: {
        examinationId: exam.id,
        jobPositionId: exam.jobPositionId,
        durationMinutes: 15,
        difficulty: exam.difficultyFilter === "ALL" ? "MODERATE" : exam.difficultyFilter,
        enableResumeQuestions: true,
        requireConsent: true,
        predefinedQuestionsJson: JSON.stringify(PREDEFINED_INTERVIEW_QUESTIONS),
      },
    });

    await logAudit({
      userId: session.userId,
      action: "CREATE_EXAMINATION",
      entityType: "Examination",
      entityId: exam.id,
      details: { title: exam.title },
    });

    return NextResponse.json({ exam }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Create exam error:", err);
    return NextResponse.json({ error: "Failed to create examination" }, { status: 500 });
  }
}
