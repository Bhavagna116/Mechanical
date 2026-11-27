import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const branch = searchParams.get("branch");
    const batch = searchParams.get("batch");
    const examinationId = searchParams.get("examinationId");

    const where: Record<string, unknown> = {};
    if (examinationId && examinationId !== "ALL") where.examinationId = examinationId;
    if ((branch && branch !== "ALL") || (batch && batch !== "ALL")) {
      where.student = {
        ...(branch && branch !== "ALL" ? { branch } : {}),
        ...(batch && batch !== "ALL" ? { batch } : {}),
      };
    }

    const results = await prisma.examResult.findMany({
      where,
      include: {
        student: {
          include: {
            user: { select: { email: true } },
            shortlists: { orderBy: { updatedAt: "desc" }, take: 1 },
          },
        },
        examination: { select: { id: true, title: true } },
      },
      orderBy: { totalScore: "desc" },
    });

    const ranked = results.map((r, idx) => ({
      ...r,
      computedRank: idx + 1,
    }));

    return NextResponse.json({ results: ranked });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to fetch results" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const { studentId, examinationId, resultId, status, notes } = await req.json();

    if (!studentId || !status) {
      return NextResponse.json({ error: "studentId and status are required" }, { status: 400 });
    }

    const existing = await prisma.shortlistRecord.findFirst({
      where: { studentId, ...(examinationId ? { examinationId } : {}) },
    });

    const record = existing
      ? await prisma.shortlistRecord.update({
          where: { id: existing.id },
          data: { status, notes: notes ?? existing.notes, updatedById: session.profileId || null },
        })
      : await prisma.shortlistRecord.create({
          data: {
            studentId,
            examinationId: examinationId || null,
            resultId: resultId || null,
            status,
            notes: notes || "",
            updatedById: session.profileId || null,
          },
        });

    await logAudit({
      userId: session.userId,
      action: "UPDATE_SHORTLIST",
      entityType: "ShortlistRecord",
      entityId: record.id,
      details: { studentId, status },
    });

    return NextResponse.json({ shortlist: record });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to update shortlist status" }, { status: 500 });
  }
}
