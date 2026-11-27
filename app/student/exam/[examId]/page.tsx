"use client";

import { useEffect, useRef, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  Send,
  AlertCircle,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  Video,
  Mic,
  Maximize2,
  ShieldCheck,
  Flag,
  RotateCcw,
} from "lucide-react";
import { FaceTrackingPreview } from "@/components/FaceTrackingPreview";

interface Option {
  id: string;
  optionLabel: string;
  optionText: string;
}

interface Question {
  id: string;
  sectionType: string;
  subject: string;
  topic: string;
  difficulty: string;
  questionType: "MCQ" | "NUMERICAL" | "DESCRIPTIVE";
  questionText: string;
  marks: number;
  options: Option[];
}

interface Section {
  id: string;
  name: string;
  sectionType: string;
  maxMarks: number;
  instructions: string;
  questions: Question[];
}

export default function ExamEnginePage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSectionKey = searchParams.get("section");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [sections, setSections] = useState<Section[]>([]);
  const [activeSecIdx, setActiveSecIdx] = useState(0);
  const [activeQIdx, setActiveQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(5400);
  const [saveStatus, setSaveStatus] = useState("All changes saved");
  const [submitting, setSubmitting] = useState(false);

  // Pre-exam Proctoring & Device Gate
  const [examStartedUI, setExamStartedUI] = useState(false);
  const [mediaGranted, setMediaGranted] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [warningBanner, setWarningBanner] = useState("");
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastWarnAtRef = useRef(0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [answers, setAnswers] = useState<Record<string, any>>({});

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/student/exams/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ examinationId: examId }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.status === "COMPLETED") {
            router.push("/student/results");
            return;
          }
          throw new Error(data.error || "Unable to start examination");
        }
        if (data.redirectToInterview) {
          router.push(`/student/interview/${data.attempt.id}`);
          return;
        }
        setAttemptId(data.attempt.id);
        setExamTitle(data.examination.title);
        const loadedSections: Section[] = data.sections || [];
        setSections(loadedSections);

        if (initialSectionKey) {
          const targetIdx = loadedSections.findIndex((s) => s.sectionType === initialSectionKey);
          if (targetIdx >= 0) setActiveSecIdx(targetIdx);
        }

        const remaining = Math.max(
          0,
          Math.floor((new Date(data.attempt.expiresAt).getTime() - Date.now()) / 1000)
        );
        setSecondsLeft(remaining);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const initialAns: Record<string, any> = {};
        for (const r of data.savedResponses || []) {
          initialAns[r.questionId] = {
            selectedOptionId: r.selectedOptionId,
            numericalResponse: r.numericalResponse ?? "",
            descriptiveResponse: r.descriptiveResponse ?? "",
          };
        }
        setAnswers(initialAns);

        const pRes = await fetch(`/api/student/proctor?attemptId=${data.attempt.id}`);
        if (pRes.ok) {
          const pData = await pRes.json();
          setWarningCount(pData.warningCount || 0);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading exam");
      } finally {
        setLoading(false);
      }
    }
    init();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [examId, router, initialSectionKey]);

  // Attach webcam stream to setup preview or PiP preview
  useEffect(() => {
    if (streamRef.current) {
      if (videoRef.current) videoRef.current.srcObject = streamRef.current;
      if (pipVideoRef.current) pipVideoRef.current.srcObject = streamRef.current;
    }
  }, [mediaGranted, examStartedUI]);

  async function requestCameraAndMic() {
    setMediaError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setMediaGranted(true);
    } catch {
      setMediaError("Camera and Microphone permission is required for proctored examination. Please allow access in your browser.");
    }
  }

  async function enterFullscreenAndBegin() {
    if (!mediaGranted) {
      await requestCameraAndMic();
    }
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      // Some embedded contexts restrict fullscreen; continue with proctoring active
    }
    setExamStartedUI(true);
  }

  // Disable Right-Click, Copy/Paste, and DevTools Shortcuts during active exam
  useEffect(() => {
    if (!examStartedUI || submitting) return;

    const blockContext = (e: MouseEvent) => {
      e.preventDefault();
      setWarningBanner("Right-click is disabled during the examination.");
    };
    const blockCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      setWarningBanner("Copy / Paste is disabled during the examination.");
    };
    const blockKeys = (e: KeyboardEvent) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["I", "J", "C", "i", "j", "c"].includes(e.key)) ||
        (e.ctrlKey && ["u", "U", "c", "C", "v", "V", "x", "X"].includes(e.key))
      ) {
        e.preventDefault();
        setWarningBanner("Restricted keyboard shortcut blocked during examination.");
      }
    };

    document.addEventListener("contextmenu", blockContext);
    document.addEventListener("copy", blockCopyPaste);
    document.addEventListener("cut", blockCopyPaste);
    document.addEventListener("paste", blockCopyPaste);
    document.addEventListener("keydown", blockKeys);

    return () => {
      document.removeEventListener("contextmenu", blockContext);
      document.removeEventListener("copy", blockCopyPaste);
      document.removeEventListener("cut", blockCopyPaste);
      document.removeEventListener("paste", blockCopyPaste);
      document.removeEventListener("keydown", blockKeys);
    };
  }, [examStartedUI, submitting]);

  // 3-Warning Proctoring Listener (tab switch, window blur, fullscreen exit)
  useEffect(() => {
    if (loading || !attemptId || !examStartedUI || submitting) return;

    async function triggerWarning(reason: string) {
      const now = Date.now();
      if (now - lastWarnAtRef.current < 3000) return;
      lastWarnAtRef.current = now;
      try {
        const res = await fetch("/api/student/proctor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId, reason, stage: "WRITTEN_EXAM" }),
        });
        if (!res.ok) return;
        const data = await res.json();
        setWarningCount(data.warningCount);
        if (data.terminated) {
          setWarningBanner("Maximum 3 proctoring warnings reached. Auto-submitting your examination...");
          handleSubmitExam();
        } else {
          setWarningBanner(
            `Proctoring Warning ${data.warningCount} of 3: ${reason}. Reaching 3 warnings will auto-submit your assessment.`
          );
        }
      } catch {
        // ignore network hiccup
      }
    }

    const onVisibility = () => {
      if (document.hidden) triggerWarning("Tab switch or minimized window detected");
    };
    const onBlur = () => {
      triggerWarning("Window focus lost during examination");
    };
    const onFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs) {
        triggerWarning("Exited fullscreen mode during examination");
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, attemptId, examStartedUI, submitting]);

  // Countdown timer
  useEffect(() => {
    if (loading || !attemptId || !examStartedUI) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, attemptId, examStartedUI]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function saveAnswer(questionId: string, sectionId: string, payload: Record<string, any>) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], ...payload },
    }));
    setSaveStatus("Saving...");
    try {
      await fetch("/api/student/exams/autosave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          questionId,
          sectionId,
          ...payload,
        }),
      });
      setSaveStatus("Saved automatically");
    } catch {
      setSaveStatus("Save failed (retrying)");
    }
  }

  async function handleSubmitExam() {
    if (submitting) return;
    setSubmitting(true);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
    }
    try {
      const res = await fetch("/api/student/exams/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");
      router.push(`/student/interview/${attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit");
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="py-24 text-center text-sm text-slate-500">Initializing secure examination environment...</div>;
  }

  if (error) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        <AlertCircle className="mx-auto mb-2 h-8 w-8" />
        {error}
      </div>
    );
  }

  // Pre-exam Fullscreen + Video/Audio Permission Gate
  if (!examStartedUI) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
        <div className="grid w-full max-w-4xl gap-8 rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-2xl lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-400">Proctored Exam Setup</p>
            <h1 className="mt-2 text-xl font-extrabold">{examTitle}</h1>
            <p className="mt-2 text-xs text-slate-400">
              Before starting, grant Camera &amp; Microphone permissions and enter Fullscreen mode.
            </p>

            <div className="mt-4 aspect-video overflow-hidden rounded-2xl border border-white/10 bg-slate-950 flex items-center justify-center">
              {mediaGranted ? (
                <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
              ) : (
                <div className="p-6 text-center text-xs text-slate-400">
                  <Video className="mx-auto mb-2 h-10 w-10 text-slate-600" />
                  Camera preview will appear after granting permissions.
                </div>
              )}
            </div>

            {mediaError && (
              <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {mediaError}
              </p>
            )}

            <button
              onClick={requestCameraAndMic}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <Mic className="h-4 w-4 text-blue-400" />
              {mediaGranted ? "✓ Camera & Microphone Granted" : "Grant Camera & Microphone Access"}
            </button>
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-3 text-xs text-slate-300">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-emerald-400" /> Exam Security Rules
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li><strong>Fullscreen Required:</strong> Exiting fullscreen triggers a proctoring warning.</li>
                <li><strong>Right-Click &amp; Copy/Paste Disabled:</strong> Context menus and clipboard shortcuts are blocked.</li>
                <li><strong>3-Warning Limit:</strong> Switching tabs, losing window focus, or exiting fullscreen counts toward your 3 warnings across the whole assessment.</li>
                <li><strong>Continuous Proctoring:</strong> Your camera and audio remain active during the exam and AI interview.</li>
              </ul>
            </div>

            <button
              onClick={enterFullscreenAndBegin}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500"
            >
              <Maximize2 className="h-4 w-4" /> Enable Fullscreen &amp; Start Exam
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentSection = sections[activeSecIdx];
  const currentQuestion = currentSection?.questions?.[activeQIdx];

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="min-h-screen select-none bg-slate-100">
      {/* Fullscreen Exit Overlay */}
      {!isFullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 text-white backdrop-blur">
          <div className="max-w-md rounded-2xl border border-amber-400/40 bg-slate-900 p-6 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
            <h2 className="mt-3 text-lg font-bold">Fullscreen Mode Required</h2>
            <p className="mt-2 text-xs text-slate-300">
              Please return to fullscreen mode immediately to continue your proctored examination. (Warnings: {warningCount} / 3)
            </p>
            <button
              onClick={() => document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => setIsFullscreen(true))}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Maximize2 className="h-4 w-4" /> Return to Fullscreen
            </button>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-sm font-bold sm:text-base">{examTitle}</h1>
            <p className="text-xs text-slate-400">{saveStatus} • Right-click &amp; Copy disabled</p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`hidden sm:flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${warningCount > 0 ? "border border-amber-400/40 bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-300"}`}>
              <AlertTriangle className="h-3.5 w-3.5" />
              Warnings: {warningCount} / 3
            </div>
            <div className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-bold ${secondsLeft < 300 ? "bg-red-600 text-white" : "bg-slate-800 text-emerald-400"}`}>
              <Clock className="h-4 w-4" />
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
            <button
              onClick={handleSubmitExam}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" /> {submitting ? "Submitting..." : "Submit & Enter AI Interview"}
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto bg-slate-800 px-4 sm:px-6">
          {sections.map((sec, idx) => (
            <button
              key={sec.id}
              onClick={() => {
                setActiveSecIdx(idx);
                setActiveQIdx(0);
              }}
              className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                idx === activeSecIdx
                  ? "border-blue-400 text-white"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              {sec.name} ({sec.maxMarks}m)
            </button>
          ))}
        </div>
      </header>

      {warningBanner && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              {warningBanner}
            </span>
            <button onClick={() => setWarningBanner("")} className="text-amber-700 underline">Dismiss</button>
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-4">
        {/* Question Area */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
          {currentQuestion ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded bg-blue-100 px-2.5 py-0.5 font-bold text-blue-800">
                    Question {activeQIdx + 1} of {currentSection.questions.length}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">{currentQuestion.subject}</span>
                  <span className="rounded bg-purple-100 px-2 py-0.5 text-purple-800">{currentQuestion.difficulty}</span>
                </div>
                <span className="text-xs font-semibold text-slate-500">{currentQuestion.marks} Marks</span>
              </div>

              <p className="mt-5 text-base font-medium leading-relaxed text-slate-900">
                {currentQuestion.questionText}
              </p>

              {/* MCQ Options */}
              {currentQuestion.questionType === "MCQ" && (
                <div className="mt-6 space-y-3">
                  {currentQuestion.options.map((opt) => {
                    const selected = answers[currentQuestion.id]?.selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          saveAnswer(currentQuestion.id, currentSection.id, { selectedOptionId: opt.id })
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition ${
                          selected
                            ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${selected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                          {opt.optionLabel}
                        </span>
                        <span>{opt.optionText}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Numerical Input */}
              {currentQuestion.questionType === "NUMERICAL" && (
                <div className="mt-6">
                  <label className="block text-xs font-semibold text-slate-600">Enter Numerical Value:</label>
                  <input
                    type="number"
                    step="any"
                    value={answers[currentQuestion.id]?.numericalResponse ?? ""}
                    onChange={(e) =>
                      saveAnswer(currentQuestion.id, currentSection.id, { numericalResponse: e.target.value })
                    }
                    placeholder="Type numerical answer..."
                    className="mt-2 w-full max-w-xs rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

              {/* Descriptive Written Communication Task */}
              {currentQuestion.questionType === "DESCRIPTIVE" && (
                <div className="mt-6">
                  <label className="block text-xs font-semibold text-slate-600">
                    Written Response (Evaluated on grammar, vocabulary, clarity &amp; tone):
                  </label>
                  <textarea
                    rows={7}
                    value={answers[currentQuestion.id]?.descriptiveResponse ?? ""}
                    onChange={(e) =>
                      saveAnswer(currentQuestion.id, currentSection.id, { descriptiveResponse: e.target.value })
                    }
                    placeholder="Write your professional response here..."
                    className="mt-2 w-full rounded-xl border border-slate-300 p-4 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

              {/* Action Toolbar */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2">
                  <button
                    disabled={activeQIdx === 0 && activeSecIdx === 0}
                    onClick={() => {
                      if (activeQIdx > 0) setActiveQIdx(activeQIdx - 1);
                      else if (activeSecIdx > 0) {
                        const prevSec = sections[activeSecIdx - 1];
                        setActiveSecIdx(activeSecIdx - 1);
                        setActiveQIdx(Math.max(0, prevSec.questions.length - 1));
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setMarkedForReview((prev) => ({
                        ...prev,
                        [currentQuestion.id]: !prev[currentQuestion.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                      markedForReview[currentQuestion.id]
                        ? "border-purple-400 bg-purple-50 text-purple-800"
                        : "border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" /> {markedForReview[currentQuestion.id] ? "Marked" : "Mark for Review"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      saveAnswer(currentQuestion.id, currentSection.id, {
                        selectedOptionId: null,
                        numericalResponse: "",
                        descriptiveResponse: "",
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>

                <button
                  onClick={() => {
                    if (activeQIdx < currentSection.questions.length - 1) {
                      setActiveQIdx(activeQIdx + 1);
                    } else if (activeSecIdx < sections.length - 1) {
                      setActiveSecIdx(activeSecIdx + 1);
                      setActiveQIdx(0);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">No questions available in this section.</p>
          )}
        </div>

        {/* Question Palette */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Question Palette</h3>
          <p className="mt-1 text-xs text-slate-600">{currentSection?.name}</p>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {currentSection?.questions?.map((q, idx) => {
              const ans = answers[q.id];
              const isAnswered = Boolean(ans?.selectedOptionId || ans?.numericalResponse || ans?.descriptiveResponse);
              const isMarked = Boolean(markedForReview[q.id]);
              return (
                <button
                  key={q.id}
                  onClick={() => setActiveQIdx(idx)}
                  className={`flex h-9 w-full items-center justify-center rounded-lg text-xs font-bold transition ${
                    idx === activeQIdx
                      ? "bg-blue-700 text-white ring-2 ring-blue-300"
                      : isMarked
                      ? "bg-purple-100 text-purple-800 border border-purple-300"
                      : isAnswered
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-purple-600" />
              <span>Marked for Review</span>
            </div>
          </div>
        </div>
      </main>

      {/* Live Proctoring Webcam PiP with Face Tracking */}
      {mediaGranted && (
        <div className="fixed bottom-4 right-4 z-30 w-44 overflow-hidden rounded-xl border-2 border-slate-800 bg-slate-950 shadow-xl">
          <FaceTrackingPreview stream={streamRef.current} compact className="h-28 w-full" />
          <div className="flex items-center justify-between bg-slate-900 px-2 py-1 text-[10px] font-semibold text-emerald-400">
            <span>● PROCTORING</span>
            <span>MIC ON</span>
          </div>
        </div>
      )}
    </div>
  );
}
