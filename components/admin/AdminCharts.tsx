"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from "recharts";

interface AdminChartsProps {
  performanceDistribution: Array<{ range: string; count: number }>;
  subjectPerformance: Array<{ subject: string; avgScore: number; maxMarks: number; pct: number }>;
  batchPerformance: Array<{ batch: string; avgPercentage: number; students: number }>;
  interviewScores: Array<{ name: string; interviewScore: number; totalScore: number }>;
}

export function AdminCharts({
  performanceDistribution,
  subjectPerformance,
  batchPerformance,
  interviewScores,
}: AdminChartsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Performance Distribution */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">Student Performance Distribution</h3>
        <p className="text-xs text-slate-500">Count of candidates across score bands</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={performanceDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="range" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Students" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Subject-wise Performance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">Section & Subject-wise Performance (%)</h3>
        <p className="text-xs text-slate-500">Average percentage across all 5 assessment sections</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subjectPerformance} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
              <YAxis dataKey="subject" type="category" width={125} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="pct" name="Avg %" fill="#0f766e" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Batch-wise Performance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">Batch-wise Average Percentage</h3>
        <p className="text-xs text-slate-500">Comparison across graduating batches</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchPerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="batch" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="avgPercentage" name="Avg Score %" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interview Scores vs Total Score */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-800">AI Interview (/20) vs Total Score (/100)</h3>
        <p className="text-xs text-slate-500">Top candidates comparison</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={interviewScores}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="totalScore" name="Total (/100)" stroke="#1d4ed8" fill="#dbeafe" />
              <Area type="monotone" dataKey="interviewScore" name="Interview (/20)" stroke="#0f766e" fill="#ccfbf1" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
