import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  hashPassword,
  logAudit,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.fullName || "").trim();
    const rawRoll = String(body.rollNumber || "").trim();
    const rollNumber = rawRoll || `JR${Date.now().toString().slice(-6)}`;
    const phone = String(body.phone || "").trim();
    const branch = String(body.branch || "Mechanical Engineering").trim();
    const specialization = String(body.specialization || "").trim();
    const batch = String(body.batch || "2026").trim();
    const semester = String(body.semester || "8th").trim();
    const college = String(body.college || "").trim();
    const cgpa = body.cgpa ? Number(body.cgpa) : null;

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: "Full name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const existingRoll = await prisma.student.findUnique({ where: { rollNumber } });
    if (existingRoll) {
      return NextResponse.json(
        { error: "A student with this roll number already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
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
            phone: phone || null,
            branch,
            specialization: specialization || null,
            batch,
            semester,
            college: college || null,
            cgpa: cgpa && !Number.isNaN(cgpa) ? cgpa : null,
            country: String(body.country || "India"),
            state: body.state ? String(body.state) : null,
            city: body.city ? String(body.city) : null,
            gender: body.gender ? String(body.gender) : null,
            tenthBoard: body.tenthBoard ? String(body.tenthBoard) : null,
            tenthPercentage: body.tenthPercentage ? Number(body.tenthPercentage) : null,
            twelfthCollege: body.twelfthCollege ? String(body.twelfthCollege) : null,
            twelfthPercentage: body.twelfthPercentage ? Number(body.twelfthPercentage) : null,
            degree: String(body.degree || "B.Tech"),
            backlogs: body.backlogs ? Number(body.backlogs) : 0,
            profile: {
              create: {},
            },
          },
        },
      },
      include: { student: true },
    });

    await logAudit({
      userId: user.id,
      action: "STUDENT_REGISTER",
      entityType: "Student",
      entityId: user.student?.id,
      details: { email, rollNumber, branch, college },
    });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: "STUDENT",
      fullName,
      profileId: user.student!.id,
    });

    const res = NextResponse.json(
      {
        user: {
          userId: user.id,
          email: user.email,
          role: "STUDENT",
          fullName,
          profileId: user.student!.id,
        },
      },
      { status: 201 }
    );

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
