"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Cog,
  Shield,
  GraduationCap,
  Loader2,
  ArrowLeft,
  ArrowRight,
  User,
  Mail,
  Building2,
  MapPin,
  Hash,
  Lock,
  Eye,
  EyeOff,
  Check,
  Sparkles,
} from "lucide-react";

const INDIAN_STATES = [
  "Andhra Pradesh", "Telangana", "Tamil Nadu", "Karnataka", "Maharashtra",
  "Delhi", "Gujarat", "Rajasthan", "Uttar Pradesh", "West Bengal",
  "Kerala", "Madhya Pradesh", "Punjab", "Haryana", "Odisha", "Bihar", "Other",
];

const BRANCHES = [
  "Computer Science & Engineering (CSE)",
  "CSE - Artificial Intelligence & Machine Learning",
  "CSE - Data Science",
  "CSE - Cybersecurity",
  "Information Technology (IT)",
  "Artificial Intelligence & Data Science (AI & DS)",
  "Electronics & Communication Engineering (ECE)",
  "Electrical & Electronics Engineering (EEE)",
  "Electrical Engineering (EE)",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Aerospace Engineering",
  "Automobile Engineering",
  "Mechatronics Engineering",
  "Robotics & Automation Engineering",
  "Production & Industrial Engineering",
  "Biotechnology & Biomedical Engineering",
  "Metallurgical & Materials Engineering",
  "Instrumentation & Control Engineering",
  "Petroleum Engineering",
  "Mining Engineering",
  "Agricultural Engineering",
  "Marine Engineering",
  "Textile Engineering",
  "Environmental Engineering",
];

const SPECIALIZATIONS = [
  "General / Core Engineering",
  "Artificial Intelligence & Machine Learning",
  "Data Science & Big Data Analytics",
  "Cloud Computing & DevOps",
  "Cybersecurity & Blockchain",
  "Full-Stack Software Engineering",
  "Internet of Things (IoT) & Embedded Systems",
  "VLSI Design & Microelectronics",
  "Signal Processing & Telecommunications",
  "Power Systems & Renewable Energy",
  "Control Systems & Industrial Automation",
  "Design & CAD/CAM",
  "Thermal & Fluid Engineering",
  "Manufacturing & CNC Technology",
  "Robotics & Mechatronics",
  "Quality Control & Industrial Engineering",
  "Automotive & EV Powertrain",
  "Structural & Construction Engineering",
  "Geotechnical & Transportation Engineering",
  "Process & Petrochemical Engineering",
  "Bioinformatics & Genetic Engineering",
  "Materials Science & Nanotechnology",
];

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<"STUDENT" | "ADMIN">("STUDENT");
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Step 1: Personal & College Info
  const [fullName, setFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [college, setCollege] = useState("");
  const [branch, setBranch] = useState("Mechanical Engineering");
  const [specialization, setSpecialization] = useState("General / Core Engineering");
  const [country] = useState("India");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [gender, setGender] = useState("");
  const [rollNumber, setRollNumber] = useState("");

  // Step 2: Academic Qualifications
  const [tenthBoard, setTenthBoard] = useState("");
  const [tenthPercentage, setTenthPercentage] = useState("");
  const [twelfthCollege, setTwelfthCollege] = useState("");
  const [twelfthPercentage, setTwelfthPercentage] = useState("");
  const [degree, setDegree] = useState("B.Tech");
  const [batch, setBatch] = useState("2026");
  const [cgpa, setCgpa] = useState("");
  const [backlogs, setBacklogs] = useState("0");

  // Step 3: Security & Terms
  const [regPassword, setRegPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("role") === "ADMIN") setRole("ADMIN");
    if (params.get("mode") === "REGISTER") {
      setRole("STUDENT");
      setMode("REGISTER");
    }
  }, []);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      router.push(data.user.role === "ADMIN" ? "/admin/dashboard" : "/student/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication error");
    } finally {
      setLoading(false);
    }
  }

  function validateStep1() {
    if (!fullName.trim() || !regEmail.trim() || !phone.trim() || !college.trim() || !state || !city.trim() || !gender) {
      setError("Please fill in all required (*) personal and college fields.");
      return false;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setError("Phone number must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.");
      return false;
    }
    setError("");
    return true;
  }

  function validateStep2() {
    if (!tenthBoard.trim() || !tenthPercentage || !twelfthCollege.trim() || !twelfthPercentage || !cgpa) {
      setError("Please fill in all required (*) academic qualifications and scores.");
      return false;
    }
    setError("");
    return true;
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (regPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (regPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreedTerms) {
      setError("Please confirm that your credentials are true and agree to the Terms & Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: regEmail,
          phone: `+91 ${phone.trim()}`,
          college,
          branch,
          specialization,
          country,
          state,
          city,
          gender,
          rollNumber,
          tenthBoard,
          tenthPercentage,
          twelfthCollege,
          twelfthPercentage,
          degree,
          batch,
          cgpa,
          backlogs,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      router.push("/student/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration error");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoRole: "ADMIN" | "STUDENT") {
    setRole(demoRole);
    setMode("LOGIN");
    setError("");
    if (demoRole === "ADMIN") {
      setEmail("admin@mechassess.edu");
      setPassword("Admin@123");
    } else {
      setEmail("student@mechassess.edu");
      setPassword("Student@123");
    }
  }

  // ==================== 3-STEP CANDIDATE REGISTRATION UI ====================
  if (role === "STUDENT" && mode === "REGISTER") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 px-4 py-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-4 flex items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
            <div className="flex items-center gap-2">
              <Cog className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-extrabold text-slate-900">JobReciepe</span>
            </div>
          </div>

          <div className="text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Candidate <span className="text-blue-600">Registration</span>
            </h1>
            <p className="mt-1.5 text-xs text-slate-500">
              3-Step Enrollment: Personal Details, Academic Qualifications &amp; Account Security for AI-Powered Readiness Assessments.
            </p>
          </div>

          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:p-8">
            {/* 3-Step Stepper */}
            <div className="mx-auto mb-8 flex max-w-md items-center justify-between">
              {[
                { num: 1, label: "1. Personal Info" },
                { num: 2, label: "2. Academics" },
                { num: 3, label: "3. Security & Finish" },
              ].map((s, idx) => {
                const done = regStep > s.num;
                const active = regStep === s.num;
                return (
                  <div key={s.num} className="flex flex-1 items-center">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${done
                          ? "bg-emerald-600 text-white"
                          : active
                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                            : "bg-slate-100 text-slate-500"
                          }`}
                      >
                        {done ? <Check className="h-4 w-4" /> : s.num}
                      </div>
                      <span className={`mt-1.5 whitespace-nowrap text-[11px] font-semibold ${active ? "text-blue-600" : "text-slate-500"}`}>
                        {s.label}
                      </span>
                    </div>
                    {idx < 2 && (
                      <div className={`mx-2 h-0.5 flex-1 ${regStep > s.num ? "bg-emerald-500" : "bg-slate-200"}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {/* STEP 1 */}
            {regStep === 1 && (
              <div className="space-y-4">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <User className="h-4 w-4 text-blue-600" /> Step 1: Personal &amp; College Information
                  </h2>
                  <p className="text-xs text-slate-500">Please provide your verified profile and institution details.</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">1. Full Name *</label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter Full Name" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs focus:border-blue-600 focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">2. Email Address *</label>
                    <div className="relative mt-1">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="Enter Email Address" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs focus:border-blue-600 focus:outline-none" />
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">Format: username@domain.com</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">3. Phone No *</label>
                    <div className="mt-1 flex rounded-xl border border-slate-200 overflow-hidden">
                      <span className="bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 border-r border-slate-200">+91</span>
                      <input maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="9876543210" className="w-full px-3 py-2.5 text-xs focus:outline-none" />
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-400">10-digit Indian mobile number starting with 6,7,8,9</p>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">4. College *</label>
                    <div className="relative mt-1">
                      <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input value={college} onChange={(e) => setCollege(e.target.value)} placeholder="Enter college name or code" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs focus:border-blue-600 focus:outline-none" />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">5. Branch / Stream *</label>
                    <select value={branch} onChange={(e) => setBranch(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs focus:border-blue-600 focus:outline-none">
                      {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">6. Specialization *</label>
                    <select value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs focus:border-blue-600 focus:outline-none">
                      {SPECIALIZATIONS.map((sp) => <option key={sp} value={sp}>{sp}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">7. Country *</label>
                    <input disabled value={country} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600" />
                    <p className="mt-0.5 text-[10px] text-slate-400">Fixed to India for this platform</p>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">8. State *</label>
                    <select value={state} onChange={(e) => setState(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs focus:border-blue-600 focus:outline-none">
                      <option value="">Select State</option>
                      {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">9. City *</label>
                    <div className="relative mt-1">
                      <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Enter City" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs focus:border-blue-600 focus:outline-none" />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">10. Gender *</label>
                    <select value={gender} onChange={(e) => setGender(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs focus:border-blue-600 focus:outline-none">
                      <option value="">Select Gender</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-Binary / Prefer Not to Say">Non-Binary / Prefer Not to Say</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">11. College Roll Number <span className="text-slate-400 font-normal">(Optional)</span></label>
                    <div className="relative mt-1">
                      <Hash className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="e.g. 21ME1045" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs focus:border-blue-600 focus:outline-none" />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => validateStep1() && setRegStep(2)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-500"
                >
                  Continue to Step 2: Academic Details <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* STEP 2 */}
            {regStep === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <GraduationCap className="h-4 w-4 text-blue-600" /> Step 2: Academic Qualifications &amp; Scores
                  </h2>
                  <p className="text-xs text-slate-500">Please provide your school, pre-university, and degree grades.</p>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-800">Class 10th / Secondary School Record</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-slate-600">12. Class 10th School / Board Name *</label>
                      <input value={tenthBoard} onChange={(e) => setTenthBoard(e.target.value)} placeholder="e.g. Delhi Public School / CBSE" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">13. 10th Marks / % *</label>
                      <input type="number" step="0.1" max="100" value={tenthPercentage} onChange={(e) => setTenthPercentage(e.target.value)} placeholder="e.g. 88.5" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-800">Class 12th / Pre-University / Diploma Record</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-slate-600">14. 12th / Diploma College Name *</label>
                      <input value={twelfthCollege} onChange={(e) => setTwelfthCollege(e.target.value)} placeholder="e.g. Narayana Junior College / State Board" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">15. 12th Marks / % *</label>
                      <input type="number" step="0.1" max="100" value={twelfthPercentage} onChange={(e) => setTwelfthPercentage(e.target.value)} placeholder="e.g. 85.0" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-800">Graduation Degree, Year, CGPA / SGPA &amp; Backlogs</p>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">16. Degree / Course *</label>
                      <select value={degree} onChange={(e) => setDegree(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs">
                        <option value="B.Tech">B.Tech</option>
                        <option value="B.E.">B.E.</option>
                        <option value="M.Tech">M.Tech</option>
                        <option value="Diploma">Diploma</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">17. Passing Year *</label>
                      <select value={batch} onChange={(e) => setBatch(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs">
                        {["2025", "2026", "2027", "2028"].map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">18. Current CGPA / % *</label>
                      <input type="number" step="0.01" max="100" value={cgpa} onChange={(e) => setCgpa(e.target.value)} placeholder="e.g. 8.4" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600">19. Total Backlogs *</label>
                      <input type="number" min="0" value={backlogs} onChange={(e) => setBacklogs(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setRegStep(1)} className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-100">
                    ← Back to Step 1
                  </button>
                  <button type="button" onClick={() => validateStep2() && setRegStep(3)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-500">
                    Continue to Step 3: Password &amp; Security →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {regStep === 3 && (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Lock className="h-4 w-4 text-blue-600" /> Step 3: Account Password &amp; Final Review
                  </h2>
                  <p className="text-xs text-slate-500">Set a secure password for your student dashboard.</p>
                </div>

                {/* Registration Summary */}
                <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-blue-900">
                      <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Registration Summary
                    </span>
                    <button type="button" onClick={() => setRegStep(1)} className="font-semibold text-blue-600 hover:underline">
                      Edit Info
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Candidate</p>
                      <p className="truncate font-bold text-slate-900">{fullName}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Institution</p>
                      <p className="truncate font-bold text-slate-900">{college}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">10th / 12th %</p>
                      <p className="font-bold text-slate-900">{tenthPercentage}% / {twelfthPercentage}%</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">CGPA / Backlogs</p>
                      <p className="font-bold text-slate-900">{cgpa} ({backlogs} Backlogs)</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Password *</label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type={showPass ? "text" : "password"}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-9 text-xs focus:border-blue-600 focus:outline-none"
                      />
                      <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-slate-400">
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Confirm Password *</label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type={showConfirmPass ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-type password"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-9 text-xs focus:border-blue-600 focus:outline-none"
                      />
                      <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-3 top-2.5 text-slate-400">
                        {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} className="mt-0.5 rounded" />
                  <span>
                    I confirm that all entered academic and personal credentials are true. I agree to the{" "}
                    <span className="font-semibold text-blue-600">Terms of Service</span> and{" "}
                    <span className="font-semibold text-blue-600">Privacy Policy</span>.
                  </span>
                </label>

                <div className="flex gap-3">
                  <button type="button" onClick={() => setRegStep(2)} className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-100">
                    ← Back to Step 2
                  </button>
                  <button type="submit" disabled={loading} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 hover:bg-blue-500 disabled:opacity-60">
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Complete Registration &amp; Register for Exams →
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
              Already have an account?{" "}
              <button type="button" onClick={() => { setMode("LOGIN"); setError(""); }} className="font-bold text-blue-600 hover:underline">
                Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SIGN IN UI ====================
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-10">
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Home
        </Link>
        <div className="flex items-center gap-2">
          <Cog className="h-5 w-5 text-blue-700" />
          <span className="font-bold text-slate-900">JobReciepe</span>
        </div>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
        <h2 className="text-2xl font-bold text-slate-900">
          Sign In to JobReciepe
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Access your profile, resume upload, 5-section exam, and AI interview.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={role === "ADMIN" ? "admin@mechassess.edu" : "student@mechassess.edu"}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Password *
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In
          </button>
        </form>

        {role === "STUDENT" && (
          <div className="mt-4 text-center text-sm text-slate-600">
            New candidate?{" "}
            <button
              type="button"
              onClick={() => { setMode("REGISTER"); setRegStep(1); setError(""); }}
              className="font-semibold text-blue-700 hover:underline"
            >
              Register here (3-Step Enrollment)
            </button>
          </div>
        )}

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-xs font-medium text-slate-500">Demo Account:</p>
          <div className="mt-2">
            <button type="button" onClick={() => fillDemo("STUDENT")} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              Fill Demo Student Credentials
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
