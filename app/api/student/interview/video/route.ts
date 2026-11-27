import { NextRequest, NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const formData = await req.formData();
    const sessionId = String(formData.get("sessionId") || "");
    const videoFile = formData.get("video") as File | null;

    if (!sessionId || !videoFile) {
      return NextResponse.json({ error: "sessionId and video file are required" }, { status: 400 });
    }

    const interviewSession = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
    });

    if (!interviewSession || interviewSession.studentId !== session.profileId) {
      return NextResponse.json({ error: "Interview session not found" }, { status: 404 });
    }

    if (!interviewSession.consentGiven) {
      return NextResponse.json({ error: "Recording consent was not granted" }, { status: 403 });
    }

    const bytes = await videoFile.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadBase = process.env.VERCEL ? "/tmp/uploads" : path.join(process.cwd(), "uploads");
    const uploadDir = path.join(uploadBase, "videos");
    await mkdir(uploadDir, { recursive: true });
    const fileName = `${sessionId}_${Date.now()}.webm`;
    const fullPath = path.join(uploadDir, fileName);
    await writeFile(fullPath, buffer);

    const relativePath = process.env.VERCEL ? fullPath : `uploads/videos/${fileName}`;
    await prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        videoPath: relativePath,
        videoMimeType: videoFile.type || "video/webm",
      },
    });

    await logAudit({
      userId: session.userId,
      action: "UPLOAD_INTERVIEW_VIDEO",
      entityType: "InterviewSession",
      entityId: sessionId,
      details: { sizeBytes: buffer.length },
    });

    return NextResponse.json({ uploaded: true, videoPath: relativePath }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Video upload error:", err);
    return NextResponse.json({ error: "Failed to save interview video" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    // Only authorized ADMINS can stream interview recordings
    await requireAuth(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId");
    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }

    const interviewSession = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
      select: { videoPath: true, videoMimeType: true },
    });

    if (!interviewSession?.videoPath) {
      return NextResponse.json({ error: "No video recorded for this session" }, { status: 404 });
    }

    const absPath = path.isAbsolute(interviewSession.videoPath)
      ? interviewSession.videoPath
      : path.join(process.cwd(), interviewSession.videoPath);
    const fileBuffer = await readFile(absPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": interviewSession.videoMimeType || "video/webm",
        "Content-Length": String(fileBuffer.length),
      },
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }
}
