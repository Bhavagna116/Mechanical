import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";
import { extractTextFromBuffer, parseResumeText } from "@/lib/resume-parser";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No resume file provided." }, { status: 400 });
    }

    const fileName = file.name || "resume.pdf";
    const lower = fileName.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx") && !lower.endsWith(".txt")) {
      return NextResponse.json(
        { error: "Only PDF or DOCX resume files are supported." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Resume file size must be under 5 MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadBase = process.env.VERCEL ? "/tmp/uploads" : path.join(process.cwd(), "uploads");
    const uploadDir = path.join(uploadBase, "resumes");
    await mkdir(uploadDir, { recursive: true });
    const safeName = `${session.profileId}_${Date.now()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const fullPath = path.join(uploadDir, safeName);
    await writeFile(fullPath, buffer);

    const extractedText = await extractTextFromBuffer(buffer, fileName);
    const parsedData = parseResumeText(extractedText);

    await prisma.resume.updateMany({
      where: { studentId: session.profileId },
      data: { isLatest: false },
    });

    const resume = await prisma.resume.create({
      data: {
        studentId: session.profileId,
        fileName,
        fileType: file.type || (lower.endsWith(".pdf") ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
        fileSize: file.size,
        storagePath: `uploads/resumes/${safeName}`,
        extractedText: extractedText.slice(0, 15000),
        parsedDataJson: JSON.stringify(parsedData),
        isLatest: true,
      },
    });

    // Merge parsed skills & software into StudentProfile
    const existingProfile = await prisma.studentProfile.findUnique({
      where: { studentId: session.profileId },
    });

    const mergeArr = (existingJson: string | undefined, incoming: string[]) => {
      const cur: string[] = existingJson ? JSON.parse(existingJson) : [];
      return JSON.stringify(Array.from(new Set([...cur, ...incoming])));
    };

    await prisma.studentProfile.upsert({
      where: { studentId: session.profileId },
      update: {
        skills: mergeArr(existingProfile?.skills, parsedData.technicalSkills),
        softwareKnowledge: mergeArr(existingProfile?.softwareKnowledge, parsedData.softwareKnowledge),
        internships: parsedData.internships.length ? JSON.stringify(parsedData.internships) : undefined,
        academicProjects: parsedData.academicProjects.length ? JSON.stringify(parsedData.academicProjects) : undefined,
        certifications: parsedData.certifications.length ? JSON.stringify(parsedData.certifications) : undefined,
        workExperience: parsedData.workExperience.length ? JSON.stringify(parsedData.workExperience) : undefined,
        achievements: parsedData.achievements.length ? JSON.stringify(parsedData.achievements) : undefined,
      },
      create: {
        studentId: session.profileId,
        skills: JSON.stringify(parsedData.technicalSkills),
        softwareKnowledge: JSON.stringify(parsedData.softwareKnowledge),
        internships: JSON.stringify(parsedData.internships),
        academicProjects: JSON.stringify(parsedData.academicProjects),
        certifications: JSON.stringify(parsedData.certifications),
        workExperience: JSON.stringify(parsedData.workExperience),
        achievements: JSON.stringify(parsedData.achievements),
      },
    });

    await logAudit({
      userId: session.userId,
      action: "UPLOAD_RESUME",
      entityType: "Resume",
      entityId: resume.id,
      details: { fileName, fileSize: file.size },
    });

    return NextResponse.json({ resume, parsedData }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Resume upload error:", err);
    return NextResponse.json({ error: "Failed to upload and parse resume" }, { status: 500 });
  }
}
