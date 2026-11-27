import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const { attemptId, questionId, sectionId, selectedOptionId, numericalResponse, descriptiveResponse } =
      await req.json();

    if (!attemptId || !questionId || !sectionId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const attempt = await prisma.examAttempt.findUnique({ where: { id: attemptId } });
    if (!attempt || attempt.studentId !== session.profileId) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }

    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Examination already submitted" }, { status: 400 });
    }

    const response = await prisma.studentResponse.upsert({
      where: {
        attemptId_questionId: { attemptId, questionId },
      },
      update: {
        selectedOptionId: selectedOptionId ?? null,
        numericalResponse:
          numericalResponse !== undefined && numericalResponse !== "" && numericalResponse !== null
            ? Number(numericalResponse)
            : null,
        descriptiveResponse: descriptiveResponse ?? null,
      },
      create: {
        attemptId,
        studentId: session.profileId,
        questionId,
        sectionId,
        selectedOptionId: selectedOptionId ?? null,
        numericalResponse:
          numericalResponse !== undefined && numericalResponse !== "" && numericalResponse !== null
            ? Number(numericalResponse)
            : null,
        descriptiveResponse: descriptiveResponse ?? null,
      },
    });

    return NextResponse.json({ saved: true, savedAt: response.savedAt });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Autosave failed" }, { status: 500 });
  }
}
