"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ClipboardCheck,
  Video,
  UserCheck,
  LogOut,
  Upload,
  FileCheck2,
  CheckCircle2,
  Lock,
  ArrowRight,
  Sparkles,
  Loader2,
  MailCheck,
} from "lucide-react";

type NavModule = "ASSESSMENTS" | "INTERVIEW" | "PROFILE";

export default function StudentDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [activeModule, setActiveModule] = useState<NavModule>("ASSESSMENTS");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [student, setStudent] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [exams, setExams] = useState<any[]>([]);
  const [toast, setToast] = useState("");
  const [uploading, setUploading] = useState(false);

  // Profile form
  const [skills, setSkills] = useState("");
  const [software, setSoftware] = useState("");
  const [projects, setProjects] = useState("");
  const [internships, setInternships] = useState("");
  const [careerGoals, setCareerGoals] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedExamForInstructions, setSelectedExamForInstructions] = useState<any>(null);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/student/profile");
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setStudent(data.student);
      setExams(data.availableExams || []);
      if (data.student?.profile) {
        const p = data.student.profile;
        setSkills((JSON.parse(p.skills || "[]") as string[]).join(", "));
        setSoftware((JSON.parse(p.softwareKnowledge || "[]") as string[]).join(", "));
        setProjects((JSON.parse(p.academicProjects || "[]") as string[]).join(", "));
        setInternships((JSON.parse(p.internships || "[]") as string[]).join(", "));
        setCareerGoals(p.careerGoals || "");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/student/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        skills,
        softwareKnowledge: software,
        academicProjects: projects,
        internships,
        careerGoals,
      }),
    });
    if (res.ok) {
      notify("Profile saved successfully.");
      loadData();
    }
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/student/resume", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      notify(`Resume "${file.name}" uploaded and parsed!`);
      loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Resume upload failed");
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return <div className="py-24 text-center text-sm text-slate-500">Loading Student Workspace...</div>;
  }

  const primaryExam = exams[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const primaryAttempt = primaryExam ? student?.attempts?.find((a: any) => a.examinationId === primaryExam.id) : null;
  const writtenDone = primaryAttempt?.status === "EXAM_SUBMITTED" || primaryAttempt?.status === "COMPLETED";
  const allCompleted = primaryAttempt?.status === "COMPLETED";

  const latestResume = student?.resumes?.[0];
  const parsedResume = latestResume?.parsedDataJson ? JSON.parse(latestResume.parsedDataJson) : null;
  const initials = (student?.fullName || "ST")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const getSecMeta = (key: string, defQ: string, defDur: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sec = primaryExam?.sections?.find((s: any) => s.sectionType === key);
    return {
      questions: sec ? `${sec.questionCount} Qs` : defQ,
      duration: sec ? `${sec.durationMinutes}m` : defDur,
    };
  };

  const roundCards = [
    {
      round: "ROUND 1 • FULL",
      key: "APTITUDE",
      title: "General Aptitude Assessment",
      desc: "Quantitative aptitude covering number systems, percentages, time & work, probability, and DI.",
      ...getSecMeta("APTITUDE", "10 Qs", "20m"),
    },
    {
      round: "ROUND 2 • FULL",
      key: "REASONING",
      title: "Logical Reasoning Assessment",
      desc: "Analytical logic including number/alphabet series, syllogisms, puzzles, and data sufficiency.",
      ...getSecMeta("REASONING", "10 Qs", "15m"),
    },
    {
      round: "ROUND 3 • FULL",
      key: "MECHANICAL",
      title: "Mechanical Engineering Core",
      desc: "18 core subjects: Thermodynamics, SOM, Fluid Mechanics, Machine Design, CAD/CAM, Robotics.",
      ...getSecMeta("MECHANICAL", "15 Qs", "30m"),
    },
    {
      round: "ROUND 4 • FULL",
      key: "ENGLISH",
      title: "English & Communication",
      desc: "Grammar, vocabulary, comprehension, and a structured workplace written communication task.",
      ...getSecMeta("ENGLISH", "6 Qs", "15m"),
    },
  ];

  const visibleRoundCards =
    sectionFilter === "ALL" ? roundCards : roundCards.filter((c) => c.key === sectionFilter);

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex">
        <div>
          <div className="border-b border-slate-100 px-5 py-4">
            <h1 className="text-base font-extrabold tracking-tight text-blue-700">JobReciepe</h1>
            <p className="text-[11px] text-slate-500">AI-Powered Assessment &amp; Readiness</p>
          </div>

          <div className="px-4 py-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              Student Workspace
            </div>

            <p className="mt-5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Candidate Modules
            </p>
            <nav className="mt-2 space-y-1">
              <button
                onClick={() => setActiveModule("ASSESSMENTS")}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  activeModule === "ASSESSMENTS"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <ClipboardCheck className="h-4 w-4" /> Assessments &amp; Tests
              </button>

              <button
                onClick={() => setActiveModule("INTERVIEW")}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  activeModule === "INTERVIEW"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Video className="h-4 w-4" /> AI Video Interview
                </span>
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                  AI
                </span>
              </button>

              <button
                onClick={() => setActiveModule("PROFILE")}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  activeModule === "PROFILE"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <UserCheck className="h-4 w-4" /> Profile &amp; Resume
              </button>

              <Link
                href="/student/results"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <MailCheck className="h-4 w-4" /> Submission Status
              </Link>
            </nav>
          </div>
        </div>

        <div className="border-t border-slate-100 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="font-extrabold text-blue-700">JobReciepe</span>
          </div>
          <div className="hidden text-xs text-slate-500 lg:block">
            {primaryExam?.title || "Mechanical Engineering Recruitment Assessment"}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                {initials}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 leading-tight">{student?.fullName}</p>
                <p className="text-[10px] text-slate-500">Class Of {student?.batch || "2026"}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl space-y-6 p-6">
          {toast && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              {toast}
            </div>
          )}

          {/* ================= MODULE: ASSESSMENTS & TESTS ================= */}
          {activeModule === "ASSESSMENTS" && (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
                    <Sparkles className="h-3 w-3" /> Sequential Flow: Aptitude → Reasoning → Mechanical → English → AI Interview
                  </span>
                  <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
                    Assessments &amp; Mock Tests
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Complete your 4 sequential rounds one after another. Upon completing the final round, you will automatically advance to your resume-tailored AI Video Interview.
                  </p>
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                  {["ALL", "APTITUDE", "REASONING", "MECHANICAL", "ENGLISH"].map((f) => (
                    <button
                      key={f}
                      onClick={() => setSectionFilter(f)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        sectionFilter === f
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Banner */}
              {allCompleted ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-emerald-950">All Assessment Rounds &amp; AI Interview Completed!</p>
                      <p className="text-xs text-emerald-800">
                        Thank you for completing the assessment. You will receive an email with your marks soon.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/student/results"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600"
                  >
                    View Submission Status <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : writtenDone && primaryAttempt ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-emerald-950">All 4 Written Assessment Rounds Completed!</p>
                      <p className="text-xs text-emerald-800">
                        You have completed Aptitude, Reasoning, Mechanical, and English. You are now unlocked for your AI Video Interview.
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/student/interview/${primaryAttempt.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500"
                  >
                    Proceed to AI Interview <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : primaryExam ? (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 px-6 py-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {primaryAttempt?.status === "IN_PROGRESS"
                        ? "Assessment In Progress — Resume Anytime"
                        : "Ready to Begin Your Assessment"}
                    </p>
                    <p className="text-xs text-slate-600">
                      Includes 3-warning proctoring protection and continuous AI video interview recording.
                    </p>
                  </div>
                  {primaryAttempt?.status === "IN_PROGRESS" ? (
                    <Link
                      href={`/student/exam/${primaryExam.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Resume Assessment <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <button
                      onClick={() => setSelectedExamForInstructions(primaryExam)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Start Assessment <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ) : null}

              {/* Exam Pipeline Progression Flow */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Exam Pipeline Progression Flow
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    { r: "Round 1", name: "Aptitude", sub: "10 Quantitative Qs", done: writtenDone },
                    { r: "Round 2", name: "Reasoning", sub: "10 Analytical Qs", done: writtenDone },
                    { r: "Round 3", name: "Mechanical", sub: "15 Core Mech Qs", done: writtenDone },
                    { r: "Round 4", name: "English", sub: "5 MCQs + Email Task", done: writtenDone },
                    { r: "Final Round", name: "AI Interview", sub: "Resume-tailored & Proctoring", active: writtenDone && !allCompleted, done: allCompleted },
                  ].map((step) => (
                    <div
                      key={step.name}
                      className={`rounded-xl border p-3.5 transition ${
                        step.active
                          ? "border-blue-500 bg-blue-50/40 ring-1 ring-blue-500"
                          : step.done
                          ? "border-emerald-200 bg-emerald-50/30"
                          : "border-slate-200 bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={step.active ? "font-semibold text-blue-700" : "text-slate-500"}>{step.r}</span>
                        {step.done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : step.active ? (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        ) : (
                          <Lock className="h-3 w-3 text-slate-400" />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-slate-900">{step.name}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{step.sub}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4-Column Assessment Round Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {visibleRoundCards.map((card) => (
                  <div
                    key={card.key}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                          {card.round}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            writtenDone
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-blue-50 text-blue-700 border border-blue-200"
                          }`}
                        >
                          {writtenDone ? "Completed • Result via Email" : "Active Round"}
                        </span>
                      </div>

                      <h3 className="mt-4 text-base font-bold text-slate-900">{card.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500">{card.desc}</p>
                    </div>

                    <div className="mt-5 space-y-3">
                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Questions</p>
                          <p className="mt-0.5 text-xs font-bold text-slate-900">{card.questions}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase text-slate-400">Duration</p>
                          <p className="mt-0.5 text-xs font-bold text-slate-900">{card.duration}</p>
                        </div>
                      </div>

                      {primaryExam && !writtenDone ? (
                        <button
                          onClick={() =>
                            primaryAttempt?.status === "IN_PROGRESS"
                              ? router.push(`/student/exam/${primaryExam.id}?section=${card.key}`)
                              : setSelectedExamForInstructions({ ...primaryExam, targetSection: card.key })
                          }
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                        >
                          {primaryAttempt?.status === "IN_PROGRESS" ? "Resume Round" : "Start Exam"} <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : writtenDone && primaryAttempt?.status === "EXAM_SUBMITTED" ? (
                        <Link
                          href={`/student/interview/${primaryAttempt.id}`}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-500"
                        >
                          Proceed to AI Interview <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <Link
                          href="/student/results"
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700"
                        >
                          Completed • Result via Email
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ================= MODULE: AI VIDEO INTERVIEW ================= */}
          {activeModule === "INTERVIEW" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">AI-Powered Video Interview</h2>
              <p className="mt-1 text-xs text-slate-500">
                Continuously records your video across all questions while evaluating your resume skills and role-specific Mechanical Engineering knowledge.
              </p>
              <div className="mt-5">
                {primaryAttempt?.status === "EXAM_SUBMITTED" ? (
                  <Link
                    href={`/student/interview/${primaryAttempt.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <Video className="h-4 w-4" /> Enter AI Video Interview <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : primaryAttempt?.status === "COMPLETED" ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                    Your AI Video Interview is completed. You will receive your marks via email.
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                    Complete the 4 written sections first to unlock the AI Video Interview.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= MODULE: PROFILE & RESUME ================= */}
          {activeModule === "PROFILE" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Upload className="h-4 w-4 text-blue-700" /> Resume Upload (PDF / DOCX)
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Your resume is parsed to generate personalized AI interview questions.
                </p>
                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-blue-500">
                  {uploading ? <Loader2 className="h-6 w-6 animate-spin text-blue-700" /> : <FileCheck2 className="h-6 w-6 text-blue-700" />}
                  <span className="mt-2 text-xs font-semibold text-slate-700">
                    {uploading ? "Parsing Resume..." : "Click to upload PDF or DOCX"}
                  </span>
                  <input type="file" accept=".pdf,.docx,.txt" onChange={handleResumeUpload} className="hidden" />
                </label>
                {latestResume && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <p className="font-semibold">Uploaded: {latestResume.fileName}</p>
                    {parsedResume?.softwareKnowledge?.length > 0 && (
                      <p className="mt-1">CAD/Tools: {parsedResume.softwareKnowledge.join(", ")}</p>
                    )}
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">Technical Profile</h3>
                <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Core Skills (Thermodynamics, GD&T...)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <input value={software} onChange={(e) => setSoftware(e.target.value)} placeholder="Software (AutoCAD, SolidWorks, ANSYS...)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <input value={projects} onChange={(e) => setProjects(e.target.value)} placeholder="Academic Projects" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <input value={internships} onChange={(e) => setInternships(e.target.value)} placeholder="Internships" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <input value={careerGoals} onChange={(e) => setCareerGoals(e.target.value)} placeholder="Career Goals" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <button type="submit" className="w-full rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800">
                  Save Profile
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Instructions Modal */}
      {selectedExamForInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Assessment Instructions</h3>
            <p className="mt-1 text-xs text-slate-500">{selectedExamForInstructions.title}</p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-xs text-slate-700">
              <li>Complete 4 written rounds: General Aptitude, Logical Reasoning, Mechanical Engineering Core, and English Communication.</li>
              <li><strong>Proctoring Policy:</strong> You have a maximum of <strong>3 warnings</strong> across the entire assessment (tab switches or window focus loss). Reaching 3 warnings auto-submits your assessment.</li>
              <li>Upon submitting the written rounds, you will enter the <strong>AI Video Interview</strong> with continuous video recording.</li>
              <li>Marks are not displayed immediately; you will receive an email with your marks after review.</li>
            </ul>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setSelectedExamForInstructions(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700">
                Cancel
              </button>
              <Link
                href={`/student/exam/${selectedExamForInstructions.id}${selectedExamForInstructions.targetSection ? `?section=${selectedExamForInstructions.targetSection}` : ""}`}
                className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                I Understand, Start Assessment
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
