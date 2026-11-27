"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  HelpCircle,
  Video,
  Award,
  LogOut,
  Plus,
  Upload,
  Download,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw,
  Eye,
  Cog,
} from "lucide-react";
import { AdminCharts } from "@/components/admin/AdminCharts";
import {
  downloadAssessmentPDF,
  exportResultsToExcel,
  parseExcelFile,
} from "@/lib/report-export";

type TabId = "OVERVIEW" | "STUDENTS" | "EXAMS" | "QUESTIONS" | "INTERVIEWS" | "RESULTS";

const MECH_SUBJECTS = [
  "Engineering Mechanics",
  "Strength of Materials",
  "Thermodynamics",
  "Fluid Mechanics",
  "Heat Transfer",
  "Theory of Machines",
  "Machine Design",
  "Manufacturing Technology",
  "Production Engineering",
  "Industrial Engineering",
  "Engineering Materials",
  "Refrigeration and Air Conditioning",
  "IC Engines",
  "Power Plant Engineering",
  "Automobile Engineering",
  "CAD/CAM",
  "Metrology and Measurements",
  "Robotics and Automation",
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("OVERVIEW");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [dashboard, setDashboard] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [students, setStudents] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [exams, setExams] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [positions, setPositions] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [questions, setQuestions] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [interviewData, setInterviewData] = useState<any>({ configs: [], sessions: [], positions: [] });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [results, setResults] = useState<any[]>([]);

  // Student form state
  const [newStudent, setNewStudent] = useState({
    fullName: "",
    rollNumber: "",
    email: "",
    password: "Student@123",
    batch: "2026",
    cgpa: "",
    college: "",
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  // Exam form state
  const [newExam, setNewExam] = useState({
    title: "",
    description: "",
    durationMinutes: 90,
    passingPercentage: 50,
    negativeMarking: 0,
    randomizeQuestions: true,
    difficultyFilter: "ALL",
    jobPositionId: "",
    aptitudeCount: 10,
    aptitudeMarks: 20,
    reasoningCount: 10,
    reasoningMarks: 15,
    mechanicalCount: 15,
    mechanicalMarks: 30,
    englishCount: 6,
    englishMarks: 15,
    interviewMarks: 20,
  });

  // Question form state
  const [qFilter, setQFilter] = useState("ALL");
  const [newQ, setNewQ] = useState({
    sectionType: "MECHANICAL",
    subject: "Thermodynamics",
    topic: "Laws of Thermodynamics",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "",
    numericalAnswer: "",
    explanation: "",
    marks: 2,
    optA: "",
    optB: "",
    optC: "",
    optD: "",
    correctOpt: "A",
  });

  // Results filter
  const [batchFilter, setBatchFilter] = useState("ALL");

  // Interview human review state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewScore, setReviewScore] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [dRes, sRes, eRes, qRes, iRes, rRes] = await Promise.all([
        fetch("/api/admin/dashboard"),
        fetch("/api/admin/students"),
        fetch("/api/admin/exams"),
        fetch("/api/admin/questions"),
        fetch("/api/admin/interview-config"),
        fetch("/api/admin/results"),
      ]);
      if (dRes.status === 401 || dRes.status === 403) {
        router.push("/login");
        return;
      }
      const [d, s, e, q, i, r] = await Promise.all([
        dRes.json(),
        sRes.json(),
        eRes.json(),
        qRes.json(),
        iRes.json(),
        rRes.json(),
      ]);
      setDashboard(d);
      setStudents(s.students || []);
      setExams(e.exams || []);
      setPositions(e.positions || []);
      setQuestions(q.questions || []);
      setInterviewData(i);
      setResults(r.results || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function showToast(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage(""), 4000);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newStudent),
    });
    const data = await res.json();
    if (res.ok && data.createdCount > 0) {
      showToast("Student added successfully.");
      setNewStudent({ fullName: "", rollNumber: "", email: "", password: "Student@123", batch: "2026", cgpa: "", college: "" });
      loadAll();
    } else {
      showToast(data.errors?.[0]?.error || data.error || "Failed to add student");
    }
  }

  async function handleBulkStudentExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const rows = await parseExcelFile(file);
    const res = await fetch("/api/admin/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ students: rows }),
    });
    const data = await res.json();
    showToast(`Imported ${data.createdCount || 0} students (${data.errors?.length || 0} skipped).`);
    loadAll();
  }

  async function toggleStudentActive(id: string, current: boolean) {
    await fetch(`/api/admin/students/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    showToast("Student status updated.");
    loadAll();
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newExam),
    });
    if (res.ok) {
      showToast("Examination created and published.");
      setNewExam({
        title: "",
        description: "",
        durationMinutes: 90,
        passingPercentage: 50,
        negativeMarking: 0,
        randomizeQuestions: true,
        difficultyFilter: "ALL",
        jobPositionId: "",
        aptitudeCount: 10,
        aptitudeMarks: 20,
        reasoningCount: 10,
        reasoningMarks: 15,
        mechanicalCount: 15,
        mechanicalMarks: 30,
        englishCount: 6,
        englishMarks: 15,
        interviewMarks: 20,
      });
      loadAll();
    }
  }

  async function toggleExamEnabled(id: string, isEnabled: boolean) {
    await fetch(`/api/admin/exams/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: !isEnabled }),
    });
    loadAll();
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    const options =
      newQ.questionType === "MCQ"
        ? [
            { label: "A", text: newQ.optA, isCorrect: newQ.correctOpt === "A" },
            { label: "B", text: newQ.optB, isCorrect: newQ.correctOpt === "B" },
            { label: "C", text: newQ.optC, isCorrect: newQ.correctOpt === "C" },
            { label: "D", text: newQ.optD, isCorrect: newQ.correctOpt === "D" },
          ]
        : [];
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newQ, options }),
    });
    if (res.ok) {
      showToast("Question added to bank.");
      setNewQ({ ...newQ, questionText: "", optA: "", optB: "", optC: "", optD: "", explanation: "" });
      loadAll();
    }
  }

  async function handleBulkQuestionExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await parseExcelFile<any>(file);
    const formatted = rows.map((r) => ({
      sectionType: r.sectionType || "MECHANICAL",
      subject: r.subject || "Thermodynamics",
      topic: r.topic || "General",
      difficulty: r.difficulty || "MODERATE",
      questionType: r.questionType || "MCQ",
      questionText: r.questionText,
      marks: Number(r.marks || 2),
      explanation: r.explanation || "",
      options: r.optA
        ? [
            { label: "A", text: r.optA, isCorrect: r.correct === "A" },
            { label: "B", text: r.optB, isCorrect: r.correct === "B" },
            { label: "C", text: r.optC, isCorrect: r.correct === "C" },
            { label: "D", text: r.optD, isCorrect: r.correct === "D" },
          ]
        : [],
    }));
    const res = await fetch("/api/admin/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: formatted }),
    });
    const data = await res.json();
    showToast(`Imported ${data.createdCount || 0} questions.`);
    loadAll();
  }

  async function deleteQuestion(id: string) {
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    showToast("Question deleted.");
    loadAll();
  }

  async function updateShortlist(studentId: string, examinationId: string, resultId: string, status: string) {
    await fetch("/api/admin/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, examinationId, resultId, status }),
    });
    showToast(`Candidate marked as ${status}.`);
    loadAll();
  }

  async function saveHumanReview(evaluationId: string) {
    await fetch("/api/admin/interview-config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        evaluationId,
        humanReviewRequested: true,
        humanReviewerNotes: reviewNotes,
        humanAdjustedScore: reviewScore,
      }),
    });
    showToast("Human review saved.");
    setSelectedSession(null);
    loadAll();
  }

  const filteredQuestions =
    qFilter === "ALL" ? questions : questions.filter((q) => q.sectionType === qFilter);

  const filteredResults =
    batchFilter === "ALL" ? results : results.filter((r) => r.student.batch === batchFilter);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Cog className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">JobReciepe — Admin Console</h1>
              <p className="text-xs text-slate-500">Mechanical Engineering Assessment & Recruitment</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {[
            { id: "OVERVIEW", label: "Dashboard & Analytics", icon: LayoutDashboard },
            { id: "STUDENTS", label: "Students", icon: Users },
            { id: "EXAMS", label: "Examinations", icon: FileText },
            { id: "QUESTIONS", label: "Question Bank", icon: HelpCircle },
            { id: "INTERVIEWS", label: "AI Interviews", icon: Video },
            { id: "RESULTS", label: "Results & Reports", icon: Award },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabId)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "border-blue-700 text-blue-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {message}
          </div>
        )}

        {loading && !dashboard ? (
          <div className="py-20 text-center text-sm text-slate-500">Loading portal analytics...</div>
        ) : null}

        {/* ================= TAB 1: OVERVIEW ================= */}
        {activeTab === "OVERVIEW" && dashboard && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {[
                { label: "Registered Students", val: dashboard.stats.totalStudents },
                { label: "Total Examinations", val: dashboard.stats.totalExams },
                { label: "Active Exam Takers", val: dashboard.stats.studentsCurrentlyTaking },
                { label: "Completion Rate", val: `${dashboard.stats.completionRate}%` },
                { label: "Avg Aptitude (/20)", val: dashboard.stats.avgAptitude },
                { label: "Avg Reasoning (/15)", val: dashboard.stats.avgReasoning },
                { label: "Avg Mechanical (/30)", val: dashboard.stats.avgMechanical },
                { label: "Avg English (/15)", val: dashboard.stats.avgEnglish },
                { label: "Avg AI Interview (/20)", val: dashboard.stats.avgInterview },
                { label: "Shortlisted", val: dashboard.stats.shortlistedCount },
                { label: "Needs Improvement", val: dashboard.stats.improvementCount },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{kpi.val}</p>
                </div>
              ))}
            </div>

            <AdminCharts
              performanceDistribution={dashboard.charts.performanceDistribution}
              subjectPerformance={dashboard.charts.subjectPerformance}
              batchPerformance={dashboard.charts.batchPerformance}
              interviewScores={dashboard.charts.interviewScores}
            />

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Overall Ranking */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-800">Overall Candidate Ranking</h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2">Rank</th>
                        <th className="py-2">Candidate</th>
                        <th className="py-2">Batch</th>
                        <th className="py-2">Score</th>
                        <th className="py-2">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {dashboard.overallRanking.map((r: any) => (
                        <tr key={r.rollNumber}>
                          <td className="py-2 font-bold text-blue-700">#{r.rank}</td>
                          <td className="py-2 font-medium text-slate-900">
                            {r.studentName}{" "}
                            {r.isTestRecord && (
                              <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                                Seed Test
                              </span>
                            )}
                          </td>
                          <td className="py-2 text-slate-600">{r.batch}</td>
                          <td className="py-2 font-semibold">{r.totalScore}/100</td>
                          <td className="py-2">{r.grade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Live Exam Monitor & Audit Logs */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Live Examination Monitor</h3>
                  <p className="text-xs text-slate-500">Students currently in written exam or AI interview</p>
                  <div className="mt-3 space-y-2">
                    {dashboard.liveAttempts.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">No active live attempts right now.</p>
                    ) : (
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      dashboard.liveAttempts.map((a: any) => (
                        <div key={a.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                          <div>
                            <span className="font-semibold text-slate-900">{a.student.fullName}</span>{" "}
                            <span className="text-slate-500">({a.student.rollNumber})</span>
                            <p className="text-[11px] text-slate-500">{a.examination.title}</p>
                          </div>
                          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                            {a.status} ({a._count.responses} saved • {a.warningCount || 0}/3 warns)
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <h3 className="text-sm font-bold text-slate-800">Security &amp; Proctoring Audit Logs</h3>
                  <div className="mt-2 max-h-48 overflow-y-auto space-y-1.5">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {(dashboard.auditLogs || []).slice(0, 10).map((log: any) => (
                      <div key={log.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
                        <span className="font-semibold text-slate-800">
                          {log.action} <span className="font-normal text-slate-500">({log.user?.email || "System"})</span>
                        </span>
                        <span className="text-slate-400">{new Date(log.createdAt).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: STUDENTS ================= */}
        {activeTab === "STUDENTS" && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <form onSubmit={handleAddStudent} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Plus className="h-4 w-4 text-blue-700" /> Add Student Individually
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <input required placeholder="Full Name *" value={newStudent.fullName} onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                  <input required placeholder="Roll Number *" value={newStudent.rollNumber} onChange={(e) => setNewStudent({ ...newStudent, rollNumber: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                  <input required type="email" placeholder="Email *" value={newStudent.email} onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                  <input placeholder="Batch (e.g. 2026)" value={newStudent.batch} onChange={(e) => setNewStudent({ ...newStudent, batch: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                  <input placeholder="CGPA" value={newStudent.cgpa} onChange={(e) => setNewStudent({ ...newStudent, cgpa: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                  <input placeholder="College" value={newStudent.college} onChange={(e) => setNewStudent({ ...newStudent, college: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <button type="submit" className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600">
                  Register Student
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Upload className="h-4 w-4 text-emerald-700" /> Bulk Upload via Excel
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Columns: <code>fullName</code>, <code>rollNumber</code>, <code>email</code>, <code>batch</code>, <code>cgpa</code>
                </p>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkStudentExcel} className="mt-4 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-emerald-700" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Registered Students ({students.length})</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2">Roll No</th>
                      <th className="py-2">Name</th>
                      <th className="py-2">Email</th>
                      <th className="py-2">Batch / CGPA</th>
                      <th className="py-2">Resume</th>
                      <th className="py-2">Status</th>
                      <th className="py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 font-mono text-slate-700">{s.rollNumber}</td>
                        <td className="py-2.5 font-semibold text-slate-900">
                          {s.fullName}
                          {s.user.isTestRecord && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">Test</span>
                          )}
                        </td>
                        <td className="py-2.5 text-slate-600">{s.user.email}</td>
                        <td className="py-2.5 text-slate-600">{s.batch} | {s.cgpa ?? "N/A"}</td>
                        <td className="py-2.5">
                          {s.resumes?.[0] ? (
                            <span className="text-emerald-700 font-medium">{s.resumes[0].fileName}</span>
                          ) : (
                            <span className="text-slate-400">Not uploaded</span>
                          )}
                        </td>
                        <td className="py-2.5">
                          {s.user.isActive ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> Active</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-600 font-medium"><XCircle className="h-3.5 w-3.5" /> Inactive</span>
                          )}
                        </td>
                        <td className="py-2.5 flex items-center gap-2">
                          <button onClick={() => setSelectedStudent(s)} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-100">
                            <Eye className="inline h-3 w-3 mr-1" /> Profile
                          </button>
                          <button onClick={() => toggleStudentActive(s.id, s.user.isActive)} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-100">
                            {s.user.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedStudent && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">{selectedStudent.fullName} ({selectedStudent.rollNumber})</h3>
                    <button onClick={() => setSelectedStudent(null)} className="text-xs font-semibold text-slate-500 hover:text-slate-900">Close</button>
                  </div>
                  <div className="mt-4 space-y-3 text-xs text-slate-700">
                    <p><strong>Email:</strong> {selectedStudent.user.email}</p>
                    <p><strong>College:</strong> {selectedStudent.college || "N/A"}</p>
                    <p><strong>Skills:</strong> {selectedStudent.profile?.skills || "[]"}</p>
                    <p><strong>Software Knowledge:</strong> {selectedStudent.profile?.softwareKnowledge || "[]"}</p>
                    <p><strong>Projects:</strong> {selectedStudent.profile?.academicProjects || "[]"}</p>
                    <p><strong>Internships:</strong> {selectedStudent.profile?.internships || "[]"}</p>
                    {selectedStudent.resumes?.[0] && (
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="font-semibold">Latest Resume: {selectedStudent.resumes[0].fileName}</p>
                        <p className="mt-1 whitespace-pre-wrap text-[11px] text-slate-600">
                          {selectedStudent.resumes[0].extractedText?.slice(0, 600)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: EXAMINATIONS ================= */}
        {activeTab === "EXAMS" && (
          <div className="space-y-6">
            <form onSubmit={handleCreateExam} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Create New Examination</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <input required placeholder="Examination Name *" value={newExam.title} onChange={(e) => setNewExam({ ...newExam, title: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2" />
                <select value={newExam.jobPositionId} onChange={(e) => setNewExam({ ...newExam, jobPositionId: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <option value="">Target Job Position (Default)</option>
                  {positions.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
                <input placeholder="Description" value={newExam.description} onChange={(e) => setNewExam({ ...newExam, description: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-3" />
                <div>
                  <label className="text-[11px] text-slate-500">Duration (mins)</label>
                  <input type="number" value={newExam.durationMinutes} onChange={(e) => setNewExam({ ...newExam, durationMinutes: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Passing %</label>
                  <input type="number" value={newExam.passingPercentage} onChange={(e) => setNewExam({ ...newExam, passingPercentage: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Negative Marking</label>
                  <input type="number" step="0.25" value={newExam.negativeMarking} onChange={(e) => setNewExam({ ...newExam, negativeMarking: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold text-slate-800">Round-wise Question Count &amp; Marks Configuration</p>
                <p className="text-[11px] text-slate-500">
                  Available in Question Bank — Aptitude: {dashboard?.questionCountsBySection?.APTITUDE ?? 0}, Reasoning: {dashboard?.questionCountsBySection?.REASONING ?? 0}, Mechanical: {dashboard?.questionCountsBySection?.MECHANICAL ?? 0}, English: {dashboard?.questionCountsBySection?.ENGLISH ?? 0}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="font-semibold text-slate-700">Round 1: Aptitude</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      <input type="number" min="1" placeholder="Qs" value={newExam.aptitudeCount} onChange={(e) => setNewExam({ ...newExam, aptitudeCount: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                      <input type="number" min="1" placeholder="Marks" value={newExam.aptitudeMarks} onChange={(e) => setNewExam({ ...newExam, aptitudeMarks: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="font-semibold text-slate-700">Round 2: Reasoning</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      <input type="number" min="1" placeholder="Qs" value={newExam.reasoningCount} onChange={(e) => setNewExam({ ...newExam, reasoningCount: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                      <input type="number" min="1" placeholder="Marks" value={newExam.reasoningMarks} onChange={(e) => setNewExam({ ...newExam, reasoningMarks: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="font-semibold text-slate-700">Round 3: Mechanical</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      <input type="number" min="1" placeholder="Qs" value={newExam.mechanicalCount} onChange={(e) => setNewExam({ ...newExam, mechanicalCount: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                      <input type="number" min="1" placeholder="Marks" value={newExam.mechanicalMarks} onChange={(e) => setNewExam({ ...newExam, mechanicalMarks: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                    </div>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="font-semibold text-slate-700">Round 4: English</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                      <input type="number" min="1" placeholder="Qs" value={newExam.englishCount} onChange={(e) => setNewExam({ ...newExam, englishCount: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                      <input type="number" min="1" placeholder="Marks" value={newExam.englishMarks} onChange={(e) => setNewExam({ ...newExam, englishMarks: Number(e.target.value) })} className="rounded border border-slate-300 px-2 py-1" />
                    </div>
                  </div>
                </div>
              </div>
              <button type="submit" className="mt-4 rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-600">
                Create & Publish 5-Section Exam
              </button>
            </form>

            <div className="grid gap-4 md:grid-cols-2">
              {exams.map((ex) => (
                <div key={ex.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900">{ex.title}</h4>
                      <p className="mt-1 text-xs text-slate-500">{ex.description}</p>
                    </div>
                    <button
                      onClick={() => toggleExamEnabled(ex.id, ex.isEnabled)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        ex.isEnabled ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {ex.isEnabled ? "Enabled" : "Disabled"}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-600">
                    <span className="rounded bg-slate-100 px-2 py-1">{ex.durationMinutes} mins</span>
                    <span className="rounded bg-slate-100 px-2 py-1">Pass: {ex.passingPercentage}%</span>
                    <span className="rounded bg-slate-100 px-2 py-1">Role: {ex.jobPosition?.title || "General"}</span>
                    <span className="rounded bg-slate-100 px-2 py-1">{ex._count?.attempts || 0} Attempts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB 4: QUESTION BANK ================= */}
        {activeTab === "QUESTIONS" && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <form onSubmit={handleAddQuestion} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                <h3 className="text-sm font-bold text-slate-900">Add Question</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-4">
                  <select value={newQ.sectionType} onChange={(e) => setNewQ({ ...newQ, sectionType: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="APTITUDE">General Aptitude</option>
                    <option value="REASONING">Logical Reasoning</option>
                    <option value="MECHANICAL">Mechanical Engineering</option>
                    <option value="ENGLISH">English & Comm</option>
                  </select>
                  <select value={newQ.subject} onChange={(e) => setNewQ({ ...newQ, subject: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    {MECH_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                    <option value="Quantitative Aptitude">Quantitative Aptitude</option>
                    <option value="Logical Reasoning">Logical Reasoning</option>
                    <option value="Grammar & Communication">Grammar & Communication</option>
                  </select>
                  <select value={newQ.difficulty} onChange={(e) => setNewQ({ ...newQ, difficulty: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="EASY">Easy</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="DIFFICULT">Difficult</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                  <select value={newQ.questionType} onChange={(e) => setNewQ({ ...newQ, questionType: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                    <option value="MCQ">MCQ</option>
                    <option value="NUMERICAL">Numerical</option>
                    <option value="DESCRIPTIVE">Descriptive</option>
                  </select>
                </div>
                <textarea required rows={2} placeholder="Question text..." value={newQ.questionText} onChange={(e) => setNewQ({ ...newQ, questionText: e.target.value })} className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                {newQ.questionType === "MCQ" && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input required placeholder="Option A" value={newQ.optA} onChange={(e) => setNewQ({ ...newQ, optA: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                    <input required placeholder="Option B" value={newQ.optB} onChange={(e) => setNewQ({ ...newQ, optB: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                    <input required placeholder="Option C" value={newQ.optC} onChange={(e) => setNewQ({ ...newQ, optC: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                    <input required placeholder="Option D" value={newQ.optD} onChange={(e) => setNewQ({ ...newQ, optD: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                    <select value={newQ.correctOpt} onChange={(e) => setNewQ({ ...newQ, correctOpt: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
                      <option value="A">Correct: A</option>
                      <option value="B">Correct: B</option>
                      <option value="C">Correct: C</option>
                      <option value="D">Correct: D</option>
                    </select>
                  </div>
                )}
                {newQ.questionType === "NUMERICAL" && (
                  <input required type="number" step="any" placeholder="Exact Numerical Answer" value={newQ.numericalAnswer} onChange={(e) => setNewQ({ ...newQ, numericalAnswer: e.target.value })} className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                )}
                <input placeholder="Explanation / Solution" value={newQ.explanation} onChange={(e) => setNewQ({ ...newQ, explanation: e.target.value })} className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <button type="submit" className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">Add Question</button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900">Bulk Import Questions (Excel)</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Columns: <code>sectionType</code>, <code>subject</code>, <code>difficulty</code>, <code>questionText</code>, <code>optA</code>..<code>optD</code>, <code>correct</code>
                </p>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkQuestionExcel} className="mt-4 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-blue-700" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Question Bank ({filteredQuestions.length})</h3>
                <select value={qFilter} onChange={(e) => setQFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
                  <option value="ALL">All Sections</option>
                  <option value="APTITUDE">General Aptitude</option>
                  <option value="REASONING">Logical Reasoning</option>
                  <option value="MECHANICAL">Mechanical Engineering</option>
                  <option value="ENGLISH">English & Communication</option>
                </select>
              </div>
              <div className="mt-4 space-y-2">
                {filteredQuestions.map((q) => (
                  <div key={q.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                    <div>
                      <div className="flex flex-wrap gap-1.5 mb-1">
                        <span className="rounded bg-blue-100 px-2 py-0.5 font-semibold text-blue-800">{q.sectionType}</span>
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-700">{q.subject}</span>
                        <span className="rounded bg-purple-100 px-2 py-0.5 text-purple-800">{q.difficulty}</span>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">{q.questionType} ({q.marks}m)</span>
                      </div>
                      <p className="font-medium text-slate-900">{q.questionText}</p>
                    </div>
                    <button onClick={() => deleteQuestion(q.id)} className="text-red-600 hover:text-red-800">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: AI INTERVIEWS ================= */}
        {activeTab === "INTERVIEWS" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900">Interview Sessions & AI Evaluations</h3>
              <p className="text-xs text-slate-500">
                Review transcripts, 100-mark rubric scores, and apply optional human-review adjustments.
              </p>
              <div className="mt-4 space-y-3">
                {interviewData.sessions?.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">No interview sessions recorded yet.</p>
                ) : (
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  interviewData.sessions?.map((s: any) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{s.student.fullName} ({s.student.rollNumber})</p>
                        <p className="text-slate-500">
                          Role: {s.jobPosition?.title || "Graduate Mechanical Engineer"} | Status: {s.status} | Warnings: {s.attempt?.warningCount ?? 0}/3
                          {s.attempt?.proctorTerminated ? " (Auto-Terminated)" : ""}
                        </p>
                        {s.evaluation && (
                          <p className="mt-1 font-semibold text-blue-700">
                            Raw: {s.evaluation.totalRawScore}/100 | Normalized: {s.evaluation.normalizedScore}/20{" "}
                            {s.evaluation.isMockEvaluation && "(Development Mock AI)"}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setSelectedSession(s);
                          setReviewNotes(s.evaluation?.humanReviewerNotes || "");
                          setReviewScore(s.evaluation?.humanAdjustedScore?.toString() || "");
                        }}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Review Transcript & Score
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {selectedSession && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">Interview Review — {selectedSession.student.fullName}</h3>
                    <button onClick={() => setSelectedSession(null)} className="text-xs font-semibold text-slate-500">Close</button>
                  </div>
                  {selectedSession.videoPath && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-950 p-3">
                      <p className="mb-2 text-xs font-semibold text-slate-300">Recorded Interview Video (Authorized Admin Playback)</p>
                      <video
                        controls
                        src={`/api/student/interview/video?sessionId=${selectedSession.id}`}
                        className="w-full max-h-64 rounded-lg"
                      />
                    </div>
                  )}
                  <div className="mt-4 space-y-3">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {selectedSession.transcripts?.map((t: any, i: number) => (
                      <div key={t.id} className="rounded-lg bg-slate-50 p-3 text-xs">
                        <p className="font-semibold text-slate-900">Q{i + 1}: {t.questionText}</p>
                        <p className="mt-1 text-slate-700">A: {t.answerText || "(No response)"}</p>
                      </div>
                    ))}
                  </div>
                  {selectedSession.evaluation && (
                    <div className="mt-5 border-t border-slate-200 pt-4 text-xs">
                      <h4 className="font-bold text-slate-900">Human Review Option</h4>
                      <p className="mt-1 text-slate-500">{selectedSession.evaluation.overallFeedback}</p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <input
                          type="number"
                          max="100"
                          placeholder="Human Adjusted Raw Score (0-100)"
                          value={reviewScore}
                          onChange={(e) => setReviewScore(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2"
                        />
                        <input
                          placeholder="Reviewer Notes"
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2"
                        />
                      </div>
                      <button
                        onClick={() => saveHumanReview(selectedSession.evaluation.id)}
                        className="mt-3 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white"
                      >
                        Save Human Review
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 6: RESULTS & REPORTS ================= */}
        {activeTab === "RESULTS" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-900">Candidate Results ({filteredResults.length})</span>
                <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
                  <option value="ALL">All Batches</option>
                  <option value="2026">Batch 2026</option>
                  <option value="2025">Batch 2025</option>
                </select>
              </div>
              <button
                onClick={() =>
                  exportResultsToExcel(
                    filteredResults.map((r) => ({
                      Rank: r.computedRank,
                      RollNumber: r.student.rollNumber,
                      Name: r.student.fullName,
                      Batch: r.student.batch,
                      Aptitude_20: r.aptitudeScore,
                      Reasoning_15: r.reasoningScore,
                      Mechanical_30: r.mechanicalScore,
                      English_15: r.englishScore,
                      AI_Interview_20: r.interviewScore,
                      Total_100: r.totalScore,
                      Grade: r.grade,
                      Status: r.student.shortlists?.[0]?.status || "UNDER_REVIEW",
                    }))
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
              >
                <Download className="h-4 w-4" /> Export Excel
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2">Rank</th>
                    <th className="py-2">Candidate</th>
                    <th className="py-2">Apt (20)</th>
                    <th className="py-2">Reas (15)</th>
                    <th className="py-2">Mech (30)</th>
                    <th className="py-2">Eng (15)</th>
                    <th className="py-2">AI Int (20)</th>
                    <th className="py-2">Total (100)</th>
                    <th className="py-2">Shortlist</th>
                    <th className="py-2">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredResults.map((r) => {
                    const currentStatus = r.student.shortlists?.[0]?.status || "UNDER_REVIEW";
                    return (
                      <tr key={r.id}>
                        <td className="py-2.5 font-bold text-blue-700">#{r.computedRank}</td>
                        <td className="py-2.5">
                          <p className="font-semibold text-slate-900">{r.student.fullName}</p>
                          <p className="text-[11px] text-slate-500">{r.student.rollNumber} • Batch {r.student.batch}</p>
                        </td>
                        <td className="py-2.5">{r.aptitudeScore}</td>
                        <td className="py-2.5">{r.reasoningScore}</td>
                        <td className="py-2.5">{r.mechanicalScore}</td>
                        <td className="py-2.5">{r.englishScore}</td>
                        <td className="py-2.5">{r.interviewScore}</td>
                        <td className="py-2.5 font-bold text-slate-900">{r.totalScore} ({r.grade})</td>
                        <td className="py-2.5">
                          <select
                            value={currentStatus}
                            onChange={(e) => updateShortlist(r.studentId, r.examinationId, r.id, e.target.value)}
                            className="rounded border border-slate-300 px-2 py-1 text-[11px]"
                          >
                            <option value="SHORTLISTED">Shortlisted</option>
                            <option value="UNDER_REVIEW">Under Review</option>
                            <option value="TRAINING_REQUIRED">Training Required</option>
                            <option value="REJECTED">Rejected</option>
                          </select>
                        </td>
                        <td className="py-2.5">
                          <button
                            onClick={() =>
                              downloadAssessmentPDF({
                                studentName: r.student.fullName,
                                rollNumber: r.student.rollNumber,
                                email: r.student.user?.email || "",
                                branch: r.student.branch,
                                batch: r.student.batch,
                                examTitle: r.examination.title,
                                aptitudeScore: r.aptitudeScore,
                                reasoningScore: r.reasoningScore,
                                mechanicalScore: r.mechanicalScore,
                                englishScore: r.englishScore,
                                interviewScore: r.interviewScore,
                                totalScore: r.totalScore,
                                percentage: r.percentage,
                                grade: r.grade,
                                rank: r.computedRank,
                                strengths: JSON.parse(r.strengthsJson || "[]"),
                                improvements: JSON.parse(r.improvementsJson || "[]"),
                                technicalAssessment: r.technicalAssessment,
                                communicationAssessment: r.communicationAssessment,
                                recommendedPositions: JSON.parse(r.recommendedPositionsJson || "[]"),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100"
                          >
                            <Download className="h-3 w-3" /> PDF
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
