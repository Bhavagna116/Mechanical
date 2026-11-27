import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, logAudit, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["ADMIN"]);
    const students = await prisma.student.findMany({
      include: {
        user: { select: { email: true, isActive: true, isTestRecord: true, createdAt: true } },
        profile: true,
        resumes: { orderBy: { uploadedAt: "desc" }, take: 1 },
        results: {
          include: { examination: { select: { title: true } } },
          orderBy: { generatedAt: "desc" },
        },
        shortlists: { orderBy: { updatedAt: "desc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ students });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to fetch students" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["ADMIN"]);
    const body = await req.json();

    // Support both single student creation and bulk array import
    const rows = Array.isArray(body.students) ? body.students : [body];
    const created: string[] = [];
    const errors: Array<{ email: string; error: string }> = [];

    for (const row of rows) {
      const email = String(row.email || "").trim().toLowerCase();
      const fullName = String(row.fullName || "").trim();
      const rollNumber = String(row.rollNumber || "").trim();
      const password = String(row.password || "Student@123");

      if (!email || !fullName || !rollNumber) {
        errors.push({ email: email || "unknown", error: "Missing email, fullName, or rollNumber" });
        continue;
      }

      const exists = await prisma.user.findUnique({ where: { email } });
      const existsRoll = await prisma.student.findUnique({ where: { rollNumber } });
      if (exists || existsRoll) {
        errors.push({ email, error: "Duplicate email or roll number" });
        continue;
      }

      const passwordHash = await hashPassword(password);
      await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: "STUDENT",
          isActive: true,
          isTestRecord: false,
          student: {
            create: {
              rollNumber,
              fullName,
              phone: row.phone ? String(row.phone) : null,
              branch: String(row.branch || "Mechanical Engineering"),
              batch: String(row.batch || "2026"),
              semester: String(row.semester || "8th"),
              cgpa: row.cgpa ? Number(row.cgpa) : null,
              college: row.college ? String(row.college) : null,
              profile: { create: {} },
            },
          },
        },
      });
      created.push(email);
    }

    await logAudit({
      userId: session.userId,
      action: rows.length > 1 ? "BULK_IMPORT_STUDENTS" : "CREATE_STUDENT",
      entityType: "Student",
      details: { createdCount: created.length, errorCount: errors.length },
    });

    return NextResponse.json({ createdCount: created.length, errors }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to add students" }, { status: 500 });
  }
}
