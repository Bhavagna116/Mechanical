import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface SeedQuestion {
  sectionType: "APTITUDE" | "REASONING" | "MECHANICAL" | "ENGLISH";
  subject: string;
  topic: string;
  difficulty: "EASY" | "MODERATE" | "DIFFICULT" | "ADVANCED";
  questionType: "MCQ" | "NUMERICAL" | "DESCRIPTIVE";
  questionText: string;
  numericalAnswer?: number;
  numericalTolerance?: number;
  explanation: string;
  marks: number;
  options?: Array<{ label: string; text: string; isCorrect: boolean }>;
}

const JOB_POSITIONS = [
  {
    title: "Graduate Mechanical Engineer",
    department: "Core Engineering",
    description: "Entry-level mechanical engineering role across design, thermal, and manufacturing operations.",
    keySkills: ["Thermodynamics", "Strength of Materials", "AutoCAD", "Engineering Mechanics", "Problem Solving"],
    sampleQuestions: [
      "How do the Laws of Thermodynamics apply to real-world mechanical systems?",
      "Explain how you would diagnose excessive vibration in a rotating shaft assembly.",
      "How do you ensure manufacturability and cost-effectiveness in an engineering design?",
    ],
  },
  {
    title: "Design Engineer",
    department: "R&D / Product Design",
    description: "3D CAD modeling, GD&T, FEA validation, and component design for mechanical systems.",
    keySkills: ["SolidWorks", "AutoCAD", "GD&T", "ANSYS", "Machine Design"],
    sampleQuestions: [
      "Explain the difference between engineering stress and true stress-strain.",
      "What is factor of safety and how do you choose it for dynamic loads?",
      "Explain different types of fits and tolerances and where GD&T is applied.",
    ],
  },
  {
    title: "Production Engineer",
    department: "Manufacturing Operations",
    description: "Shop-floor production planning, lean manufacturing, CNC operations, and cycle-time optimization.",
    keySkills: ["Lean Manufacturing", "CNC", "Casting & Forging", "Quality Control", "5S"],
    sampleQuestions: [
      "Explain different manufacturing processes used for mass production.",
      "What is CNC machining and how does it improve repeatability?",
      "Explain the difference between casting and forging.",
    ],
  },
  {
    title: "Quality Control Engineer",
    department: "Quality Assurance",
    description: "Metrology, SPC, root cause analysis, and ISO quality compliance.",
    keySkills: ["Metrology", "SPC", "FMEA", "Six Sigma", "Root Cause Analysis"],
    sampleQuestions: [
      "Differentiate between Quality Control and Quality Assurance.",
      "Explain Cp and Cpk in Statistical Process Control.",
      "How do you perform Root Cause Analysis for a recurring dimensional defect?",
    ],
  },
  {
    title: "Maintenance Engineer",
    department: "Plant Maintenance",
    description: "Preventive, predictive, and breakdown maintenance of industrial machinery.",
    keySkills: ["TPM", "Hydraulics", "Pneumatics", "Vibration Analysis", "Lubrication"],
    sampleQuestions: [
      "Differentiate between preventive maintenance and predictive maintenance.",
      "How do you troubleshoot overheating in a centrifugal pump?",
      "Explain Total Productive Maintenance (TPM) pillars.",
    ],
  },
  {
    title: "Manufacturing Engineer",
    department: "Process Engineering",
    description: "Process design, tooling, jigs & fixtures, and automation integration.",
    keySkills: ["Jigs & Fixtures", "Process Planning", "CAD/CAM", "Welding", "Machining"],
    sampleQuestions: [
      "Explain the 3-2-1 principle of location in jigs and fixtures.",
      "How do you select cutting tool materials for high-speed machining?",
      "What factors influence weldability of carbon steels?",
    ],
  },
  {
    title: "HVAC Engineer",
    department: "Building & Industrial HVAC",
    description: "Thermal load calculation, duct design, chillers, and psychrometric systems.",
    keySkills: ["HVAC", "Refrigeration", "Heat Transfer", "Psychrometrics", "AutoCAD"],
    sampleQuestions: [
      "Explain the vapor compression refrigeration cycle and each component's function.",
      "How do you calculate cooling load for an industrial facility?",
      "Differentiate between sensible heat and latent heat.",
    ],
  },
  {
    title: "Automobile Engineer",
    department: "Automotive Systems",
    description: "Powertrain, IC engines, chassis, braking, and vehicle dynamics.",
    keySkills: ["IC Engines", "Vehicle Dynamics", "Transmission", "CAD", "Thermal Management"],
    sampleQuestions: [
      "Compare Otto cycle and Diesel cycle efficiency at the same compression ratio.",
      "Explain the working of a differential in an automobile.",
      "What are the primary methods to reduce NOx emissions in CI engines?",
    ],
  },
  {
    title: "CAD Engineer",
    department: "Engineering Design",
    description: "Parametric 3D modeling, surfacing, sheet metal, and drafting standards.",
    keySkills: ["SolidWorks", "CATIA", "Creo", "AutoCAD", "GD&T"],
    sampleQuestions: [
      "What is the difference between parametric and direct 3D modeling?",
      "How do you handle sheet metal bend allowance and K-factor in CAD?",
      "Explain the importance of datum reference frames in engineering drawings.",
    ],
  },
  {
    title: "CNC Programmer",
    department: "Precision Machining",
    description: "G-code/M-code programming, CAM toolpaths, and multi-axis machining.",
    keySkills: ["CNC", "Mastercam", "G-Code", "Tooling", "Metrology"],
    sampleQuestions: [
      "Explain the difference between G00, G01, G02, and G03 commands.",
      "How do you calculate spindle RPM and feed rate from cutting speed?",
      "What is cutter radius compensation (G41/G42) and why is it used?",
    ],
  },
  {
    title: "Research and Development Engineer",
    department: "Innovation & R&D",
    description: "Prototyping, experimental testing, CFD/FEA simulation, and new product development.",
    keySkills: ["ANSYS", "CFD", "MATLAB", "Prototyping", "Design of Experiments"],
    sampleQuestions: [
      "How do you validate a new mechanical prototype from concept to production?",
      "Explain mesh independence in FEA/CFD simulations.",
      "How do you apply Design of Experiments (DOE) to optimize a product?",
    ],
  },
];

const SEED_QUESTIONS: SeedQuestion[] = [
  // ================= SECTION 1: GENERAL APTITUDE (12) =================
  {
    sectionType: "APTITUDE",
    subject: "Number Systems",
    topic: "Divisibility & Remainders",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "What is the remainder when 7^100 is divided by 6?",
    explanation: "Since 7 ≡ 1 (mod 6), 7^100 ≡ 1^100 = 1 (mod 6).",
    marks: 2,
    options: [
      { label: "A", text: "1", isCorrect: true },
      { label: "B", text: "2", isCorrect: false },
      { label: "C", text: "4", isCorrect: false },
      { label: "D", text: "5", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Percentages",
    topic: "Percentage Change",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "If the price of steel increases by 25%, by what percentage must consumption be reduced so that total expenditure remains unchanged?",
    explanation: "Reduction = (25 / 125) × 100 = 20%.",
    marks: 2,
    options: [
      { label: "A", text: "15%", isCorrect: false },
      { label: "B", text: "20%", isCorrect: true },
      { label: "C", text: "25%", isCorrect: false },
      { label: "D", text: "30%", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Profit and Loss",
    topic: "Discount & Margin",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "A CNC tool is sold for Rs. 4,500 at a loss of 10%. At what price should it be sold to gain 15%?",
    explanation: "Cost Price = 4500 / 0.9 = 5000. Selling Price for 15% gain = 5000 × 1.15 = Rs. 5,750.",
    marks: 2,
    options: [
      { label: "A", text: "Rs. 5,500", isCorrect: false },
      { label: "B", text: "Rs. 5,625", isCorrect: false },
      { label: "C", text: "Rs. 5,750", isCorrect: true },
      { label: "D", text: "Rs. 6,000", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Time and Work",
    topic: "Combined Efficiency",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Machine A can complete a batch in 12 hours and Machine B in 18 hours. Working together, how long will they take to complete the batch?",
    explanation: "Combined rate = 1/12 + 1/18 = 5/36 per hour. Time = 36/5 = 7.2 hours (7 hours 12 minutes).",
    marks: 2,
    options: [
      { label: "A", text: "6.5 hours", isCorrect: false },
      { label: "B", text: "7.2 hours", isCorrect: true },
      { label: "C", text: "7.5 hours", isCorrect: false },
      { label: "D", text: "8.0 hours", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Time, Speed and Distance",
    topic: "Relative Speed",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "A train 180 m long is running at 72 km/h. How much time will it take to cross a platform 220 m long?",
    explanation: "Speed = 72 × (5/18) = 20 m/s. Total distance = 180 + 220 = 400 m. Time = 400 / 20 = 20 s.",
    marks: 2,
    options: [
      { label: "A", text: "15 seconds", isCorrect: false },
      { label: "B", text: "18 seconds", isCorrect: false },
      { label: "C", text: "20 seconds", isCorrect: true },
      { label: "D", text: "25 seconds", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Ratios and Proportions",
    topic: "Alloy Mixtures",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "An alloy of 60 kg contains copper and zinc in the ratio 3:2. How much zinc is in the alloy?",
    explanation: "Zinc = (2 / 5) × 60 = 24 kg.",
    marks: 2,
    options: [
      { label: "A", text: "20 kg", isCorrect: false },
      { label: "B", text: "24 kg", isCorrect: true },
      { label: "C", text: "30 kg", isCorrect: false },
      { label: "D", text: "36 kg", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Averages",
    topic: "Weighted Average",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "The average weight of 15 castings is 40 kg. If one casting of 55 kg is removed, what is the new average weight?",
    explanation: "Total = 600 kg. Remaining = 600 - 55 = 545 kg for 14 castings. 545 / 14 ≈ 38.93 kg.",
    marks: 2,
    options: [
      { label: "A", text: "38.50 kg", isCorrect: false },
      { label: "B", text: "38.93 kg", isCorrect: true },
      { label: "C", text: "39.10 kg", isCorrect: false },
      { label: "D", text: "39.50 kg", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Simple and Compound Interest",
    topic: "Compound Interest",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "What is the compound interest on Rs. 10,000 at 10% per annum for 2 years, compounded annually?",
    explanation: "Amount = 10000 × (1.1)^2 = 12,100. CI = 12,100 - 10,000 = Rs. 2,100.",
    marks: 2,
    options: [
      { label: "A", text: "Rs. 2,000", isCorrect: false },
      { label: "B", text: "Rs. 2,050", isCorrect: false },
      { label: "C", text: "Rs. 2,100", isCorrect: true },
      { label: "D", text: "Rs. 2,200", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Probability",
    topic: "Quality Sampling",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "A lot has 12 gears, of which 3 are defective. If one gear is drawn at random, what is the probability that it is non-defective?",
    explanation: "Non-defective = 9/12 = 3/4 = 0.75.",
    marks: 2,
    options: [
      { label: "A", text: "0.25", isCorrect: false },
      { label: "B", text: "0.50", isCorrect: false },
      { label: "C", text: "0.75", isCorrect: true },
      { label: "D", text: "0.80", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Permutations and Combinations",
    topic: "Committee Selection",
    difficulty: "DIFFICULT",
    questionType: "MCQ",
    questionText: "In how many ways can a team of 3 engineers be selected from 5 mechanical and 4 electrical engineers if at least 2 must be mechanical?",
    explanation: "C(5,2)×C(4,1) + C(5,3)×C(4,0) = 10×4 + 10×1 = 50.",
    marks: 2,
    options: [
      { label: "A", text: "40", isCorrect: false },
      { label: "B", text: "45", isCorrect: false },
      { label: "C", text: "50", isCorrect: true },
      { label: "D", text: "60", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Data Interpretation",
    topic: "Production Output",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "A plant produced 400, 450, 500, and 650 units in Q1, Q2, Q3, and Q4 respectively. What is the percentage increase from Q1 to Q4?",
    explanation: "Increase = (650 - 400)/400 × 100 = 250/400 × 100 = 62.5%.",
    marks: 2,
    options: [
      { label: "A", text: "50.0%", isCorrect: false },
      { label: "B", text: "55.5%", isCorrect: false },
      { label: "C", text: "62.5%", isCorrect: true },
      { label: "D", text: "65.0%", isCorrect: false },
    ],
  },
  {
    sectionType: "APTITUDE",
    subject: "Logical Mathematical Problems",
    topic: "Ages & Equations",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "If 3x + 7 = 22, what is the value of 5x - 4?",
    explanation: "3x = 15 => x = 5. 5(5) - 4 = 21.",
    marks: 2,
    options: [
      { label: "A", text: "19", isCorrect: false },
      { label: "B", text: "21", isCorrect: true },
      { label: "C", text: "23", isCorrect: false },
      { label: "D", text: "25", isCorrect: false },
    ],
  },

  // ================= SECTION 2: LOGICAL REASONING (12) =================
  {
    sectionType: "REASONING",
    subject: "Number Series",
    topic: "Pattern Recognition",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Find the next number in the series: 3, 7, 15, 31, 63, ?",
    explanation: "Each term is (previous × 2) + 1. 63 × 2 + 1 = 127.",
    marks: 1.5,
    options: [
      { label: "A", text: "125", isCorrect: false },
      { label: "B", text: "126", isCorrect: false },
      { label: "C", text: "127", isCorrect: true },
      { label: "D", text: "129", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Alphabet Series",
    topic: "Letter Progression",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Complete the series: B, E, H, K, N, ?",
    explanation: "Positions increase by +3: 2, 5, 8, 11, 14, 17 (Q).",
    marks: 1.5,
    options: [
      { label: "A", text: "P", isCorrect: false },
      { label: "B", text: "Q", isCorrect: true },
      { label: "C", text: "R", isCorrect: false },
      { label: "D", text: "S", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Coding and Decoding",
    topic: "Letter Shift",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "If GEAR is coded as HFBQ? Wait—if GEAR is coded as HFBS, how is PUMP coded?",
    explanation: "Each letter shifts +1: P->Q, U->V, M->N, P->Q => QVNQ.",
    marks: 1.5,
    options: [
      { label: "A", text: "QVNQ", isCorrect: true },
      { label: "B", text: "QVNP", isCorrect: false },
      { label: "C", text: "QVMQ", isCorrect: false },
      { label: "D", text: "PVNQ", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Blood Relations",
    topic: "Family Tree",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Pointing to a photograph, Rajesh said, 'He is the only son of my father's sister.' How is the person in the photograph related to Rajesh?",
    explanation: "Father's sister is aunt; her only son is Rajesh's cousin.",
    marks: 1.5,
    options: [
      { label: "A", text: "Brother", isCorrect: false },
      { label: "B", text: "Cousin", isCorrect: true },
      { label: "C", text: "Nephew", isCorrect: false },
      { label: "D", text: "Uncle", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Direction Sense",
    topic: "Spatial Navigation",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "An inspector walks 10 m North, turns Right and walks 10 m, then turns Right and walks 10 m. Which direction is he facing now?",
    explanation: "North -> Right (East) -> Right (South).",
    marks: 1.5,
    options: [
      { label: "A", text: "North", isCorrect: false },
      { label: "B", text: "East", isCorrect: false },
      { label: "C", text: "South", isCorrect: true },
      { label: "D", text: "West", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Seating Arrangements",
    topic: "Linear Arrangement",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Five engineers P, Q, R, S, T sit in a row facing North. R is to the immediate right of P. T is at the extreme right. Q is between R and T. Who sits in the middle?",
    explanation: "Order from left: S, P, R, Q, T (or P, R, Q, T with S at left). Middle (3rd) is R.",
    marks: 1.5,
    options: [
      { label: "A", text: "P", isCorrect: false },
      { label: "B", text: "Q", isCorrect: false },
      { label: "C", text: "R", isCorrect: true },
      { label: "D", text: "S", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Syllogisms",
    topic: "Deductive Logic",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Statements: All lathes are machines. Some machines are automated. Conclusions: I. Some lathes are automated. II. All automated items are machines.",
    explanation: "Neither conclusion follows necessarily from the statements.",
    marks: 1.5,
    options: [
      { label: "A", text: "Only I follows", isCorrect: false },
      { label: "B", text: "Only II follows", isCorrect: false },
      { label: "C", text: "Both I and II follow", isCorrect: false },
      { label: "D", text: "Neither I nor II follows", isCorrect: true },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Analogies",
    topic: "Engineering Analogies",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Thermometer : Temperature :: Tachometer : ?",
    explanation: "A tachometer measures rotational speed (RPM).",
    marks: 1.5,
    options: [
      { label: "A", text: "Pressure", isCorrect: false },
      { label: "B", text: "Rotational Speed", isCorrect: true },
      { label: "C", text: "Torque", isCorrect: false },
      { label: "D", text: "Humidity", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Statement and Conclusion",
    topic: "Critical Reasoning",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Statement: Preventive maintenance reduced CNC downtime by 40% in Plant A. Conclusion: Regular inspection helps improve machine availability.",
    explanation: "The conclusion directly follows from the reduction in downtime.",
    marks: 1.5,
    options: [
      { label: "A", text: "Conclusion definitely follows", isCorrect: true },
      { label: "B", text: "Conclusion does not follow", isCorrect: false },
      { label: "C", text: "Data insufficient", isCorrect: false },
      { label: "D", text: "Contradicts statement", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Data Sufficiency",
    topic: "Sufficiency Check",
    difficulty: "DIFFICULT",
    questionType: "MCQ",
    questionText: "Question: What is the shaft diameter D? Statement I: D is an even integer between 19 and 23. Statement II: D is divisible by 5.",
    explanation: "Statement I alone gives D = 20 or 22. Combining I & II gives D = 20 uniquely.",
    marks: 1.5,
    options: [
      { label: "A", text: "I alone is sufficient", isCorrect: false },
      { label: "B", text: "II alone is sufficient", isCorrect: false },
      { label: "C", text: "Both I and II together are needed", isCorrect: true },
      { label: "D", text: "Neither is sufficient", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Puzzles",
    topic: "Scheduling Puzzle",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Three tasks X, Y, Z must run sequentially. X cannot be last. Z must run immediately after Y. What is the correct order?",
    explanation: "Y followed immediately by Z, and X not last => X, Y, Z.",
    marks: 1.5,
    options: [
      { label: "A", text: "X, Y, Z", isCorrect: true },
      { label: "B", text: "Y, Z, X", isCorrect: false },
      { label: "C", text: "Z, Y, X", isCorrect: false },
      { label: "D", text: "Y, X, Z", isCorrect: false },
    ],
  },
  {
    sectionType: "REASONING",
    subject: "Logical Sequences",
    topic: "Process Ordering",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Arrange in logical manufacturing order: 1. Inspection, 2. Raw Material, 3. Machining, 4. CAD Design, 5. Dispatch.",
    explanation: "CAD Design (4) -> Raw Material (2) -> Machining (3) -> Inspection (1) -> Dispatch (5).",
    marks: 1.5,
    options: [
      { label: "A", text: "4, 2, 3, 1, 5", isCorrect: true },
      { label: "B", text: "2, 4, 3, 1, 5", isCorrect: false },
      { label: "C", text: "4, 3, 2, 1, 5", isCorrect: false },
      { label: "D", text: "2, 3, 4, 5, 1", isCorrect: false },
    ],
  },

  // ================= SECTION 3: MECHANICAL ENGINEERING (ALL 18 SUBJECTS) =================
  {
    sectionType: "MECHANICAL",
    subject: "Engineering Mechanics",
    topic: "Equilibrium & Forces",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "According to Lami's Theorem, three coplanar, concurrent, non-collinear forces in equilibrium are proportional to:",
    explanation: "Each force is proportional to the sine of the angle between the other two forces.",
    marks: 2,
    options: [
      { label: "A", text: "Cosine of the angle between the other two forces", isCorrect: false },
      { label: "B", text: "Sine of the angle between the other two forces", isCorrect: true },
      { label: "C", text: "Tangent of the angle between the other two forces", isCorrect: false },
      { label: "D", text: "Square of the distance between them", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Strength of Materials",
    topic: "Bending & Shear",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "For a simply supported beam of span L carrying a central point load W, the maximum bending moment is:",
    explanation: "Maximum bending moment occurs at the center and equals WL/4.",
    marks: 2,
    options: [
      { label: "A", text: "WL / 2", isCorrect: false },
      { label: "B", text: "WL / 4", isCorrect: true },
      { label: "C", text: "WL / 8", isCorrect: false },
      { label: "D", text: "WL^2 / 8", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Strength of Materials",
    topic: "Axial Stress Numerical",
    difficulty: "MODERATE",
    questionType: "NUMERICAL",
    questionText: "A steel rod of cross-sectional area 200 mm² carries an axial tensile load of 40 kN. Calculate the tensile stress in MPa (enter numerical value only).",
    numericalAnswer: 200,
    numericalTolerance: 1,
    explanation: "Stress = Load / Area = 40,000 N / 200 mm² = 200 N/mm² = 200 MPa.",
    marks: 2,
  },
  {
    sectionType: "MECHANICAL",
    subject: "Thermodynamics",
    topic: "Carnot Cycle",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "A Carnot engine operates between 600 K and 300 K. What is its thermal efficiency?",
    explanation: "η = 1 - (T_L / T_H) = 1 - (300/600) = 0.5 = 50%.",
    marks: 2,
    options: [
      { label: "A", text: "25%", isCorrect: false },
      { label: "B", text: "40%", isCorrect: false },
      { label: "C", text: "50%", isCorrect: true },
      { label: "D", text: "75%", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Fluid Mechanics",
    topic: "Flow Regimes",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "In pipe flow, the transition from laminar to turbulent flow typically begins when the Reynolds number exceeds:",
    explanation: "For internal circular pipe flow, laminar flow occurs for Re < 2000 (or 2100/2300).",
    marks: 2,
    options: [
      { label: "A", text: "500", isCorrect: false },
      { label: "B", text: "2,000 - 2,300", isCorrect: true },
      { label: "C", text: "10,000", isCorrect: false },
      { label: "D", text: "100,000", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Heat Transfer",
    topic: "Conduction",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Which dimensionless number represents the ratio of convective heat transfer to conductive heat transfer across a boundary?",
    explanation: "Nusselt number Nu = hL/k.",
    marks: 2,
    options: [
      { label: "A", text: "Prandtl Number", isCorrect: false },
      { label: "B", text: "Nusselt Number", isCorrect: true },
      { label: "C", text: "Biot Number", isCorrect: false },
      { label: "D", text: "Grashof Number", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Theory of Machines",
    topic: "Kinematics & Mechanisms",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "What is the degree of freedom of a planar four-bar linkage with 4 revolute joints according to Kutzbach's criterion?",
    explanation: "F = 3(n - 1) - 2j = 3(4 - 1) - 2(4) = 9 - 8 = 1.",
    marks: 2,
    options: [
      { label: "A", text: "0", isCorrect: false },
      { label: "B", text: "1", isCorrect: true },
      { label: "C", text: "2", isCorrect: false },
      { label: "D", text: "3", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Machine Design",
    topic: "Failure Theories",
    difficulty: "DIFFICULT",
    questionType: "MCQ",
    questionText: "Which theory of failure is most suitable and widely used for ductile materials under combined loading?",
    explanation: "Maximum Shear Stress Theory (Tresca) and Distortion Energy Theory (von Mises) are used for ductile materials.",
    marks: 2,
    options: [
      { label: "A", text: "Maximum Principal Stress Theory (Rankine)", isCorrect: false },
      { label: "B", text: "Distortion Energy Theory (von Mises)", isCorrect: true },
      { label: "C", text: "Maximum Principal Strain Theory", isCorrect: false },
      { label: "D", text: "Mohr's Brittle Failure Theory", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Manufacturing Technology",
    topic: "Metal Casting",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "The primary purpose of a riser in a sand casting mold is to:",
    explanation: "A riser acts as a reservoir of molten metal to compensate for liquid/solidification shrinkage.",
    marks: 2,
    options: [
      { label: "A", text: "Filter slag from molten metal", isCorrect: false },
      { label: "B", text: "Compensate for shrinkage during solidification", isCorrect: true },
      { label: "C", text: "Vent gases from the mold cavity", isCorrect: false },
      { label: "D", text: "Support the core", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Production Engineering",
    topic: "Tool Life",
    difficulty: "DIFFICULT",
    questionType: "MCQ",
    questionText: "In Taylor's tool life equation VT^n = C, which parameter has the greatest influence on tool life T?",
    explanation: "Cutting speed V has the largest impact because exponent n is typically small (0.1 to 0.5).",
    marks: 2,
    options: [
      { label: "A", text: "Depth of cut", isCorrect: false },
      { label: "B", text: "Feed rate", isCorrect: false },
      { label: "C", text: "Cutting speed", isCorrect: true },
      { label: "D", text: "Coolant pressure", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Industrial Engineering",
    topic: "Inventory Control",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "At the Economic Order Quantity (EOQ), what is the relationship between annual ordering cost and annual holding cost?",
    explanation: "At EOQ, annual ordering cost equals annual holding cost.",
    marks: 2,
    options: [
      { label: "A", text: "Ordering cost is double holding cost", isCorrect: false },
      { label: "B", text: "Ordering cost equals holding cost", isCorrect: true },
      { label: "C", text: "Holding cost is zero", isCorrect: false },
      { label: "D", text: "Ordering cost is half of holding cost", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Engineering Materials",
    topic: "Iron-Carbon Diagram",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Eutectoid steel contains approximately what percentage of carbon?",
    explanation: "Eutectoid steel (pearlite) occurs at ~0.8% (0.76–0.83%) carbon.",
    marks: 2,
    options: [
      { label: "A", text: "0.02%", isCorrect: false },
      { label: "B", text: "0.8%", isCorrect: true },
      { label: "C", text: "2.1%", isCorrect: false },
      { label: "D", text: "4.3%", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Refrigeration and Air Conditioning",
    topic: "COP & Cycles",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "If a refrigerator has a Coefficient of Performance (COP) of 4, what is the COP of a heat pump operating between the same temperature limits?",
    explanation: "COP_HP = COP_R + 1 = 4 + 1 = 5.",
    marks: 2,
    options: [
      { label: "A", text: "3", isCorrect: false },
      { label: "B", text: "4", isCorrect: false },
      { label: "C", text: "5", isCorrect: true },
      { label: "D", text: "6", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "IC Engines",
    topic: "Combustion & Knocking",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Octane number is a measure of a fuel's resistance to:",
    explanation: "Higher octane number indicates higher resistance to knocking/detonation in SI engines.",
    marks: 2,
    options: [
      { label: "A", text: "Vapor lock", isCorrect: false },
      { label: "B", text: "Knocking in SI engines", isCorrect: true },
      { label: "C", text: "Ignition delay in CI engines", isCorrect: false },
      { label: "D", text: "Cold starting failure", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Power Plant Engineering",
    topic: "Rankine Cycle",
    difficulty: "DIFFICULT",
    questionType: "MCQ",
    questionText: "In a steam power plant, regeneration (feedwater heating) primarily improves Rankine cycle efficiency by:",
    explanation: "Regeneration raises the average temperature at which heat is added in the boiler.",
    marks: 2,
    options: [
      { label: "A", text: "Lowering condenser pressure", isCorrect: false },
      { label: "B", text: "Increasing mean temperature of heat addition", isCorrect: true },
      { label: "C", text: "Decreasing turbine work", isCorrect: false },
      { label: "D", text: "Eliminating the boiler feed pump", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Automobile Engineering",
    topic: "Transmission & Drivetrain",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Which component in an automobile allows the outer drive wheel to rotate faster than the inner wheel while turning?",
    explanation: "The differential splits torque and permits different wheel speeds during turns.",
    marks: 2,
    options: [
      { label: "A", text: "Clutch", isCorrect: false },
      { label: "B", text: "Flywheel", isCorrect: false },
      { label: "C", text: "Differential", isCorrect: true },
      { label: "D", text: "Torque converter", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "CAD/CAM",
    topic: "CNC G-Codes",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "In CNC part programming, which G-code commands linear interpolation at a programmed feed rate?",
    explanation: "G00 is rapid positioning; G01 is linear interpolation; G02/G03 are circular interpolation.",
    marks: 2,
    options: [
      { label: "A", text: "G00", isCorrect: false },
      { label: "B", text: "G01", isCorrect: true },
      { label: "C", text: "G02", isCorrect: false },
      { label: "D", text: "G28", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Metrology and Measurements",
    topic: "Limits, Fits and Tolerances",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "A shaft has dimensions 50.00 mm (+0.02 / -0.01 mm). What is the total tolerance of the shaft?",
    explanation: "Tolerance = Upper limit - Lower limit = 50.02 - 49.99 = 0.03 mm.",
    marks: 2,
    options: [
      { label: "A", text: "0.01 mm", isCorrect: false },
      { label: "B", text: "0.02 mm", isCorrect: false },
      { label: "C", text: "0.03 mm", isCorrect: true },
      { label: "D", text: "0.05 mm", isCorrect: false },
    ],
  },
  {
    sectionType: "MECHANICAL",
    subject: "Robotics and Automation",
    topic: "Robot Kinematics",
    difficulty: "ADVANCED",
    questionType: "MCQ",
    questionText: "How many independent degrees of freedom are generally required for an industrial robot manipulator to position AND orient its end-effector arbitrarily in 3D space?",
    explanation: "3 DOF for 3D position (X, Y, Z) + 3 DOF for orientation (roll, pitch, yaw) = 6 DOF.",
    marks: 2,
    options: [
      { label: "A", text: "3 DOF", isCorrect: false },
      { label: "B", text: "4 DOF", isCorrect: false },
      { label: "C", text: "6 DOF", isCorrect: true },
      { label: "D", text: "8 DOF", isCorrect: false },
    ],
  },

  // ================= SECTION 4: ENGLISH LANGUAGE & COMMUNICATION =================
  {
    sectionType: "ENGLISH",
    subject: "Grammar",
    topic: "Subject-Verb Agreement",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Choose the grammatically correct sentence:",
    explanation: "'Neither...nor' agrees with the closer noun ('the supervisor' -> singular 'is').",
    marks: 1.5,
    options: [
      { label: "A", text: "Neither the operators nor the supervisor were informed.", isCorrect: false },
      { label: "B", text: "Neither the operators nor the supervisor was informed.", isCorrect: true },
      { label: "C", text: "Neither the operators or the supervisor was informed.", isCorrect: false },
      { label: "D", text: "Neither the operators nor the supervisor are informed.", isCorrect: false },
    ],
  },
  {
    sectionType: "ENGLISH",
    subject: "Vocabulary",
    topic: "Synonyms",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Select the closest synonym for 'MITIGATE' in an engineering risk report:",
    explanation: "Mitigate means to make less severe or reduce.",
    marks: 1.5,
    options: [
      { label: "A", text: "Amplify", isCorrect: false },
      { label: "B", text: "Alleviate", isCorrect: true },
      { label: "C", text: "Ignore", isCorrect: false },
      { label: "D", text: "Complicate", isCorrect: false },
    ],
  },
  {
    sectionType: "ENGLISH",
    subject: "Active and Passive Voice",
    topic: "Voice Transformation",
    difficulty: "EASY",
    questionType: "MCQ",
    questionText: "Convert to passive voice: 'The quality team calibrated the CMM yesterday.'",
    explanation: "Simple past active -> 'was calibrated by'.",
    marks: 1.5,
    options: [
      { label: "A", text: "The CMM is calibrated by the quality team yesterday.", isCorrect: false },
      { label: "B", text: "The CMM was calibrated by the quality team yesterday.", isCorrect: true },
      { label: "C", text: "The CMM has been calibrated by the quality team yesterday.", isCorrect: false },
      { label: "D", text: "The CMM had calibrated by the quality team yesterday.", isCorrect: false },
    ],
  },
  {
    sectionType: "ENGLISH",
    subject: "Tenses & Prepositions",
    topic: "Prepositional Usage",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Fill in the blank: 'The new turbine design complies ____ ISO 9001 safety standards.'",
    explanation: "'Comply' is always followed by the preposition 'with'.",
    marks: 1.5,
    options: [
      { label: "A", text: "to", isCorrect: false },
      { label: "B", text: "for", isCorrect: false },
      { label: "C", text: "with", isCorrect: true },
      { label: "D", text: "by", isCorrect: false },
    ],
  },
  {
    sectionType: "ENGLISH",
    subject: "Direct and Indirect Speech",
    topic: "Reported Speech",
    difficulty: "MODERATE",
    questionType: "MCQ",
    questionText: "Convert to indirect speech: The manager said, 'We will inspect the assembly line tomorrow.'",
    explanation: "'will' -> 'would', 'tomorrow' -> 'the next day'.",
    marks: 1.5,
    options: [
      { label: "A", text: "The manager said that they would inspect the assembly line the next day.", isCorrect: true },
      { label: "B", text: "The manager said that they will inspect the assembly line tomorrow.", isCorrect: false },
      { label: "C", text: "The manager told that we would inspect the assembly line the next day.", isCorrect: false },
      { label: "D", text: "The manager asked if they would inspect the assembly line tomorrow.", isCorrect: false },
    ],
  },
  {
    sectionType: "ENGLISH",
    subject: "Professional Communication",
    topic: "Written Communication Task",
    difficulty: "MODERATE",
    questionType: "DESCRIPTIVE",
    questionText: "Written Communication Task: Write a concise professional email (60–120 words) to your Production Manager reporting a recurring dimensional tolerance issue on CNC Machine #4 and proposing a corrective action.",
    explanation: "Evaluated on professional tone, grammar, vocabulary, clarity, and structured action plan.",
    marks: 5,
  },
];

async function main() {
  console.log("Seeding Mechanical Engineering Assessment & Interview Portal...");

  const adminPass = await bcrypt.hash("Admin@123", 10);
  const studentPass = await bcrypt.hash("Student@123", 10);

  // 1. Admin User
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@mechassess.edu" },
    update: {},
    create: {
      email: "admin@mechassess.edu",
      passwordHash: adminPass,
      role: "ADMIN",
      isActive: true,
      isTestRecord: true,
      admin: {
        create: {
          fullName: "Dr. Vikram Deshmukh",
          department: "Mechanical Recruitment & Assessment",
          designation: "Chief Assessment Officer",
        },
      },
    },
    include: { admin: true },
  });

  // 2. Job Positions
  const createdPositions: Record<string, string> = {};
  for (const pos of JOB_POSITIONS) {
    const record = await prisma.jobPosition.upsert({
      where: { title: pos.title },
      update: {
        description: pos.description,
        keySkillsJson: JSON.stringify(pos.keySkills),
        sampleQuestionsJson: JSON.stringify(pos.sampleQuestions),
      },
      create: {
        title: pos.title,
        department: pos.department,
        description: pos.description,
        keySkillsJson: JSON.stringify(pos.keySkills),
        sampleQuestionsJson: JSON.stringify(pos.sampleQuestions),
      },
    });
    createdPositions[pos.title] = record.id;
  }

  // 3. Seed Questions (only if empty to avoid duplicates)
  const existingQCount = await prisma.question.count();
  if (existingQCount === 0) {
    for (const q of SEED_QUESTIONS) {
      await prisma.question.create({
        data: {
          sectionType: q.sectionType,
          subject: q.subject,
          topic: q.topic,
          difficulty: q.difficulty,
          questionType: q.questionType,
          questionText: q.questionText,
          numericalAnswer: q.numericalAnswer ?? null,
          numericalTolerance: q.numericalTolerance ?? 0.05,
          explanation: q.explanation,
          marks: q.marks,
          isSeedData: true,
          options: q.options
            ? {
                create: q.options.map((o) => ({
                  optionLabel: o.label,
                  optionText: o.text,
                  isCorrect: o.isCorrect,
                })),
              }
            : undefined,
        },
      });
    }
  }

  // 4. Default Published Examination
  let exam = await prisma.examination.findFirst({
    where: { title: "Campus Recruitment Assessment – Mechanical Engineering 2026" },
  });

  if (!exam) {
    exam = await prisma.examination.create({
      data: {
        title: "Campus Recruitment Assessment – Mechanical Engineering 2026",
        description:
          "Comprehensive 5-section campus recruitment evaluation covering General Aptitude, Logical Reasoning, Core Mechanical Engineering (18 subjects), English Communication, and AI-Powered Video Interview.",
        durationMinutes: 90,
        totalMarks: 100,
        passingPercentage: 50,
        negativeMarking: 0,
        randomizeQuestions: true,
        difficultyFilter: "ALL",
        isEnabled: true,
        isPublished: true,
        jobPositionId: createdPositions["Graduate Mechanical Engineer"],
        createdById: adminUser.admin?.id,
        sections: {
          create: [
            {
              name: "Section 1: General Aptitude",
              sectionType: "APTITUDE",
              orderIndex: 1,
              maxMarks: 20,
              questionCount: 10,
              durationMinutes: 20,
              instructions: "Answer multiple-choice quantitative aptitude questions. Automatic evaluation.",
            },
            {
              name: "Section 2: Logical Reasoning",
              sectionType: "REASONING",
              orderIndex: 2,
              maxMarks: 15,
              questionCount: 10,
              durationMinutes: 15,
              instructions: "Analyze patterns, series, syllogisms, and logical sequences.",
            },
            {
              name: "Section 3: Mechanical Engineering Core",
              sectionType: "MECHANICAL",
              orderIndex: 3,
              maxMarks: 30,
              questionCount: 15,
              durationMinutes: 30,
              instructions: "Covers core Mechanical Engineering subjects including conceptual and numerical problems.",
            },
            {
              name: "Section 4: English Language & Communication",
              sectionType: "ENGLISH",
              orderIndex: 4,
              maxMarks: 15,
              questionCount: 6,
              durationMinutes: 15,
              instructions: "Includes grammar, vocabulary, and a short written communication task.",
            },
            {
              name: "Section 5: AI-Powered Video Interview",
              sectionType: "AI_INTERVIEW",
              orderIndex: 5,
              maxMarks: 20,
              questionCount: 8,
              durationMinutes: 15,
              instructions: "Personalized AI interview combining predefined, resume-based, and position-specific questions.",
            },
          ],
        },
      },
    });

    await prisma.interviewConfig.create({
      data: {
        examinationId: exam.id,
        jobPositionId: createdPositions["Graduate Mechanical Engineer"],
        durationMinutes: 15,
        difficulty: "MODERATE",
        enableResumeQuestions: true,
        requireConsent: true,
        predefinedQuestionsJson: JSON.stringify([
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
        ]),
        evaluationCriteriaJson: JSON.stringify({
          englishCommunication: 25,
          technicalKnowledge: 25,
          confidenceAndQuality: 15,
          problemSolving: 15,
          professionalism: 10,
          visualPresentation: 10,
        }),
      },
    });
  }

  // 5. Seed Students (clearly flagged isTestRecord: true)
  const sampleStudents = [
    {
      email: "student@mechassess.edu",
      rollNumber: "ME2026001",
      fullName: "Aarav Sharma",
      batch: "2026",
      cgpa: 8.6,
      college: "National Institute of Technology",
      skills: ["Thermodynamics", "Machine Design", "FEA", "GD&T"],
      software: ["SolidWorks", "AutoCAD", "ANSYS"],
      projects: ["Design and Structural FEA of Formula Student Chassis"],
      internships: ["Summer Intern at Tata Motors - Powertrain Assembly"],
      completed: false,
    },
    {
      email: "priya@mechassess.edu",
      rollNumber: "ME2026002",
      fullName: "Priya Nair",
      batch: "2026",
      cgpa: 9.1,
      college: "College of Engineering Pune",
      skills: ["Fluid Mechanics", "Heat Transfer", "CFD", "Lean Manufacturing"],
      software: ["ANSYS", "CATIA", "MATLAB"],
      projects: ["CFD Optimization of Shell-and-Tube Heat Exchanger"],
      internships: ["Design Intern at Larsen & Toubro Heavy Engineering"],
      completed: true,
      scores: { apt: 18, reas: 13.5, mech: 27, eng: 13, intRaw: 86 },
    },
    {
      email: "rohan@mechassess.edu",
      rollNumber: "ME2025014",
      fullName: "Rohan Verma",
      batch: "2025",
      cgpa: 7.4,
      college: "VIT Vellore",
      skills: ["Manufacturing Technology", "CNC", "Metrology"],
      software: ["AutoCAD", "Mastercam"],
      projects: ["Automated 3-Axis CNC Milling Fixture"],
      internships: ["Production Trainee at Bharat Forge"],
      completed: true,
      scores: { apt: 12, reas: 9.5, mech: 17, eng: 10, intRaw: 62 },
    },
    {
      email: "sneha@mechassess.edu",
      rollNumber: "ME2026003",
      fullName: "Sneha Kulkarni",
      batch: "2026",
      cgpa: 8.9,
      college: "VJTI Mumbai",
      skills: ["Robotics and Automation", "Theory of Machines", "CAD/CAM"],
      software: ["SolidWorks", "Python", "ANSYS"],
      projects: ["6-DOF Pick-and-Place Robotic Arm Kinematics"],
      internships: ["Robotics Intern at Bosch India"],
      completed: true,
      scores: { apt: 16.5, reas: 12.5, mech: 25, eng: 13.5, intRaw: 82 },
    },
  ];

  for (const s of sampleStudents) {
    const existingUser = await prisma.user.findUnique({ where: { email: s.email } });
    if (existingUser) continue;

    const u = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: studentPass,
        role: "STUDENT",
        isActive: true,
        isTestRecord: true,
        student: {
          create: {
            rollNumber: s.rollNumber,
            fullName: s.fullName,
            branch: "Mechanical Engineering",
            batch: s.batch,
            semester: "8th",
            cgpa: s.cgpa,
            college: s.college,
            profile: {
              create: {
                skills: JSON.stringify(s.skills),
                softwareKnowledge: JSON.stringify(s.software),
                academicProjects: JSON.stringify(s.projects),
                internships: JSON.stringify(s.internships),
                careerGoals: "Core Mechanical Design & Manufacturing Engineering",
              },
            },
          },
        },
      },
      include: { student: true },
    });

    if (s.completed && s.scores && u.student) {
      const intNorm = Math.round((s.scores.intRaw / 100) * 20 * 10) / 10;
      const total = Math.round((s.scores.apt + s.scores.reas + s.scores.mech + s.scores.eng + intNorm) * 10) / 10;
      const grade = total >= 85 ? "A+" : total >= 75 ? "A" : total >= 65 ? "B+" : total >= 50 ? "B" : "C";

      const attempt = await prisma.examAttempt.create({
        data: {
          studentId: u.student.id,
          examinationId: exam.id,
          status: "COMPLETED",
          expiresAt: new Date(Date.now() + 3600 * 1000),
          submittedAt: new Date(),
          completedAt: new Date(),
        },
      });

      const result = await prisma.examResult.create({
        data: {
          attemptId: attempt.id,
          studentId: u.student.id,
          examinationId: exam.id,
          aptitudeScore: s.scores.apt,
          reasoningScore: s.scores.reas,
          mechanicalScore: s.scores.mech,
          englishScore: s.scores.eng,
          interviewScore: intNorm,
          totalScore: total,
          percentage: total,
          grade,
          strengthsJson: JSON.stringify(s.skills.slice(0, 3)),
          improvementsJson: JSON.stringify(
            total < 70
              ? ["Strengthen core Thermodynamics & Machine Design fundamentals", "Practice structured technical communication"]
              : ["Explore advanced FEA/CFD optimization techniques"]
          ),
          technicalAssessment:
            total >= 75
              ? "Strong grasp of core mechanical concepts and engineering problem-solving."
              : "Foundational understanding present; needs deeper numerical practice.",
          communicationAssessment:
            intNorm >= 15
              ? "Clear, structured professional communication."
              : "Adequate clarity; can improve technical articulation.",
          recommendedPositionsJson: JSON.stringify(
            total >= 75 ? ["Design Engineer", "Graduate Mechanical Engineer"] : ["Production Engineer", "Maintenance Engineer"]
          ),
          isTestRecord: true,
        },
      });

      await prisma.shortlistRecord.create({
        data: {
          studentId: u.student.id,
          examinationId: exam.id,
          jobPositionId: createdPositions["Graduate Mechanical Engineer"],
          resultId: result.id,
          status: total >= 75 ? "SHORTLISTED" : "TRAINING_REQUIRED",
          notes: total >= 75 ? "Seeded high-performing test candidate." : "Seeded test candidate requiring additional training.",
        },
      });
    }
  }

  console.log("Database seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
