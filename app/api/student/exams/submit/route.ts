import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";
import {
  generatePersonalizedInterviewQuestions,
  isLiveAIConfigured,
} from "@/lib/ai-service";
import { ParsedResumeData } from "@/lib/resume-parser";

function evaluateDescriptiveEnglish(text: string, maxMarks: number): { marks: number; feedback: string } {
  const clean = (text || "").trim();
  if (clean.length < 20) {
    return { marks: 0, feedback: "Response too brief for communication assessment." };
  }
  const words = clean.split(/\s+/).filter(Boolean);
  const sentences = clean.split(/[.!?]+/).filter((s) => s.trim().length > 3);
  const hasGreetingOrStructure = /(dear|hi|hello|subject|regards|sincerely|issue|action|propose|tolerance|machine)/i.test(clean);
  const uniqueRatio = words.length > 0 ? new Set(words.map((w) => w.toLowerCase())).size / words.length : 0;

  let score = 0;
  if (words.length >= 45 && uniqueRatio >= 0.45) score += maxMarks * 0.45;
  else if (words.length >= 25 && uniqueRatio >= 0.4) score += maxMarks * 0.3;
  else score += maxMarks * 0.15;

  if (sentences.length >= 3) score += maxMarks * 0.25;
  if (hasGreetingOrStructure) score += maxMarks * 0.3;

  const finalMarks = Math.min(maxMarks, Math.round(score * 10) / 10);
  return {
    marks: finalMarks,
    feedback: `Evaluated ${words.length} words across ${sentences.length} sentences for clarity, vocabulary, and professional tone.`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const { attemptId } = await req.json();

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        examination: {
          include: {
            sections: { orderBy: { orderIndex: "asc" } },
            jobPosition: true,
            interviewConfigs: { take: 1 },
          },
        },
        responses: {
          include: {
            question: { include: { options: true } },
            section: true,
          },
        },
      },
    });

    if (!attempt || attempt.studentId !== session.profileId) {
      return NextResponse.json({ error: "Exam attempt not found" }, { status: 404 });
    }

    if (attempt.status === "COMPLETED") {
      return NextResponse.json({ error: "Examination already completed" }, { status: 400 });
    }

    const negMark = attempt.examination.negativeMarking || 0;
    const orderMap: Record<string, string[]> = JSON.parse(attempt.questionOrderJson || "{}");

    // Server-side grading for every saved response
    const sectionRawScores: Record<string, { earned: number; possible: number }> = {
      APTITUDE: { earned: 0, possible: 0 },
      REASONING: { earned: 0, possible: 0 },
      MECHANICAL: { earned: 0, possible: 0 },
      ENGLISH: { earned: 0, possible: 0 },
    };

    const allAssignedQIds = Object.values(orderMap).flat();
    const assignedQuestions = await prisma.question.findMany({
      where: { id: { in: allAssignedQIds } },
    });
    for (const q of assignedQuestions) {
      if (sectionRawScores[q.sectionType]) {
        sectionRawScores[q.sectionType].possible += q.marks;
      }
    }

    for (const resp of attempt.responses) {
      const q = resp.question;
      let isCorrect: boolean | null = null;
      let marksAwarded = 0;
      let aiFeedback: string | null = null;

      if (q.questionType === "MCQ") {
        const correctOpt = q.options.find((o) => o.isCorrect);
        if (resp.selectedOptionId) {
          isCorrect = correctOpt ? resp.selectedOptionId === correctOpt.id : false;
          marksAwarded = isCorrect ? q.marks : -negMark;
        }
      } else if (q.questionType === "NUMERICAL") {
        if (resp.numericalResponse !== null && q.numericalAnswer !== null) {
          const tol = q.numericalTolerance ?? 0.05;
          isCorrect = Math.abs(resp.numericalResponse - q.numericalAnswer) <= tol;
          marksAwarded = isCorrect ? q.marks : -negMark;
        }
      } else if (q.questionType === "DESCRIPTIVE") {
        const evalRes = evaluateDescriptiveEnglish(resp.descriptiveResponse || "", q.marks);
        marksAwarded = evalRes.marks;
        isCorrect = marksAwarded >= q.marks * 0.5;
        aiFeedback = evalRes.feedback;
      }

      await prisma.studentResponse.update({
        where: { id: resp.id },
        data: { isCorrect, marksAwarded, aiFeedback },
      });

      if (sectionRawScores[q.sectionType]) {
        sectionRawScores[q.sectionType].earned += marksAwarded;
      }
    }

    // Normalize each written section to its configured maxMarks (20, 15, 30, 15)
    const normalizeSection = (type: string, defaultMax: number) => {
      const sec = attempt.examination.sections.find((s) => s.sectionType === type);
      const targetMax = sec?.maxMarks ?? defaultMax;
      const raw = sectionRawScores[type];
      if (!raw || raw.possible <= 0) return 0;
      const clampedEarned = Math.max(0, raw.earned);
      return Math.round((clampedEarned / raw.possible) * targetMax * 10) / 10;
    };

    const aptitudeScore = normalizeSection("APTITUDE", 20);
    const reasoningScore = normalizeSection("REASONING", 15);
    const mechanicalScore = normalizeSection("MECHANICAL", 30);
    const englishScore = normalizeSection("ENGLISH", 15);

    await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: { status: "EXAM_SUBMITTED", submittedAt: new Date() },
    });

    // Initialize AI Interview Session if not already created
    let interviewSession = await prisma.interviewSession.findUnique({
      where: { attemptId: attempt.id },
    });

    if (!interviewSession) {
      const latestResume = await prisma.resume.findFirst({
        where: { studentId: session.profileId },
        orderBy: { uploadedAt: "desc" },
      });
      const resumeData: ParsedResumeData | null = latestResume?.parsedDataJson
        ? JSON.parse(latestResume.parsedDataJson)
        : null;

      const config = attempt.examination.interviewConfigs[0] || null;
      const jobPos = attempt.examination.jobPosition;
      const sampleQuestions: string[] = jobPos?.sampleQuestionsJson
        ? JSON.parse(jobPos.sampleQuestionsJson)
        : [];
      const predefinedQuestions: string[] = config?.predefinedQuestionsJson
        ? JSON.parse(config.predefinedQuestionsJson)
        : [];

      const generated = generatePersonalizedInterviewQuestions({
        resumeData,
        jobPositionTitle: jobPos?.title || "Graduate Mechanical Engineer",
        positionSampleQuestions: sampleQuestions,
        predefinedQuestions,
        enableResumeQuestions: config?.enableResumeQuestions ?? true,
      });

      interviewSession = await prisma.interviewSession.create({
        data: {
          attemptId: attempt.id,
          studentId: session.profileId,
          configId: config?.id ?? null,
          jobPositionId: jobPos?.id ?? null,
          status: "NOT_STARTED",
          isMockMode: !isLiveAIConfigured(),
          questions: {
            create: generated.map((g) => ({
              questionOrder: g.questionOrder,
              sourceType: g.sourceType,
              questionText: g.questionText,
              expectedFocus: g.expectedFocus,
            })),
          },
        },
      });
    }

    await logAudit({
      userId: session.userId,
      action: "SUBMIT_WRITTEN_EXAM",
      entityType: "ExamAttempt",
      entityId: attempt.id,
      details: { aptitudeScore, reasoningScore, mechanicalScore, englishScore },
    });

    return NextResponse.json({
      submitted: true,
      attemptId: attempt.id,
      interviewSessionId: interviewSession.id,
      writtenScores: {
        aptitudeScore,
        reasoningScore,
        mechanicalScore,
        englishScore,
      },
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Submit exam error:", err);
    return NextResponse.json({ error: "Failed to submit examination" }, { status: 500 });
  }
}
