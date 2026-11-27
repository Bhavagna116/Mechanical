import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["ADMIN"]);
    const [configs, positions, sessions] = await Promise.all([
      prisma.interviewConfig.findMany({
        include: {
          examination: { select: { id: true, title: true } },
          jobPosition: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.jobPosition.findMany({ orderBy: { title: "asc" } }),
      prisma.interviewSession.findMany({
        include: {
          student: { select: { fullName: true, rollNumber: true, batch: true } },
          jobPosition: { select: { title: true } },
          attempt: { select: { warningCount: true, proctorTerminated: true } },
          transcripts: { orderBy: { timestamp: "asc" } },
          evaluation: true,
        },
        orderBy: { startedAt: "desc" },
        take: 30,
      }),
    ]);

    return NextResponse.json({ configs, positions, sessions });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to load interview configs" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const body = await req.json();

    // Support either updating an InterviewConfig OR adding Human Review notes/score to AIEvaluation
    if (body.evaluationId) {
      const updatedEval = await prisma.aIEvaluation.update({
        where: { id: body.evaluationId },
        data: {
          humanReviewRequested: Boolean(body.humanReviewRequested ?? true),
          humanReviewerNotes: body.humanReviewerNotes ?? null,
          humanAdjustedScore:
            body.humanAdjustedScore !== undefined && body.humanAdjustedScore !== ""
              ? Number(body.humanAdjustedScore)
              : null,
        },
      });

      await logAudit({
        userId: session.userId,
        action: "HUMAN_REVIEW_INTERVIEW",
        entityType: "AIEvaluation",
        entityId: updatedEval.id,
        details: { adjustedScore: updatedEval.humanAdjustedScore },
      });

      return NextResponse.json({ evaluation: updatedEval });
    }

    if (!body.configId) {
      return NextResponse.json({ error: "configId or evaluationId is required" }, { status: 400 });
    }

    const updated = await prisma.interviewConfig.update({
      where: { id: body.configId },
      data: {
        jobPositionId: body.jobPositionId ?? undefined,
        durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : undefined,
        difficulty: body.difficulty ?? undefined,
        enableResumeQuestions:
          typeof body.enableResumeQuestions === "boolean"
            ? body.enableResumeQuestions
            : undefined,
        predefinedQuestionsJson: body.predefinedQuestions
          ? JSON.stringify(body.predefinedQuestions)
          : undefined,
      },
    });

    await logAudit({
      userId: session.userId,
      action: "UPDATE_INTERVIEW_CONFIG",
      entityType: "InterviewConfig",
      entityId: updated.id,
    });

    return NextResponse.json({ config: updated });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to update interview settings" }, { status: 500 });
  }
}
