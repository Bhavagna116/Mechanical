"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MailCheck, CheckCircle2, ArrowLeft, ShieldCheck, Clock } from "lucide-react";

export default function StudentResultsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/student/results");
        if (res.status === 401 || res.status === 403) {
          router.push("/login");
          return;
        }
        const data = await res.json();
        setResults(data.results || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  if (loading) {
    return <div className="py-24 text-center text-sm text-slate-500">Confirming submission status...</div>;
  }

  const latest = results[0];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/student/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Student Workspace
          </Link>
          <span className="text-sm font-bold text-slate-900">Assessment Submission</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {results.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <Clock className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">No Completed Assessment Yet</h2>
            <p className="mt-1 text-xs text-slate-500">
              Complete all 4 written sections and the AI Video Interview to submit your assessment.
            </p>
            <Link
              href="/student/dashboard"
              className="mt-5 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Go to Assessments
            </Link>
          </div>
        ) : (
          <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm sm:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <MailCheck className="h-8 w-8" />
            </div>

            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> Assessment Submitted Successfully
            </span>

            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Thank You for Completing Your Assessment!
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Thank you, <strong>{latest.student?.fullName}</strong>. Your written examination responses and AI Video Interview have been securely recorded.{" "}
              <strong className="text-slate-900">
                You will receive an email at {latest.student?.user?.email || "your registered email"} with your marks
              </strong>{" "}
              and evaluation outcome once reviewed by the recruitment team.
            </p>

            <div className="mx-auto mt-8 grid max-w-lg gap-3 text-left sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Examination</p>
                <p className="mt-1 text-xs font-bold text-slate-900">{latest.examination?.title}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Result Delivery</p>
                <p className="mt-1 text-xs font-bold text-emerald-700">Result via Email</p>
              </div>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2.5 text-xs text-blue-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />
              <span>Marks and rankings are confidential and released directly to your email by the Admin team.</span>
            </div>

            <div className="mt-8">
              <Link
                href="/student/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Return to Student Workspace
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
