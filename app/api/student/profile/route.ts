import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireAuth(["STUDENT"]);

    const student = await prisma.student.findUnique({
      where: { id: session.profileId },
      include: {
        user: { select: { email: true, isActive: true } },
        profile: true,
        resumes: { orderBy: { uploadedAt: "desc" }, take: 3 },
        attempts: {
          include: {
            examination: { select: { id: true, title: true, durationMinutes: true, totalMarks: true } },
            interviewSession: { select: { id: true, status: true } },
            result: true,
          },
          orderBy: { startedAt: "desc" },
        },
        results: {
          include: {
            examination: { select: { title: true, passingPercentage: true } },
            attempt: {
              include: {
                interviewSession: {
                  include: { evaluation: true },
                },
              },
            },
          },
          orderBy: { generatedAt: "desc" },
        },
      },
    });

    const availableExams = await prisma.examination.findMany({
      where: { isEnabled: true, isPublished: true },
      include: {
        sections: { orderBy: { orderIndex: "asc" } },
        jobPosition: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ student, availableExams });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Student profile GET error:", err);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const body = await req.json();

    const student = await prisma.student.update({
      where: { id: session.profileId },
      data: {
        fullName: body.fullName ? String(body.fullName).trim() : undefined,
        phone: body.phone !== undefined ? String(body.phone).trim() : undefined,
        college: body.college !== undefined ? String(body.college).trim() : undefined,
        cgpa: body.cgpa !== undefined && body.cgpa !== "" ? Number(body.cgpa) : undefined,
        semester: body.semester ? String(body.semester) : undefined,
      },
    });

    const toJson = (val: unknown) => {
      if (Array.isArray(val)) return JSON.stringify(val);
      if (typeof val === "string") {
        return JSON.stringify(
          val
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        );
      }
      return undefined;
    };

    const profile = await prisma.studentProfile.upsert({
      where: { studentId: session.profileId },
      update: {
        skills: toJson(body.skills),
        softwareKnowledge: toJson(body.softwareKnowledge),
        internships: toJson(body.internships),
        industrialTraining: body.industrialTraining !== undefined ? String(body.industrialTraining) : undefined,
        academicProjects: toJson(body.academicProjects),
        certifications: toJson(body.certifications),
        workExperience: toJson(body.workExperience),
        achievements: toJson(body.achievements),
        careerGoals: body.careerGoals !== undefined ? String(body.careerGoals) : undefined,
        bio: body.bio !== undefined ? String(body.bio) : undefined,
      },
      create: {
        studentId: session.profileId,
        skills: toJson(body.skills) || "[]",
        softwareKnowledge: toJson(body.softwareKnowledge) || "[]",
        careerGoals: String(body.careerGoals || ""),
        bio: String(body.bio || ""),
      },
    });

    await logAudit({
      userId: session.userId,
      action: "UPDATE_PROFILE",
      entityType: "StudentProfile",
      entityId: profile.id,
    });

    return NextResponse.json({ student, profile });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
