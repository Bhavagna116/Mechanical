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

    const student = await prisma.student.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (typeof body.isActive === "boolean") {
      await prisma.user.update({
        where: { id: student.userId },
        data: { isActive: body.isActive },
      });
    }

    const updated = await prisma.student.update({
      where: { id },
      data: {
        fullName: body.fullName ?? student.fullName,
        phone: body.phone !== undefined ? body.phone : student.phone,
        branch: body.branch ?? student.branch,
        batch: body.batch ?? student.batch,
        semester: body.semester ?? student.semester,
        cgpa: body.cgpa !== undefined ? (body.cgpa ? Number(body.cgpa) : null) : student.cgpa,
        college: body.college !== undefined ? body.college : student.college,
      },
      include: { user: { select: { email: true, isActive: true } } },
    });

    await logAudit({
      userId: session.userId,
      action: "UPDATE_STUDENT",
      entityType: "Student",
      entityId: id,
      details: body,
    });

    return NextResponse.json({ student: updated });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to update student" }, { status: 500 });
  }
}
