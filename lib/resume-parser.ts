export interface ParsedResumeData {
  qualifications: string[];
  technicalSkills: string[];
  softwareKnowledge: string[];
  internships: string[];
  industrialTraining: string[];
  academicProjects: string[];
  certifications: string[];
  workExperience: string[];
  achievements: string[];
  rawSummary: string;
}

const KNOWN_SOFTWARE = [
  "AutoCAD",
  "SolidWorks",
  "ANSYS",
  "CATIA",
  "Creo",
  "Pro/E",
  "Fusion 360",
  "NX",
  "Siemens NX",
  "Mastercam",
  "MATLAB",
  "Simulink",
  "HyperMesh",
  "Abaqus",
  "Fluent",
  "CFD",
  "CNC",
  "PLC",
  "SCADA",
  "LabVIEW",
  "Python",
  "Excel",
  "Minitab",
  "SAP",
];

const KNOWN_MECH_SKILLS = [
  "Thermodynamics",
  "Fluid Mechanics",
  "Heat Transfer",
  "Strength of Materials",
  "Machine Design",
  "GD&T",
  "FEA",
  "Finite Element Analysis",
  "CAD",
  "CAM",
  "Manufacturing",
  "Machining",
  "Casting",
  "Forging",
  "Welding",
  "Six Sigma",
  "Lean Manufacturing",
  "Kaizen",
  "5S",
  "Quality Control",
  "Metrology",
  "HVAC",
  "Refrigeration",
  "IC Engines",
  "Robotics",
  "Mechatronics",
  "Hydraulics",
  "Pneumatics",
  "Maintenance",
  "TPM",
  "Root Cause Analysis",
  "FMEA",
];

export async function extractTextFromBuffer(
  buffer: Buffer,
  fileName: string
): Promise<string> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse");
      const data = await pdfParse(buffer);
      if (data?.text && data.text.trim().length > 0) {
        return data.text;
      }
    } catch (err) {
      console.warn("pdf-parse fallback triggered:", err);
    }
    // Fallback ASCII extraction for simple PDFs
    const raw = buffer.toString("utf-8");
    const matches = raw.match(/\(([^()]{3,})\)/g) || [];
    return matches.map((m) => m.slice(1, -1)).join(" ").slice(0, 12000);
  }

  if (lower.endsWith(".docx")) {
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    } catch (err) {
      console.warn("mammoth extraction failed:", err);
      return buffer.toString("utf-8").replace(/[^\x20-\x7E\n]/g, " ").slice(0, 12000);
    }
  }

  // Plain text / fallback
  return buffer.toString("utf-8").slice(0, 12000);
}

export function parseResumeText(text: string): ParsedResumeData {
  const cleanText = text.replace(/\r/g, "");
  const lines = cleanText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const lowerText = cleanText.toLowerCase();

  const softwareKnowledge = KNOWN_SOFTWARE.filter((sw) =>
    new RegExp(`\\b${sw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(cleanText)
  );

  const technicalSkills = KNOWN_MECH_SKILLS.filter((sk) =>
    new RegExp(`\\b${sk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(cleanText)
  );

  const qualifications: string[] = [];
  const qualPatterns = [
    /B\.?\s?Tech[^\n,;]{0,80}/gi,
    /B\.?\s?E\.?[^\n,;]{0,80}/gi,
    /M\.?\s?Tech[^\n,;]{0,80}/gi,
    /Diploma in Mechanical[^\n,;]{0,60}/gi,
    /Bachelor of (Engineering|Technology)[^\n,;]{0,60}/gi,
  ];
  for (const pat of qualPatterns) {
    const found = cleanText.match(pat);
    if (found) {
      qualifications.push(...found.map((s) => s.trim()));
    }
  }

  const internships = lines.filter((l) =>
    /(intern|internship|trainee|industrial training|summer training)/i.test(l)
  ).slice(0, 6);

  const industrialTraining = lines.filter((l) =>
    /(industrial training|workshop|plant visit|in-plant)/i.test(l)
  ).slice(0, 5);

  const academicProjects = lines.filter((l) =>
    /(project|design and fabrication|analysis of|simulation of|prototype|capstone)/i.test(l)
  ).slice(0, 6);

  const certifications = lines.filter((l) =>
    /(certif|nptel|coursera|udemy|solidworks associate|cswa|six sigma|iso)/i.test(l)
  ).slice(0, 6);

  const workExperience = lines.filter((l) =>
    /(engineer|experience|worked at|company|pvt ltd|limited|motors|industries)/i.test(l) &&
    !/(intern|college|university)/i.test(l)
  ).slice(0, 5);

  const achievements = lines.filter((l) =>
    /(award|winner|first prize|rank|hackathon|sae|baja|supra|scholarship|merit)/i.test(l)
  ).slice(0, 5);

  const rawSummary = lowerText.length > 0
    ? cleanText.slice(0, 600).trim()
    : "No readable text extracted from resume.";

  return {
    qualifications: Array.from(new Set(qualifications)).slice(0, 5),
    technicalSkills: Array.from(new Set(technicalSkills)),
    softwareKnowledge: Array.from(new Set(softwareKnowledge)),
    internships,
    industrialTraining,
    academicProjects,
    certifications,
    workExperience,
    achievements,
    rawSummary,
  };
}
