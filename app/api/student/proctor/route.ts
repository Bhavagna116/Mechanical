import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

const MAX_WARNINGS = 3;

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const { searchParams } = new URL(req.url);
    const attemptId = searchParams.get("attemptId");
    if (!attemptId) {
      return NextResponse.json({ error: "attemptId is required" }, { status: 400 });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      select: {
        id: true,
        studentId: true,
        warningCount: true,
        proctorTerminated: true,
      },
    });

    if (!attempt || attempt.studentId !== session.profileId) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }

    return NextResponse.json({
      warningCount: attempt.warningCount,
      maxWarnings: MAX_WARNINGS,
      terminated: attempt.proctorTerminated,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to fetch proctor state" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const { attemptId, reason, stage } = await req.json();

    if (!attemptId) {
      return NextResponse.json({ error: "attemptId is required" }, { status: 400 });
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
    });

    if (!attempt || attempt.studentId !== session.profileId) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }

    if (attempt.status === "COMPLETED") {
      return NextResponse.json({
        warningCount: attempt.warningCount,
        maxWarnings: MAX_WARNINGS,
        terminated: attempt.proctorTerminated,
      });
    }

    const nextCount = Math.min(MAX_WARNINGS, attempt.warningCount + 1);
    const terminated = nextCount >= MAX_WARNINGS;

    const events = JSON.parse(attempt.proctorEventsJson || "[]");
    events.push({
      warningNumber: nextCount,
      stage: stage || "ASSESSMENT",
      reason: reason || "Tab switch or focus loss detected",
      timestamp: new Date().toISOString(),
    });

    await prisma.examAttempt.update({
      where: { id: attemptId },
      data: {
        warningCount: nextCount,
        proctorEventsJson: JSON.stringify(events),
        proctorTerminated: terminated,
      },
    });

    await logAudit({
      userId: session.userId,
      action: "PROCTOR_WARNING",
      entityType: "ExamAttempt",
      entityId: attemptId,
      details: { warningCount: nextCount, stage, reason, terminated },
    });

    return NextResponse.json({
      warningCount: nextCount,
      maxWarnings: MAX_WARNINGS,
      terminated,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Proctor warning error:", err);
    return NextResponse.json({ error: "Failed to record warning" }, { status: 500 });
  }
}
