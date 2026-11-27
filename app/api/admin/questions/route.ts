import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const sectionType = searchParams.get("sectionType");
    const difficulty = searchParams.get("difficulty");
    const subject = searchParams.get("subject");

    const where: Record<string, unknown> = {};
    if (sectionType && sectionType !== "ALL") where.sectionType = sectionType;
    if (difficulty && difficulty !== "ALL") where.difficulty = difficulty;
    if (subject && subject !== "ALL") where.subject = subject;

    const questions = await prisma.question.findMany({
      where,
      include: { options: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ questions });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to load questions" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const body = await req.json();
    const rows = Array.isArray(body.questions) ? body.questions : [body];

    let createdCount = 0;
    for (const q of rows) {
      if (!q.questionText || !q.sectionType) continue;

      const optionsData = Array.isArray(q.options)
        ? q.options.map((o: { label?: string; text: string; isCorrect?: boolean }, idx: number) => ({
            optionLabel: o.label || ["A", "B", "C", "D"][idx] || String(idx + 1),
            optionText: String(o.text || ""),
            isCorrect: Boolean(o.isCorrect),
          }))
        : undefined;

      await prisma.question.create({
        data: {
          sectionType: String(q.sectionType).toUpperCase(),
          subject: String(q.subject || "General"),
          topic: String(q.topic || "Core"),
          difficulty: String(q.difficulty || "MODERATE").toUpperCase(),
          questionType: String(q.questionType || "MCQ").toUpperCase(),
          questionText: String(q.questionText),
          numericalAnswer: q.numericalAnswer !== undefined && q.numericalAnswer !== "" ? Number(q.numericalAnswer) : null,
          numericalTolerance: q.numericalTolerance ? Number(q.numericalTolerance) : 0.05,
          explanation: String(q.explanation || ""),
          marks: Number(q.marks || 2),
          isSeedData: false,
          options: optionsData && optionsData.length > 0 ? { create: optionsData } : undefined,
        },
      });
      createdCount++;
    }

    await logAudit({
      userId: session.userId,
      action: rows.length > 1 ? "BULK_IMPORT_QUESTIONS" : "CREATE_QUESTION",
      entityType: "Question",
      details: { createdCount },
    });

    return NextResponse.json({ createdCount }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Create question error:", err);
    return NextResponse.json({ error: "Failed to create question" }, { status: 500 });
  }
}
