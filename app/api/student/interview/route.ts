import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logAudit, requireAuth } from "@/lib/auth";
import {
  evaluateInterviewTranscript,
  generateFollowUpQuestion,
  isLiveAIConfigured,
} from "@/lib/ai-service";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const { searchParams } = new URL(req.url);
    const attemptId = searchParams.get("attemptId");

    const interviewSession = await prisma.interviewSession.findFirst({
      where: attemptId
        ? { attemptId, studentId: session.profileId }
        : { studentId: session.profileId },
      include: {
        student: {
          include: {
            resumes: { orderBy: { uploadedAt: "desc" }, take: 1 },
            profile: true,
          },
        },
        jobPosition: true,
        config: true,
        questions: { orderBy: { questionOrder: "asc" } },
        transcripts: { orderBy: { timestamp: "asc" } },
        evaluation: true,
      },
      orderBy: { attempt: { startedAt: "desc" } },
    });

    if (!interviewSession) {
      return NextResponse.json({ error: "No interview session found. Complete the written exam first." }, { status: 404 });
    }

    return NextResponse.json({
      interviewSession,
      liveAIConfigured: isLiveAIConfigured(),
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    return NextResponse.json({ error: "Failed to load interview session" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth(["STUDENT"]);
    const body = await req.json();
    const { action, sessionId } = body;

    const interviewSession = await prisma.interviewSession.findUnique({
      where: { id: sessionId },
      include: {
        questions: { orderBy: { questionOrder: "asc" } },
        transcripts: { orderBy: { timestamp: "asc" } },
        jobPosition: true,
        student: { include: { profile: true } },
        attempt: {
          include: {
            examination: { include: { sections: true } },
            responses: { include: { question: true } },
          },
        },
      },
    });

    if (!interviewSession || interviewSession.studentId !== session.profileId) {
      return NextResponse.json({ error: "Interview session not found" }, { status: 404 });
    }

    if (action === "START") {
      if (!body.consentGiven || !body.recordingNoticeAck) {
        return NextResponse.json(
          { error: "Explicit consent and recording notice acknowledgment are required." },
          { status: 400 }
        );
      }
      const updated = await prisma.interviewSession.update({
        where: { id: sessionId },
        data: {
          status: "IN_PROGRESS",
          consentGiven: true,
          recordingNoticeAck: true,
          cameraCheckPassed: Boolean(body.cameraCheckPassed),
          micCheckPassed: Boolean(body.micCheckPassed),
          connectionStatus: String(body.connectionStatus || "GOOD"),
          startedAt: interviewSession.startedAt || new Date(),
        },
      });
      await logAudit({
        userId: session.userId,
        action: "START_AI_INTERVIEW",
        entityType: "InterviewSession",
        entityId: sessionId,
        details: { consentGiven: true, cameraCheckPassed: updated.cameraCheckPassed },
      });
      return NextResponse.json({ interviewSession: updated });
    }

    if (action === "SUBMIT_ANSWER") {
      const { questionId, questionText, answerText, audioDurationSec, requestFollowUp } = body;
      const transcript = await prisma.interviewTranscript.create({
        data: {
          sessionId,
          questionId: questionId || null,
          questionText: String(questionText || ""),
          answerText: String(answerText || ""),
          audioDurationSec: Number(audioDurationSec || 0),
        },
      });

      let followUpQuestion = null;
      // Dynamically generate a follow-up question once after question 2 or 5 if requested and under 12 total questions
      if (
        requestFollowUp &&
        interviewSession.questions.length < 12 &&
        String(answerText || "").trim().length > 15
      ) {
        const fu = await generateFollowUpQuestion({
          previousQuestion: String(questionText || ""),
          studentAnswer: String(answerText || ""),
          existingQuestions: interviewSession.questions.map((q) => q.questionText),
          jobPositionTitle: interviewSession.jobPosition?.title || "Graduate Mechanical Engineer",
        });

        const nextOrder = interviewSession.questions.length + 1;
        followUpQuestion = await prisma.interviewQuestion.create({
          data: {
            sessionId,
            questionOrder: nextOrder,
            sourceType: "FOLLOW_UP",
            questionText: fu.questionText,
            expectedFocus: "Dynamic AI follow-up based on previous response",
          },
        });
      }

      const nextIndex = interviewSession.currentQuestionIndex + 1;
      await prisma.interviewSession.update({
        where: { id: sessionId },
        data: { currentQuestionIndex: nextIndex },
      });

      return NextResponse.json({ transcript, followUpQuestion, nextIndex });
    }

    if (action === "COMPLETE") {
      const allTranscripts = await prisma.interviewTranscript.findMany({
        where: { sessionId },
        orderBy: { timestamp: "asc" },
      });

      const resumeSkills: string[] = interviewSession.student.profile?.skills
        ? JSON.parse(interviewSession.student.profile.skills)
        : [];

      const evalResult = await evaluateInterviewTranscript({
        transcripts: allTranscripts.map((t) => ({
          questionText: t.questionText,
          answerText: t.answerText,
        })),
        jobPositionTitle: interviewSession.jobPosition?.title || "Graduate Mechanical Engineer",
        resumeSkills,
        cameraCheckPassed: interviewSession.cameraCheckPassed,
      });

      const evaluation = await prisma.aIEvaluation.upsert({
        where: { sessionId },
        update: {
          englishCommScore: evalResult.englishCommScore,
          technicalKnowledgeScore: evalResult.technicalKnowledgeScore,
          confidenceQualityScore: evalResult.confidenceQualityScore,
          problemSolvingScore: evalResult.problemSolvingScore,
          professionalismScore: evalResult.professionalismScore,
          visualPresentationScore: evalResult.visualPresentationScore,
          totalRawScore: evalResult.totalRawScore,
          normalizedScore: evalResult.normalizedScore,
          overallFeedback: evalResult.overallFeedback,
          strengthsJson: JSON.stringify(evalResult.strengths),
          improvementsJson: JSON.stringify(evalResult.improvements),
          isMockEvaluation: evalResult.isMockEvaluation,
        },
        create: {
          sessionId,
          englishCommScore: evalResult.englishCommScore,
          technicalKnowledgeScore: evalResult.technicalKnowledgeScore,
          confidenceQualityScore: evalResult.confidenceQualityScore,
          problemSolvingScore: evalResult.problemSolvingScore,
          professionalismScore: evalResult.professionalismScore,
          visualPresentationScore: evalResult.visualPresentationScore,
          totalRawScore: evalResult.totalRawScore,
          normalizedScore: evalResult.normalizedScore,
          overallFeedback: evalResult.overallFeedback,
          strengthsJson: JSON.stringify(evalResult.strengths),
          improvementsJson: JSON.stringify(evalResult.improvements),
          isMockEvaluation: evalResult.isMockEvaluation,
        },
      });

      const durationSeconds = interviewSession.startedAt
        ? Math.round((Date.now() - new Date(interviewSession.startedAt).getTime()) / 1000)
        : 0;

      await prisma.interviewSession.update({
        where: { id: sessionId },
        data: { status: "COMPLETED", endedAt: new Date(), durationSeconds },
      });

      // Compute final ExamResult across all 5 sections (20 + 15 + 30 + 15 + 20 = 100)
      const attempt = interviewSession.attempt;
      const calcSection = (type: string, defaultMax: number) => {
        const sec = attempt.examination.sections.find((s) => s.sectionType === type);
        const maxM = sec?.maxMarks ?? defaultMax;
        const secResps = attempt.responses.filter((r) => r.question.sectionType === type);
        const possible = secResps.reduce((s, r) => s + r.question.marks, 0);
        if (possible <= 0) return 0;
        const earned = Math.max(0, secResps.reduce((s, r) => s + r.marksAwarded, 0));
        return Math.round((earned / possible) * maxM * 10) / 10;
      };

      const aptitudeScore = calcSection("APTITUDE", 20);
      const reasoningScore = calcSection("REASONING", 15);
      const mechanicalScore = calcSection("MECHANICAL", 30);
      const englishScore = calcSection("ENGLISH", 15);
      const interviewScore = evalResult.normalizedScore;

      const totalScore =
        Math.round((aptitudeScore + reasoningScore + mechanicalScore + englishScore + interviewScore) * 10) / 10;
      const percentage = totalScore;
      const grade =
        percentage >= 85 ? "A+" : percentage >= 75 ? "A" : percentage >= 65 ? "B+" : percentage >= 50 ? "B" : "C";

      const strengths: string[] = [...evalResult.strengths];
      const improvements: string[] = [...evalResult.improvements];
      if (aptitudeScore >= 14) strengths.push("Strong quantitative aptitude and analytical speed.");
      else improvements.push("Practice quantitative aptitude problems (time/work, percentages, probability).");
      if (mechanicalScore >= 20) strengths.push("Solid command of core Mechanical Engineering principles.");
      else improvements.push("Revise core Mechanical subjects (Thermodynamics, SOM, Fluid Mechanics, Machine Design).");

      const recommendedPositions =
        totalScore >= 75
          ? [interviewSession.jobPosition?.title || "Graduate Mechanical Engineer", "Design Engineer", "R&D Engineer"]
          : totalScore >= 55
          ? ["Production Engineer", "Quality Control Engineer", "Maintenance Engineer"]
          : ["Junior Technical Trainee (Additional Training Recommended)"];

      const result = await prisma.examResult.upsert({
        where: { attemptId: attempt.id },
        update: {
          aptitudeScore,
          reasoningScore,
          mechanicalScore,
          englishScore,
          interviewScore,
          totalScore,
          percentage,
          grade,
          strengthsJson: JSON.stringify(strengths),
          improvementsJson: JSON.stringify(improvements),
          technicalAssessment:
            mechanicalScore >= 20
              ? "Demonstrated strong theoretical and numerical problem-solving ability in Mechanical Engineering."
              : "Foundational engineering concepts present; further numerical and application practice advised.",
          communicationAssessment:
            englishScore + interviewScore >= 24
              ? "Articulate professional communication and structured interview responses."
              : "Acceptable communication clarity; focus on structured technical explanations.",
          recommendedPositionsJson: JSON.stringify(Array.from(new Set(recommendedPositions))),
        },
        create: {
          attemptId: attempt.id,
          studentId: session.profileId,
          examinationId: attempt.examinationId,
          aptitudeScore,
          reasoningScore,
          mechanicalScore,
          englishScore,
          interviewScore,
          totalScore,
          percentage,
          grade,
          strengthsJson: JSON.stringify(strengths),
          improvementsJson: JSON.stringify(improvements),
          technicalAssessment:
            mechanicalScore >= 20
              ? "Demonstrated strong theoretical and numerical problem-solving ability in Mechanical Engineering."
              : "Foundational engineering concepts present; further numerical and application practice advised.",
          communicationAssessment:
            englishScore + interviewScore >= 24
              ? "Articulate professional communication and structured interview responses."
              : "Acceptable communication clarity; focus on structured technical explanations.",
          recommendedPositionsJson: JSON.stringify(Array.from(new Set(recommendedPositions))),
          isTestRecord: false,
        },
      });

      await prisma.examAttempt.update({
        where: { id: attempt.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      });

      // Auto-create shortlist record
      await prisma.shortlistRecord.create({
        data: {
          studentId: session.profileId,
          examinationId: attempt.examinationId,
          jobPositionId: interviewSession.jobPositionId,
          resultId: result.id,
          status: percentage >= 75 ? "SHORTLISTED" : percentage >= 50 ? "UNDER_REVIEW" : "TRAINING_REQUIRED",
          notes: "Auto-categorized upon completion of 5-section assessment.",
        },
      });

      await logAudit({
        userId: session.userId,
        action: "COMPLETE_AI_INTERVIEW",
        entityType: "ExamResult",
        entityId: result.id,
        details: { totalScore, grade, isMockEvaluation: evalResult.isMockEvaluation },
      });

      return NextResponse.json({ completed: true, evaluation, result });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message === "FORBIDDEN")) {
      return NextResponse.json({ error: err.message }, { status: err.message === "UNAUTHORIZED" ? 401 : 403 });
    }
    console.error("Interview POST error:", err);
    return NextResponse.json({ error: "Interview processing failed" }, { status: 500 });
  }
}
