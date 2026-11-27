"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export interface ReportResultData {
  studentName: string;
  rollNumber: string;
  email: string;
  branch: string;
  batch: string;
  examTitle: string;
  aptitudeScore: number;
  reasoningScore: number;
  mechanicalScore: number;
  englishScore: number;
  interviewScore: number;
  totalScore: number;
  percentage: number;
  grade: string;
  rank: number | string;
  strengths: string[];
  improvements: string[];
  technicalAssessment: string;
  communicationAssessment: string;
  recommendedPositions: string[];
  isMockEvaluation?: boolean;
  interviewBreakdown?: {
    englishCommScore: number;
    technicalKnowledgeScore: number;
    confidenceQualityScore: number;
    problemSolvingScore: number;
    professionalismScore: number;
    visualPresentationScore: number;
    totalRawScore: number;
  } | null;
}

export function downloadAssessmentPDF(data: ReportResultData) {
  const doc = new jsPDF();

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text("JobReciepe - Candidate Assessment Report", 14, 16);
  doc.setFontSize(10);
  doc.text(data.examTitle, 14, 25);

  // Candidate Details
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(`Candidate: ${data.studentName} (${data.rollNumber})`, 14, 44);
  doc.text(`Email: ${data.email}`, 14, 51);
  doc.text(`Branch / Batch: ${data.branch} | Batch ${data.batch}`, 14, 58);

  doc.setFontSize(12);
  doc.text(`Overall Score: ${data.totalScore} / 100 (${data.percentage}%)`, 130, 44);
  doc.text(`Grade: ${data.grade}   |   Rank: #${data.rank}`, 130, 52);

  // Section-wise Score Table
  autoTable(doc, {
    startY: 66,
    head: [["Assessment Section", "Max Marks", "Score Obtained", "Percentage"]],
    body: [
      ["1. General Aptitude", "20", String(data.aptitudeScore), `${Math.round((data.aptitudeScore / 20) * 100)}%`],
      ["2. Logical Reasoning", "15", String(data.reasoningScore), `${Math.round((data.reasoningScore / 15) * 100)}%`],
      ["3. Mechanical Engineering Core", "30", String(data.mechanicalScore), `${Math.round((data.mechanicalScore / 30) * 100)}%`],
      ["4. English Language & Communication", "15", String(data.englishScore), `${Math.round((data.englishScore / 15) * 100)}%`],
      ["5. AI-Powered Video Interview (Normalized)", "20", String(data.interviewScore), `${Math.round((data.interviewScore / 20) * 100)}%`],
      ["TOTAL ASSESSMENT SCORE", "100", String(data.totalScore), `${data.percentage}%`],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 64, 175] },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let y = (doc as any).lastAutoTable.finalY + 10;

  if (data.interviewBreakdown) {
    const b = data.interviewBreakdown;
    doc.setFontSize(11);
    doc.text(
      `AI Interview 100-Mark Breakdown ${data.isMockEvaluation ? "(Development Mock Mode)" : ""}:`,
      14,
      y
    );
    autoTable(doc, {
      startY: y + 4,
      head: [["Parameter", "Max", "Score"]],
      body: [
        ["English Communication", "25", String(b.englishCommScore)],
        ["Technical Knowledge", "25", String(b.technicalKnowledgeScore)],
        ["Confidence & Response Quality", "15", String(b.confidenceQualityScore)],
        ["Problem-Solving Ability", "15", String(b.problemSolvingScore)],
        ["Professionalism", "10", String(b.professionalismScore)],
        ["Visual Presentation", "10", String(b.visualPresentationScore)],
        ["Raw Interview Total -> Normalized (/20)", "100", `${b.totalRawScore} -> ${data.interviewScore}`],
      ],
      theme: "striped",
      headStyles: { fillColor: [15, 118, 110] },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  doc.setFontSize(10);
  const addBlock = (title: string, text: string) => {
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.text(title, 14, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 14, y);
    y += lines.length * 5 + 4;
  };

  addBlock("Technical Skill Assessment:", data.technicalAssessment);
  addBlock("Communication Assessment:", data.communicationAssessment);
  addBlock("Key Strengths:", data.strengths.join(" • ") || "N/A");
  addBlock("Areas Requiring Improvement:", data.improvements.join(" • ") || "N/A");
  addBlock("Recommended Job Positions:", data.recommendedPositions.join(", ") || "Graduate Mechanical Engineer");

  doc.save(`${data.rollNumber}_${data.studentName.replace(/\s+/g, "_")}_Report.pdf`);
}

export function exportResultsToExcel(rows: Array<Record<string, unknown>>, fileName = "JobReciepe_Results.xlsx") {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Results");
  XLSX.writeFile(workbook, fileName);
}

export async function parseExcelFile<T = Record<string, unknown>>(file: File): Promise<T[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json<T>(sheet);
}
