import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import Link from "next/link";
import {
  Cog,
  ShieldCheck,
  Video,
  FileSpreadsheet,
  BarChart3,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default async function HomePage() {
  const session = await getCurrentSession();
  if (session?.role === "ADMIN") redirect("/admin/dashboard");
  if (session?.role === "STUDENT") redirect("/student/dashboard");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white">
      <header className="border-b border-white/10 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/30">
              <Cog className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">JobReciepe</h1>
              <p className="text-xs text-slate-400">Mechanical Engineering Assessment & Recruitment</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login?mode=REGISTER"
              className="rounded-lg border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Student Sign Up
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Portal Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Enterprise Campus Recruitment Platform
            </span>
            <h2 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl">
              AI-Powered Mechanical Engineering{" "}
              <span className="text-blue-400">Exam & Interview</span> Portal
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-slate-300">
              End-to-end technical assessment combining General Aptitude, Logical Reasoning,
              18 Core Mechanical Engineering subjects, English Communication, and an
              adaptive Resume- & Position-aware AI Video Interview.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/login?mode=REGISTER"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
              >
                Candidate Registration <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Candidate Sign In
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Cog,
                title: "18 Core Mech Subjects",
                desc: "Thermodynamics, SOM, Fluid Mechanics, CAD/CAM, Robotics, Metrology & more.",
              },
              {
                icon: Video,
                title: "AI Video Interview",
                desc: "Camera/mic verification, speech-to-text, resume-parsed & position-specific questions.",
              },
              {
                icon: BarChart3,
                title: "Real-Time Analytics",
                desc: "Subject-wise, batch-wise charts, automatic ranking, and candidate shortlisting.",
              },
              {
                icon: FileSpreadsheet,
                title: "PDF & Excel Reports",
                desc: "Bulk Excel student/question import and downloadable PDF candidate scorecards.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
              >
                <card.icon className="h-8 w-8 text-blue-400" />
                <h3 className="mt-4 font-semibold text-white">{card.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-300">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Unified Single-URL Role-Based Access
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Server-Side Timer & Autosave
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> PDF/DOCX Resume Skill Extraction
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Ethical & Transparent AI Scoring
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
