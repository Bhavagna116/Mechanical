import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["ADMIN"]);

    const [
      totalStudents,
      totalExams,
      activeAttempts,
      totalAttempts,
      completedResults,
      shortlistedCount,
      improvementCount,
      liveAttemptsList,
      auditLogs,
      questionGroups,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.examination.count(),
      prisma.examAttempt.count({ where: { status: "IN_PROGRESS" } }),
      prisma.examAttempt.count(),
      prisma.examResult.findMany({
        include: {
          student: { select: { fullName: true, rollNumber: true, batch: true, branch: true } },
          examination: { select: { title: true } },
        },
        orderBy: { totalScore: "desc" },
      }),
      prisma.shortlistRecord.count({ where: { status: "SHORTLISTED" } }),
      prisma.shortlistRecord.count({ where: { status: "TRAINING_REQUIRED" } }),
      prisma.examAttempt.findMany({
        where: { status: { in: ["IN_PROGRESS", "EXAM_SUBMITTED"] } },
        include: {
          student: { select: { fullName: true, rollNumber: true, batch: true } },
          examination: { select: { title: true } },
          _count: { select: { responses: true } },
        },
        orderBy: { startedAt: "desc" },
        take: 15,
      }),
      prisma.auditLog.findMany({
        include: { user: { select: { email: true, role: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.question.groupBy({
        by: ["sectionType"],
        _count: { id: true },
      }),
    ]);

    const n = completedResults.length || 1;
    const avgAptitude = round1(completedResults.reduce((s, r) => s + r.aptitudeScore, 0) / n);
    const avgReasoning = round1(completedResults.reduce((s, r) => s + r.reasoningScore, 0) / n);
    const avgMechanical = round1(completedResults.reduce((s, r) => s + r.mechanicalScore, 0) / n);
    const avgEnglish = round1(completedResults.reduce((s, r) => s + r.englishScore, 0) / n);
    const avgInterview = round1(completedResults.reduce((s, r) => s + r.interviewScore, 0) / n);

    const completionRate =
      totalAttempts > 0 ? round1((completedResults.length / totalAttempts) * 100) : 0;

    // Performance distribution buckets
    const distMap: Record<string, number> = {
      "90-100%": 0,
      "75-89%": 0,
      "60-74%": 0,
      "50-59%": 0,
      "<50%": 0,
    };
    for (const r of completedResults) {
      if (r.percentage >= 90) distMap["90-100%"]++;
      else if (r.percentage >= 75) distMap["75-89%"]++;
      else if (r.percentage >= 60) distMap["60-74%"]++;
      else if (r.percentage >= 50) distMap["50-59%"]++;
      else distMap["<50%"]++;
    }
    const performanceDistribution = Object.entries(distMap).map(([range, count]) => ({
      range,
      count,
    }));

    // Subject-wise normalized % performance
    const subjectPerformance = [
      { subject: "Aptitude (20)", avgScore: avgAptitude, maxMarks: 20, pct: round1((avgAptitude / 20) * 100) },
      { subject: "Reasoning (15)", avgScore: avgReasoning, maxMarks: 15, pct: round1((avgReasoning / 15) * 100) },
      { subject: "Mechanical (30)", avgScore: avgMechanical, maxMarks: 30, pct: round1((avgMechanical / 30) * 100) },
      { subject: "English (15)", avgScore: avgEnglish, maxMarks: 15, pct: round1((avgEnglish / 15) * 100) },
      { subject: "AI Interview (20)", avgScore: avgInterview, maxMarks: 20, pct: round1((avgInterview / 20) * 100) },
    ];

    // Batch-wise performance
    const batchBuckets: Record<string, { sum: number; count: number }> = {};
    for (const r of completedResults) {
      const b = r.student.batch || "Unknown";
      if (!batchBuckets[b]) batchBuckets[b] = { sum: 0, count: 0 };
      batchBuckets[b].sum += r.percentage;
      batchBuckets[b].count++;
    }
    const batchPerformance = Object.entries(batchBuckets).map(([batch, data]) => ({
      batch,
      avgPercentage: round1(data.sum / data.count),
      students: data.count,
    }));

    // Interview scores & overall ranking
    const interviewScores = completedResults.slice(0, 10).map((r) => ({
      name: r.student.fullName.split(" ")[0],
      interviewScore: r.interviewScore,
      totalScore: r.totalScore,
    }));

    const overallRanking = completedResults.slice(0, 10).map((r, idx) => ({
      rank: idx + 1,
      studentName: r.student.fullName,
      rollNumber: r.student.rollNumber,
      batch: r.student.batch,
      totalScore: r.totalScore,
      percentage: r.percentage,
      grade: r.grade,
      isTestRecord: r.isTestRecord,
    }));

    return NextResponse.json({
      stats: {
        totalStudents,
        totalExams,
        studentsCurrentlyTaking: activeAttempts,
        completionRate,
        avgAptitude: completedResults.length ? avgAptitude : 0,
        avgReasoning: completedResults.length ? avgReasoning : 0,
        avgMechanical: completedResults.length ? avgMechanical : 0,
        avgEnglish: completedResults.length ? avgEnglish : 0,
        avgInterview: completedResults.length ? avgInterview : 0,
        shortlistedCount,
        improvementCount,
      },
      charts: {
        performanceDistribution,
        subjectPerformance,
        batchPerformance,
        interviewScores,
      },
      overallRanking,
      liveAttempts: liveAttemptsList,
      auditLogs,
      questionCountsBySection: Object.fromEntries(
        questionGroups.map((g) => [g.sectionType, g._count.id])
      ),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Admin dashboard error:", err);
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}
