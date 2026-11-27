import { ParsedResumeData } from "./resume-parser";

export const PREDEFINED_INTERVIEW_QUESTIONS = [
  "Tell me about yourself.",
  "Explain your educational background.",
  "Why did you choose Mechanical Engineering?",
  "What are your technical strengths?",
  "Which mechanical engineering subject are you most confident in?",
  "Explain your final-year project.",
  "What challenges did you face during your project?",
  "What are your career goals?",
  "Why should we select you?",
  "What are your strengths and weaknesses?",
];

export interface GeneratedQuestionItem {
  questionOrder: number;
  sourceType: "PREDEFINED" | "RESUME" | "POSITION" | "FOLLOW_UP";
  questionText: string;
  expectedFocus: string;
}

export interface InterviewEvaluationResult {
  englishCommScore: number; // 0-25
  technicalKnowledgeScore: number; // 0-25
  confidenceQualityScore: number; // 0-15
  problemSolvingScore: number; // 0-15
  professionalismScore: number; // 0-10
  visualPresentationScore: number; // 0-10
  totalRawScore: number; // 0-100
  normalizedScore: number; // 0-20
  overallFeedback: string;
  strengths: string[];
  improvements: string[];
  isMockEvaluation: boolean;
}

export function isLiveAIConfigured(): boolean {
  return Boolean(
    (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10) ||
      (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10)
  );
}

async function callLLM(prompt: string): Promise<string | null> {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (openaiKey && openaiKey.length > 10) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are an expert Senior Mechanical Engineering Technical Interviewer and Recruitment Evaluator. Respond strictly in the requested JSON format when asked.",
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.4,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data.choices?.[0]?.message?.content ?? null;
      }
    } catch (err) {
      console.warn("OpenAI API error, falling back to mock mode:", err);
    }
  }

  if (geminiKey && geminiKey.length > 10) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
      }
    } catch (err) {
      console.warn("Gemini API error, falling back to mock mode:", err);
    }
  }

  return null;
}

export function generatePersonalizedInterviewQuestions(params: {
  resumeData: ParsedResumeData | null;
  jobPositionTitle: string;
  positionSampleQuestions: string[];
  predefinedQuestions?: string[];
  enableResumeQuestions?: boolean;
}): GeneratedQuestionItem[] {
  const questions: GeneratedQuestionItem[] = [];
  const used = new Set<string>();
  const addQ = (
    sourceType: GeneratedQuestionItem["sourceType"],
    questionText: string,
    expectedFocus: string
  ) => {
    const norm = questionText.trim().toLowerCase();
    if (!used.has(norm)) {
      used.add(norm);
      questions.push({
        questionOrder: questions.length + 1,
        sourceType,
        questionText: questionText.trim(),
        expectedFocus,
      });
    }
  };

  // 1. Always start with "Tell me about yourself."
  const predefined =
    params.predefinedQuestions && params.predefinedQuestions.length > 0
      ? params.predefinedQuestions
      : PREDEFINED_INTERVIEW_QUESTIONS;

  addQ("PREDEFINED", "Tell me about yourself.", "Introduction, clarity, and background");

  // Add 3 more core predefined questions
  for (const q of predefined.slice(1, 5)) {
    addQ("PREDEFINED", q, "Core motivation & mechanical fundamentals");
  }

  // 2. Resume-based questions
  if (params.enableResumeQuestions !== false && params.resumeData) {
    const sw = params.resumeData.softwareKnowledge;
    if (sw.some((s) => /autocad/i.test(s))) {
      addQ(
        "RESUME",
        "Your resume mentions AutoCAD. How do you manage layers, dimensioning standards, and assembly drawings in AutoCAD?",
        "AutoCAD drafting & engineering standards"
      );
    }
    if (sw.some((s) => /solidworks/i.test(s))) {
      addQ(
        "RESUME",
        "You have listed SolidWorks on your resume. Explain your approach to parametric 3D modeling, mates, and resolving rebuild errors in complex assemblies.",
        "SolidWorks 3D modeling & CAD workflow"
      );
    }
    if (sw.some((s) => /ansys|abaqus|hypermesh|fluent|cfd/i.test(s))) {
      addQ(
        "RESUME",
        "I see simulation/FEA tools like ANSYS on your resume. How do you choose mesh density, boundary conditions, and validate FEA results?",
        "FEA / simulation methodology"
      );
    }
    if (sw.some((s) => /cnc|mastercam/i.test(s))) {
      addQ(
        "RESUME",
        "Your resume highlights CNC experience. Explain G-code/M-code basics, toolpath selection, and how you determine cutting speed and feed rate.",
        "CNC programming & manufacturing"
      );
    }
    if (params.resumeData.internships.length > 0) {
      addQ(
        "RESUME",
        `Tell me about your practical experience during your internship (${params.resumeData.internships[0].slice(0, 80)}). What specific engineering problem did you help solve?`,
        "Industrial & internship exposure"
      );
    }
    if (params.resumeData.academicProjects.length > 0) {
      addQ(
        "RESUME",
        `Walk me through the design methodology, material selection, and testing results of your project: "${params.resumeData.academicProjects[0].slice(0, 80)}".`,
        "Project methodology & engineering judgement"
      );
    }
  }

  // 3. Position-based questions
  const posQuestions =
    params.positionSampleQuestions.length > 0
      ? params.positionSampleQuestions
      : getDefaultPositionQuestions(params.jobPositionTitle);

  for (const pq of posQuestions.slice(0, 3)) {
    addQ("POSITION", pq, `${params.jobPositionTitle} role competency`);
  }

  return questions.slice(0, 10);
}

export function getDefaultPositionQuestions(positionTitle: string): string[] {
  const lower = positionTitle.toLowerCase();
  if (lower.includes("design")) {
    return [
      "Explain the difference between engineering stress and true stress-strain.",
      "How do you select an appropriate Factor of Safety for a dynamic load component?",
      "Explain clearance, transition, and interference fits, and where GD&T is critical.",
    ];
  }
  if (lower.includes("production") || lower.includes("manufacturing")) {
    return [
      "Explain the key differences between sand casting, die casting, and forging.",
      "How do lean manufacturing principles like 5S and Kaizen reduce cycle time?",
      "What quality control techniques (e.g., SPC, control charts) do you apply on a shop floor?",
    ];
  }
  if (lower.includes("quality")) {
    return [
      "What is the difference between Quality Control and Quality Assurance?",
      "Explain Cp and Cpk in Statistical Process Control.",
      "How would you conduct a Root Cause Analysis (RCA) for a recurring dimensional defect?",
    ];
  }
  if (lower.includes("hvac")) {
    return [
      "Explain the vapor compression refrigeration cycle and the role of each component.",
      "How do you calculate cooling load for an industrial space?",
      "What is the difference between sensible heat and latent heat in psychrometrics?",
    ];
  }
  if (lower.includes("cnc")) {
    return [
      "Differentiate between G00, G01, G02, and G03 codes in CNC programming.",
      "How do you compensate for tool wear and tool nose radius on a CNC lathe?",
      "What factors determine optimal spindle speed and feed rate for stainless steel?",
    ];
  }
  return [
    "How do the Laws of Thermodynamics apply to real-world mechanical systems?",
    "Explain how you would diagnose excessive vibration in a rotating shaft assembly.",
    "How do you ensure manufacturability and cost-effectiveness in an engineering design?",
  ];
}

export async function generateFollowUpQuestion(params: {
  previousQuestion: string;
  studentAnswer: string;
  existingQuestions: string[];
  jobPositionTitle: string;
}): Promise<{ questionText: string; isMockMode: boolean }> {
  const live = isLiveAIConfigured();
  if (live) {
    const prompt = `Position: ${params.jobPositionTitle}
Previous Question: "${params.previousQuestion}"
Candidate's Answer: "${params.studentAnswer}"
Already asked questions (DO NOT repeat): ${JSON.stringify(params.existingQuestions)}

Generate ONE concise, insightful technical or behavioral follow-up question based directly on the candidate's answer. Return ONLY the question text.`;

    const llmReply = await callLLM(prompt);
    if (llmReply && llmReply.trim().length > 10) {
      return { questionText: llmReply.trim().replace(/^"|"$/g, ""), isMockMode: false };
    }
  }

  // Clearly-labeled Development Mock Mode follow-up generator
  const ans = params.studentAnswer.toLowerCase();
  let followUp =
    "Can you give a concrete engineering example or quantitative metric to support what you just explained?";
  if (ans.includes("project") || ans.includes("design") || ans.includes("prototype")) {
    followUp =
      "In that project, what specific trade-offs did you make between cost, material strength, and manufacturability?";
  } else if (ans.includes("solidworks") || ans.includes("cad") || ans.includes("ansys")) {
    followUp =
      "How did you validate your CAD/simulation assumptions against hand calculations or physical testing?";
  } else if (ans.includes("thermodynamics") || ans.includes("heat") || ans.includes("fluid")) {
    followUp =
      "What assumptions did you make in that thermal/fluid system, and how would efficiency change under off-design conditions?";
  } else if (ans.includes("intern") || ans.includes("company") || ans.includes("plant")) {
    followUp =
      "What safety standards or quality protocols did you follow during that industrial experience?";
  }

  return { questionText: followUp, isMockMode: true };
}

export async function evaluateInterviewTranscript(params: {
  transcripts: Array<{ questionText: string; answerText: string }>;
  jobPositionTitle: string;
  resumeSkills: string[];
  cameraCheckPassed: boolean;
}): Promise<InterviewEvaluationResult> {
  const live = isLiveAIConfigured();

  if (live) {
    const prompt = `Evaluate this Mechanical Engineering candidate interview for the role of "${params.jobPositionTitle}".
Candidate Resume Skills: ${params.resumeSkills.join(", ")}
Transcript:
${params.transcripts.map((t, i) => `Q${i + 1}: ${t.questionText}\nA${i + 1}: ${t.answerText}`).join("\n\n")}

CRITICAL FAIRNESS RULES:
- Evaluate actual technical & communication substance, NOT verbosity.
- Do not infer personality, honesty, or employability from facial expressions or gaze.
- Visual presentation (max 10) is strictly about basic camera framing/audio-video clarity if supported.

Return ONLY valid JSON with these exact keys:
{
  "englishCommScore": <0-25>,
  "technicalKnowledgeScore": <0-25>,
  "confidenceQualityScore": <0-15>,
  "problemSolvingScore": <0-15>,
  "professionalismScore": <0-10>,
  "visualPresentationScore": <0-10>,
  "overallFeedback": "<string>",
  "strengths": ["<string>"],
  "improvements": ["<string>"]
}`;

    const llmReply = await callLLM(prompt);
    if (llmReply) {
      try {
        const jsonMatch = llmReply.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const english = clamp(Number(parsed.englishCommScore) || 0, 0, 25);
          const tech = clamp(Number(parsed.technicalKnowledgeScore) || 0, 0, 25);
          const conf = clamp(Number(parsed.confidenceQualityScore) || 0, 0, 15);
          const prob = clamp(Number(parsed.problemSolvingScore) || 0, 0, 15);
          const prof = clamp(Number(parsed.professionalismScore) || 0, 0, 10);
          const vis = clamp(Number(parsed.visualPresentationScore) || 0, 0, 10);
          const totalRaw = round1(english + tech + conf + prob + prof + vis);
          return {
            englishCommScore: english,
            technicalKnowledgeScore: tech,
            confidenceQualityScore: conf,
            problemSolvingScore: prob,
            professionalismScore: prof,
            visualPresentationScore: vis,
            totalRawScore: totalRaw,
            normalizedScore: round1((totalRaw / 100) * 20),
            overallFeedback: String(parsed.overallFeedback || "AI evaluation completed."),
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
            improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
            isMockEvaluation: false,
          };
        }
      } catch (err) {
        console.warn("Failed to parse LLM evaluation JSON, using mock evaluator:", err);
      }
    }
  }

  // Development Mock AI Evaluation: Substance-aware heuristic (does NOT reward empty/repetitive/rambling text)
  const techKeywords = [
    "stress", "strain", "thermodynamics", "entropy", "enthalpy", "reynolds", "bernoulli",
    "cad", "solidworks", "autocad", "ansys", "fea", "tolerance", "gd&t", "cnc", "casting",
    "forging", "welding", "torque", "efficiency", "factor of safety", "heat transfer",
    "conduction", "convection", "pump", "turbine", "gear", "bearing", "shaft", "material",
    "steel", "aluminum", "six sigma", "lean", "metrology", "micrometer", "calibration",
  ];

  let answeredCount = 0;
  let substantiveAnswers = 0;
  let uniqueTechHits = new Set<string>();
  let totalUniqueWords = new Set<string>();
  let fillerPenalty = 0;

  for (const item of params.transcripts) {
    const ans = (item.answerText || "").trim();
    if (ans.length > 0) answeredCount++;
    const words = ans.toLowerCase().split(/\s+/).filter(Boolean);
    const uniqueWordsInAns = new Set(words);
    // Detect repetitive/spammy text (speaking continuously without substance)
    const lexicalDiversity = words.length > 0 ? uniqueWordsInAns.size / words.length : 0;

    if (words.length >= 12 && lexicalDiversity >= 0.35) {
      substantiveAnswers++;
    } else if (words.length > 25 && lexicalDiversity < 0.3) {
      fillerPenalty += 2;
    }

    for (const w of uniqueWordsInAns) {
      totalUniqueWords.add(w);
    }
    for (const kw of techKeywords) {
      if (ans.toLowerCase().includes(kw)) {
        uniqueTechHits.add(kw);
      }
    }
  }

  const totalQuestions = Math.max(params.transcripts.length, 1);
  const completionRatio = answeredCount / totalQuestions;
  const substanceRatio = substantiveAnswers / totalQuestions;

  const englishCommScore = round1(
    clamp(8 + substanceRatio * 12 + Math.min(totalUniqueWords.size / 40, 5) - fillerPenalty, 2, 24)
  );
  const technicalKnowledgeScore = round1(
    clamp(6 + Math.min(uniqueTechHits.size * 2.1, 14) + substanceRatio * 4, 2, 24)
  );
  const confidenceQualityScore = round1(
    clamp(4 + substanceRatio * 9 + completionRatio * 2 - fillerPenalty, 2, 14.5)
  );
  const problemSolvingScore = round1(
    clamp(4 + Math.min(uniqueTechHits.size * 1.2, 6) + substanceRatio * 4.5, 2, 14.5)
  );
  const professionalismScore = round1(clamp(4 + completionRatio * 5.5, 2, 9.5));
  const visualPresentationScore = params.cameraCheckPassed ? 8 : 6;

  const totalRawScore = round1(
    englishCommScore +
      technicalKnowledgeScore +
      confidenceQualityScore +
      problemSolvingScore +
      professionalismScore +
      visualPresentationScore
  );
  const normalizedScore = round1((totalRawScore / 100) * 20);

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (uniqueTechHits.size >= 4) {
    strengths.push(`Demonstrated mechanical terminology (${Array.from(uniqueTechHits).slice(0, 5).join(", ")}).`);
  } else {
    improvements.push("Incorporate more specific mechanical engineering principles, standards, and quantitative examples.");
  }

  if (substanceRatio >= 0.7) {
    strengths.push("Provided structured, relevant responses across most interview prompts.");
  } else {
    improvements.push("Elaborate with clear STAR-method examples (Situation, Task, Action, Result) for project and internship questions.");
  }

  if (fillerPenalty > 0) {
    improvements.push("Avoid repetitive phrasing; focus on concise, direct technical explanations.");
  }

  if (strengths.length === 0) {
    strengths.push("Completed the structured interview workflow.");
  }

  return {
    englishCommScore,
    technicalKnowledgeScore,
    confidenceQualityScore,
    problemSolvingScore,
    professionalismScore,
    visualPresentationScore,
    totalRawScore,
    normalizedScore,
    overallFeedback: `[Development Mock AI Mode] Evaluated ${answeredCount}/${totalQuestions} responses for ${params.jobPositionTitle}. Technical keyword coverage: ${uniqueTechHits.size} domain concepts. Note: Configure OPENAI_API_KEY or GEMINI_API_KEY in .env for live LLM evaluation.`,
    strengths,
    improvements,
    isMockEvaluation: true,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}
