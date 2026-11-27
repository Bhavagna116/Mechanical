import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireAuth(["STUDENT"]);

    const results = await prisma.examResult.findMany({
      where: { studentId: session.profileId },
      include: {
        student: {
          include: {
            user: { select: { email: true } },
            profile: true,
          },
        },
        examination: { select: { title: true, passingPercentage: true } },
        attempt: {
          include: {
            interviewSession: {
              include: {
                evaluation: true,
                jobPosition: { select: { title: true } },
                transcripts: { orderBy: { timestamp: "asc" } },
              },
            },
          },
        },
      },
      orderBy: { generatedAt: "desc" },
    });

    // Compute dynamic rank for each result
    const allResults = await prisma.examResult.findMany({
      select: { id: true, examinationId: true, totalScore: true },
      orderBy: { totalScore: "desc" },
    });

    const enriched = results.map((r) => {
      const sameExam = allResults.filter((x) => x.examinationId === r.examinationId);
      const rank = sameExam.findIndex((x) => x.id === r.id) + 1;
      return { ...r, computedRank: rank || 1, totalParticipants: sameExam.length };
    });

    return NextResponse.json({ results: enriched });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to load results" }, { status: 500 });
  }
}
