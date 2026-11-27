"use client";

import { useEffect, useRef, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  Video,
  Mic,
  MicOff,
  Volume2,
  Wifi,
  ShieldCheck,
  ArrowRight,
  StopCircle,
  Bot,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { FaceTrackingPreview } from "@/components/FaceTrackingPreview";

interface InterviewQuestion {
  id: string;
  questionOrder: number;
  sourceType: string;
  questionText: string;
  expectedFocus: string;
}

export default function AIInterviewPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [sessionData, setSessionData] = useState<any>(null);
  const [liveAIConfigured, setLiveAIConfigured] = useState(false);

  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<"SETUP" | "LIVE" | "FINISHING">("SETUP");

  // Setup & Consent states
  const [consentGiven, setConsentGiven] = useState(false);
  const [recordingNoticeAck, setRecordingNoticeAck] = useState(false);
  const [cameraOk, setCameraOk] = useState(false);
  const [micOk, setMicOk] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Checking...");

  // Live interview states
  const [answerText, setAnswerText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [isVideoRecording, setIsVideoRecording] = useState(false);
  const [answerSeconds, setAnswerSeconds] = useState(0);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [warningBanner, setWarningBanner] = useState("");
  const [conversationLog, setConversationLog] = useState<Array<{ q: string; a: string; type: string }>>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const lastWarnAtRef = useRef(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    async function loadSession() {
      try {
        const res = await fetch(`/api/student/interview?attemptId=${attemptId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Unable to load AI Interview");
        setSessionData(data.interviewSession);
        setLiveAIConfigured(Boolean(data.liveAIConfigured));
        setQuestions(data.interviewSession.questions || []);
        setCurrentIdx(data.interviewSession.currentQuestionIndex || 0);
        if (data.interviewSession.status === "COMPLETED") {
          router.push("/student/results");
          return;
        }
        if (data.interviewSession.status === "IN_PROGRESS") {
          setPhase("LIVE");
        }
        setConnectionStatus(navigator.onLine ? "GOOD (Connected)" : "OFFLINE");

        const pRes = await fetch(`/api/student/proctor?attemptId=${attemptId}`);
        if (pRes.ok) {
          const pData = await pRes.json();
          setWarningCount(pData.warningCount || 0);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load interview");
      } finally {
        setLoading(false);
      }
    }
    loadSession();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [attemptId, router]);

  // Attach media stream to video element when available
  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [phase, cameraOk]);

  // 3-Warning Proctoring Listener during AI Interview (continues count from written exam)
  useEffect(() => {
    if (phase !== "LIVE") return;

    async function triggerWarning(reason: string) {
      const now = Date.now();
      if (now - lastWarnAtRef.current < 3000) return;
      lastWarnAtRef.current = now;
      try {
        const res = await fetch("/api/student/proctor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId, reason, stage: "AI_INTERVIEW" }),
        });
        if (!res.ok) return;
        const data = await res.json();
        setWarningCount(data.warningCount);
        if (data.terminated) {
          setWarningBanner("Maximum 3 proctoring warnings reached. Auto-ending interview & saving recording...");
          handleEndInterview();
        } else {
          setWarningBanner(
            `Proctoring Warning ${data.warningCount} of 3: ${reason}. Reaching 3 warnings will auto-terminate the assessment.`
          );
        }
      } catch {
        // ignore
      }
    }

    const onVisibility = () => {
      if (document.hidden) triggerWarning("Tab switch detected during AI interview");
    };
    const onBlur = () => {
      triggerWarning("Window focus lost during AI interview");
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);

    const blockContext = (e: MouseEvent) => {
      e.preventDefault();
      setWarningBanner("Right-click is disabled during the AI interview.");
    };
    const blockCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
    };
    document.addEventListener("contextmenu", blockContext);
    document.addEventListener("copy", blockCopyPaste);
    document.addEventListener("paste", blockCopyPaste);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("contextmenu", blockContext);
      document.removeEventListener("copy", blockCopyPaste);
      document.removeEventListener("paste", blockCopyPaste);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, attemptId]);

  function startContinuousVideoRecording() {
    if (!streamRef.current || mediaRecorderRef.current) return;
    try {
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";
      const recorder = new MediaRecorder(streamRef.current, { mimeType });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };
      recorder.start(2000);
      mediaRecorderRef.current = recorder;
      setIsVideoRecording(true);
    } catch (err) {
      console.warn("MediaRecorder unavailable:", err);
    }
  }

  async function stopAndUploadVideo(): Promise<void> {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    await new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
      recorder.stop();
    });
    setIsVideoRecording(false);

    if (recordedChunksRef.current.length > 0 && sessionData?.id) {
      const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
      const fd = new FormData();
      fd.append("sessionId", sessionData.id);
      fd.append("video", blob, `interview_${sessionData.id}.webm`);
      try {
        await fetch("/api/student/interview/video", { method: "POST", body: fd });
      } catch (err) {
        console.warn("Video upload failed:", err);
      }
    }
  }

  // Recording timer
  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setAnswerSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  async function testCameraAndMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOk(true);
      setMicOk(true);
    } catch {
      // Graceful fallback if no camera/mic in environment
      setCameraOk(false);
      setMicOk(false);
      alert("Camera/Microphone access was denied or unavailable. You can still proceed using typed responses.");
    }
  }

  function speakQuestion(text: string) {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.98;
      utter.onstart = () => setIsAISpeaking(true);
      utter.onend = () => setIsAISpeaking(false);
      utter.onerror = () => setIsAISpeaking(false);
      window.speechSynthesis.speak(utter);
    }
  }

  async function handleStartInterview() {
    if (!consentGiven || !recordingNoticeAck) {
      alert("Please acknowledge the recording notice and provide consent before starting.");
      return;
    }
    const res = await fetch("/api/student/interview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "START",
        sessionId: sessionData.id,
        consentGiven,
        recordingNoticeAck,
        cameraCheckPassed: cameraOk,
        micCheckPassed: micOk,
        connectionStatus,
      }),
    });
    if (res.ok) {
      setPhase("LIVE");
      startContinuousVideoRecording();
      if (questions[0]) speakQuestion(questions[0].questionText);
    }
  }

  function toggleSpeechToText() {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Browser speech-to-text is not supported in this browser. Please type your answer below.");
      return;
    }
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + " ";
      }
      setAnswerText(transcript.trim());
    };
    rec.onerror = () => setIsRecording(false);
    rec.start();
    recognitionRef.current = rec;
    setAnswerSeconds(0);
    setIsRecording(true);
  }

  async function handleNextQuestion() {
    const q = questions[currentIdx];
    if (!q) return;
    setSubmittingAnswer(true);
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    try {
      const requestFollowUp = currentIdx === 1 || currentIdx === 4;
      const res = await fetch("/api/student/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT_ANSWER",
          sessionId: sessionData.id,
          questionId: q.id,
          questionText: q.questionText,
          answerText,
          audioDurationSec: answerSeconds,
          requestFollowUp,
        }),
      });
      const data = await res.json();
      setConversationLog((prev) => [
        ...prev,
        { q: q.questionText, a: answerText || "(No verbal/text response)", type: q.sourceType },
      ]);
      let updatedQuestions = [...questions];
      if (data.followUpQuestion) {
        updatedQuestions.splice(currentIdx + 1, 0, data.followUpQuestion);
        setQuestions(updatedQuestions);
      }

      setAnswerText("");
      setAnswerSeconds(0);

      if (currentIdx + 1 < updatedQuestions.length) {
        const nextIdx = currentIdx + 1;
        setCurrentIdx(nextIdx);
        speakQuestion(updatedQuestions[nextIdx].questionText);
      } else {
        await handleEndInterview();
      }
    } finally {
      setSubmittingAnswer(false);
    }
  }

  async function handleEndInterview() {
    setPhase("FINISHING");
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }
    await stopAndUploadVideo();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    const res = await fetch("/api/student/interview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "COMPLETE",
        sessionId: sessionData.id,
      }),
    });
    if (res.ok) {
      router.push("/student/results");
    } else {
      setError("Failed to finalize AI interview evaluation.");
      setPhase("LIVE");
    }
  }

  if (loading) {
    return <div className="py-24 text-center text-sm text-slate-500">Preparing AI Interview Assessment...</div>;
  }

  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 bg-slate-900/80 px-6 py-3.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-base font-bold">Welcome to the AI Interview Assessment</h1>
            <p className="text-xs text-slate-400">
              Candidate: {sessionData?.student?.fullName} • Role: {sessionData?.jobPosition?.title || "Graduate Mechanical Engineer"}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className={`rounded-full px-3 py-1 font-semibold ${warningCount > 0 ? "border border-amber-400/50 bg-amber-500/20 text-amber-200" : "bg-slate-800 text-slate-300"}`}>
              Warnings: {warningCount} / 3
            </span>
            {isVideoRecording && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/20 border border-red-500/40 px-3 py-1 font-semibold text-red-300">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" /> REC
              </span>
            )}
            {!liveAIConfigured && (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 text-amber-300">
                Development Mock AI Mode
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-emerald-300">
              <Wifi className="h-3.5 w-3.5" /> {connectionStatus}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {warningBanner && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              {warningBanner}
            </span>
            <button onClick={() => setWarningBanner("")} className="underline">Dismiss</button>
          </div>
        )}
        {phase === "SETUP" && (
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Left: Camera/Mic Preview */}
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
              <h2 className="text-sm font-bold text-slate-200">Camera & Microphone Check</h2>
              <div className="mt-4 aspect-video overflow-hidden rounded-xl bg-slate-950 flex items-center justify-center border border-white/10">
                {cameraOk ? (
                  <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
                ) : (
                  <div className="text-center text-xs text-slate-400 p-6">
                    <Video className="mx-auto mb-2 h-10 w-10 text-slate-600" />
                    Click &quot;Test Camera & Microphone&quot; below to verify your devices.
                  </div>
                )}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={testCameraAndMic}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  Test Camera & Microphone
                </button>
                <div className="flex gap-3 text-xs">
                  <span className={cameraOk ? "text-emerald-400" : "text-slate-400"}>
                    {cameraOk ? "✓ Camera Ready" : "○ Camera Pending"}
                  </span>
                  <span className={micOk ? "text-emerald-400" : "text-slate-400"}>
                    {micOk ? "✓ Mic Ready" : "○ Mic Pending"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Instructions & Consent */}
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 space-y-4">
              <h2 className="text-lg font-bold">Interview Instructions & Guidelines</h2>
              <ul className="list-disc space-y-2 pl-5 text-xs text-slate-300">
                <li>Duration: ~{sessionData?.config?.durationMinutes || 15} minutes ({questions.length} adaptive questions).</li>
                <li>Questions combine core predefined prompts, your uploaded resume skills/projects, and role-specific engineering questions.</li>
                <li>Speak clearly or type your response; answers are evaluated on technical substance and communication clarity—not verbosity.</li>
                <li>
                  <strong>Ethical AI Notice:</strong> Camera-based visual indicators are optional and low-confidence; facial expressions or gaze are never used to infer personality or honesty. Human review is always available.
                </li>
              </ul>

              <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-xs text-blue-200 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Recording & Privacy Consent
                </p>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={recordingNoticeAck} onChange={(e) => setRecordingNoticeAck(e.target.checked)} className="mt-0.5" />
                  <span>I acknowledge the recording & data retention notice (transcripts and evaluations are stored securely for recruitment review).</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={consentGiven} onChange={(e) => setConsentGiven(e.target.checked)} className="mt-0.5" />
                  <span>I grant permission to access my camera/microphone (or proceed with text transcription) for this assessment.</span>
                </label>
              </div>

              <button
                onClick={handleStartInterview}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Start AI Interview <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {phase === "LIVE" && currentQuestion && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left: Camera Preview & AI Panel */}
            <div className="space-y-4 lg:col-span-1">
              <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
                <p className="text-xs font-semibold text-slate-400 mb-2">Candidate Camera Preview</p>
                <div className="aspect-video overflow-hidden rounded-xl bg-slate-950 border border-white/10 flex items-center justify-center">
                  {cameraOk ? (
                    <FaceTrackingPreview stream={streamRef.current} className="h-full w-full" />
                  ) : (
                    <span className="text-xs text-slate-500">Camera Preview Disabled / Text Mode</span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-blue-500/30 bg-slate-900 p-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${isAISpeaking ? "bg-emerald-600 animate-pulse" : "bg-blue-600 animate-pulse-glow"}`}>
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">
                      AI Technical Interviewer {isAISpeaking ? "• Speaking..." : ""}
                    </p>
                    <p className="text-xs text-slate-400">
                      Question {currentIdx + 1} of {questions.length}
                    </p>
                  </div>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-blue-500 transition-all"
                    style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                  />
                </div>
                {conversationLog.length > 0 && (
                  <div className="mt-4 max-h-40 overflow-y-auto space-y-2 border-t border-white/10 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Previous Responses</p>
                    {conversationLog.map((item, i) => (
                      <div key={i} className="rounded-lg bg-slate-950/70 p-2 text-[11px]">
                        <p className="font-semibold text-blue-300 truncate">Q{i + 1}: {item.q}</p>
                        <p className="text-slate-400 truncate">A: {item.a}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Question & Answer Recording */}
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 lg:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-300">
                    {currentQuestion.sourceType} QUESTION
                  </span>
                  <button
                    onClick={() => speakQuestion(currentQuestion.questionText)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Volume2 className="h-4 w-4 text-blue-400" /> Play AI Voice
                  </button>
                </div>

                <h2 className="mt-5 text-xl font-bold leading-snug text-white">
                  {currentQuestion.questionText}
                </h2>
                <p className="mt-1 text-xs text-slate-400">Focus: {currentQuestion.expectedFocus}</p>

                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-slate-300">
                      Your Response (Speech-to-Text or Typed)
                    </label>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-slate-400">
                        Timer: {Math.floor(answerSeconds / 60)}:{String(answerSeconds % 60).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        onClick={toggleSpeechToText}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${isRecording
                          ? "bg-red-600 text-white"
                          : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                          }`}
                      >
                        {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {isRecording ? "Stop Mic" : "Record Voice"}
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={6}
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Speak using 'Record Voice' or type your structured engineering answer here..."
                    className="w-full rounded-xl border border-white/15 bg-slate-950 p-4 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Words: {answerText.trim() ? answerText.trim().split(/\s+/).length : 0}</span>
                    <span>Tip: Include engineering principles, metrics, or project examples</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <button
                  onClick={handleEndInterview}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                >
                  <StopCircle className="h-4 w-4" /> End Interview Early
                </button>

                <button
                  onClick={handleNextQuestion}
                  disabled={submittingAnswer}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {submittingAnswer && <Loader2 className="h-4 w-4 animate-spin" />}
                  {currentIdx + 1 < questions.length ? "Save & Next Question" : "Complete Interview & Generate Report"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === "FINISHING" && (
          <div className="py-24 text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-blue-400" />
            <h2 className="mt-4 text-lg font-bold">Evaluating Interview & Generating Final Scorecard...</h2>
            <p className="mt-1 text-xs text-slate-400">
              Normalizing 100-mark interview evaluation into your 5-section recruitment report.
            </p>
          </div>
        )}

        {!liveAIConfigured && phase === "LIVE" && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Running in <strong>Development Mock AI Mode</strong> (no external LLM API key configured). Follow-ups and rubric scores are clearly labeled as mock evaluations.
            </span>
          </div>
        )}
      </main>
    </div>
  );
}
