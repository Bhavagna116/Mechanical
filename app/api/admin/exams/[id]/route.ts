import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const { id } = await params;
    const body = await req.json();

    const exam = await prisma.examination.update({
      where: { id },
      data: {
        isEnabled: typeof body.isEnabled === "boolean" ? body.isEnabled : undefined,
        isPublished: typeof body.isPublished === "boolean" ? body.isPublished : undefined,
        title: body.title ?? undefined,
        durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : undefined,
        passingPercentage: body.passingPercentage ? Number(body.passingPercentage) : undefined,
        negativeMarking: body.negativeMarking !== undefined ? Number(body.negativeMarking) : undefined,
      },
    });

    await logAudit({
      userId: session.userId,
      action: "UPDATE_EXAMINATION",
      entityType: "Examination",
      entityId: id,
      details: body,
    });

    return NextResponse.json({ exam });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to update examination" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const { id } = await params;
    await prisma.examination.delete({ where: { id } });

    await logAudit({
      userId: session.userId,
      action: "DELETE_EXAMINATION",
      entityType: "Examination",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to delete examination" }, { status: 500 });
  }
}
