import { useState, useEffect, useRef } from "react";
import medicalImg from "../assets/image.png";
import { motion, AnimatePresence } from "framer-motion";
import PatientForm from "./PatientForm";
import { generateReport } from "../utils/generateReport";
import TumorSizePanel from "./TumorSizePanel";
import {
  Activity, Upload, RotateCcw, FileText, ChevronDown, ChevronUp,
  CheckCircle2, Circle, AlertTriangle, ShieldCheck, Microscope,
  CalendarDays, ClipboardList, Bell, TrendingUp
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/predict";

// ── Static Data ──────────────────────────────────────────────────────────────

const EXAM_STEPS = [
  {
    id: 1, step: "01", title: "Visual Inspection", frequency: "Monthly",
    description: "Stand undressed from the waist up before a well-lit mirror. Examine both breasts for asymmetry, contour changes, or skin irregularities.",
    substeps: [
      "Arms relaxed at sides — observe shape, size, and skin texture",
      "Raise arms overhead — assess for dimpling or skin retraction",
      "Press hands firmly on hips — contract chest muscles and observe contour",
      "Lean slightly forward — confirm nipples point in the same direction",
    ],
    note: "Perform on the same calendar date each month to establish a reliable baseline.",
  },
  {
    id: 2, step: "02", title: "Nipple Assessment", frequency: "Monthly",
    description: "Systematically examine each nipple and surrounding areola for discharge, structural changes, or skin abnormalities.",
    substeps: [
      "Gently compress nipple between thumb and forefinger",
      "Note any discharge — document colour, consistency, and laterality",
      "Assess for recent nipple inversion or directional change",
      "Inspect areola for erythema, scaling, or surface irregularity",
    ],
    note: "Any non-lactational discharge, particularly haemoserous or bloody, warrants prompt clinical evaluation.",
  },
  {
    id: 3, step: "03", title: "Standing Palpation", frequency: "Monthly",
    description: "Systematic manual examination of breast tissue using graduated finger pressure in an upright position.",
    substeps: [
      "Use the pads of the three middle fingers — not fingertips",
      "Apply three pressure levels: superficial, intermediate, and deep (costal)",
      "Perform dime-sized circular motions in a vertical strip pattern",
      "Extend examination to the axilla and infraclavicular region",
    ],
    note: "Post-shower examination is recommended — skin relaxation improves tactile sensitivity.",
  },
  {
    id: 4, step: "04", title: "Supine Palpation", frequency: "Monthly",
    description: "Recumbent examination distributes breast tissue uniformly, improving sensitivity for posterior and deep lesions.",
    substeps: [
      "Position a small pillow beneath ipsilateral shoulder; arm raised behind head",
      "Examine with contralateral hand using systematic circular motions",
      "Progress from peripheral tissue inward toward the nipple-areolar complex",
      "Repeat bilaterally with appropriate repositioning",
    ],
    note: "This position significantly improves detection sensitivity for lesions adjacent to the chest wall.",
  },
  {
    id: 5, step: "05", title: "Skin and Lymphatic Assessment", frequency: "Monthly",
    description: "Evaluate the integument and lymphatic drainage regions for inflammatory or infiltrative changes.",
    substeps: [
      "Assess for erythema, localised warmth, or oedema",
      "Inspect for peau d'orange texture indicative of dermal lymphatic involvement",
      "Observe for prominent superficial venous patterns",
      "Palpate axillary and supraclavicular nodal regions bilaterally",
    ],
    note: "Inflammatory breast carcinoma may present without a discrete palpable mass — cutaneous signs are diagnostically critical.",
  },
  {
    id: 6, step: "06", title: "Documentation", frequency: "Monthly",
    description: "Systematic recording of examination findings to establish temporal reference and facilitate clinical communication.",
    substeps: [
      "Record examination date and bilateral findings",
      "Document any abnormality using clock-face localisation and size estimate",
      "Compare findings against prior recorded baseline",
      "Initiate clinical referral if any new or evolving findings are identified",
    ],
    note: "Documenting negative findings is equally important — it establishes your individual anatomical baseline.",
  },
];

const WEEKLY_HABITS = [
  { id: "w1", label: "Completed 150+ minutes of moderate aerobic activity", category: "Physical Activity" },
  { id: "w2", label: "Maintained a diet rich in cruciferous vegetables and antioxidants", category: "Nutrition" },
  { id: "w3", label: "Limited alcohol consumption to one unit or fewer per day", category: "Lifestyle" },
  { id: "w4", label: "Achieved 7–9 hours of consolidated sleep nightly", category: "Recovery" },
  { id: "w5", label: "Avoided active and passive tobacco exposure", category: "Lifestyle" },
  { id: "w6", label: "Engaged in structured stress management practice", category: "Mental Health" },
  { id: "w7", label: "Maintained adequate hydration throughout the day", category: "Nutrition" },
];

const HEALTH_TIPS = [
  {
    title: "Physical Activity",
    body: "150 minutes or more of moderate aerobic exercise per week is associated with a 20–25% reduction in breast cancer incidence through improved hormonal regulation.",
  },
  {
    title: "Dietary Patterns",
    body: "Diets rich in cruciferous vegetables, berries, omega-3 fatty acids, and green tea polyphenols demonstrate anti-inflammatory and oestrogen-modulating effects.",
  },
  {
    title: "Alcohol Limitation",
    body: "Even moderate regular alcohol intake incrementally increases breast cancer risk. Limiting to fewer than one unit per day is clinically advisable.",
  },
  {
    title: "Sleep Quality",
    body: "Disrupted circadian rhythm affects melatonin and oestrogen metabolism. Consistent 7–9 hour sleep cycles support immune surveillance and hormonal balance.",
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

const ConfidenceBar = ({ label, value, color, delay = 0 }) => {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(value), 200 + delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return (
    <div className="mb-4">
      <div className="flex justify-between items-baseline mb-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">{label}</span>
        <span className="text-lg font-bold tabular-nums" style={{ color }}>{value}%</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${width}%`, backgroundColor: color }} />
      </div>
    </div>
  );
};

const RadarChart = ({ confidence, prediction }) => {
  const mal = parseFloat(confidence);
  const categories = ["Confidence", "Certainty", "Pattern Match", "Edge Clarity", "Texture", "Contrast"];
  const seed = mal / 100;
  const values = categories.map((_, i) => {
    const base = prediction === "Malignant" ? seed : 1 - seed;
    return Math.min(0.95, Math.max(0.25, base + Math.sin(i * 1.9 + seed * 9) * 0.13));
  });
  const cx = 110, cy = 110, r = 78, n = categories.length;
  const toXY = (val, idx, radius = r) => {
    const angle = (idx / n) * Math.PI * 2 - Math.PI / 2;
    return { x: cx + radius * val * Math.cos(angle), y: cy + radius * val * Math.sin(angle) };
  };
  const pts = values.map((v, i) => toXY(v, i));
  const polygon = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const color = prediction === "Malignant" ? "#dc2626" : prediction === "Normal" ? "#3b82f6" : "#059669";
  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="220" height="220" viewBox="0 0 220 220">
        {[0.25, 0.5, 0.75, 1].map(s => (
          <polygon key={s}
            points={categories.map((_, i) => { const p = toXY(s, i); return `${p.x},${p.y}`; }).join(" ")}
            fill="none" stroke="#e2e8f0" strokeWidth="1" />
        ))}
        {categories.map((_, i) => {
          const p = toXY(1, i);
          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#e2e8f0" strokeWidth="1" />;
        })}
        <polygon points={polygon} fill={`${color}15`} stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
        {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill={color} />)}
        {categories.map((cat, i) => {
          const p = toXY(1.3, i);
          return <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle"
            fontSize="8" fill="#94a3b8">{cat}</text>;
        })}
      </svg>
      <div className="flex gap-4 flex-wrap justify-center text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-600 inline-block" />
          Malignant {probToDisplay(0)}%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
          Benign {probToDisplay(1)}%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
          Normal {probToDisplay(2)}%
        </span>
      </div>
    </div>
  );
};

// helper used inside RadarChart legend — defined at module level so it's accessible
// (will be replaced by a closure inside HomePage below)
let probToDisplay = () => "—";

const RiskIndicator = ({ level }) => {
  const config = {
    "High Risk":     { bg: "bg-red-50",     border: "border-red-200",     text: "text-red-700",     icon: <AlertTriangle size={13} /> },
    "Moderate Risk": { bg: "bg-amber-50",   border: "border-amber-200",   text: "text-amber-700",   icon: <TrendingUp size={13} /> },
    "Low Risk":      { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", icon: <ShieldCheck size={13} /> },
    "Normal":        { bg: "bg-blue-50",    border: "border-blue-200",    text: "text-blue-700",    icon: <ShieldCheck size={13} /> },
  }[level];
  if (!config) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border ${config.bg} ${config.border} ${config.text}`}>
      {config.icon} {level}
    </span>
  );
};

const ExamStepCard = ({ step, checked, onToggle }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-xl border transition-colors duration-150 overflow-hidden ${checked ? "border-slate-200 bg-slate-50/60" : "border-slate-200 bg-white"}`}>
      <div className="flex items-center gap-4 px-5 py-4 cursor-pointer select-none" onClick={() => setOpen(o => !o)}>
        <button onClick={e => { e.stopPropagation(); onToggle(step.id); }} className="flex-shrink-0 focus:outline-none">
          {checked ? <CheckCircle2 size={19} className="text-emerald-500" /> : <Circle size={19} className="text-slate-300" />}
        </button>
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
          <span className="text-xs font-bold text-slate-500 tabular-nums">{step.step}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold ${checked ? "line-through text-slate-400" : "text-slate-800"}`}>{step.title}</p>
          <p className="text-xs text-slate-400 mt-0.5">{step.frequency}</p>
        </div>
        <span className="text-slate-300 flex-shrink-0">{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="px-5 pb-5 border-t border-slate-100">
              <p className="text-sm text-slate-600 mt-4 mb-3 leading-relaxed">{step.description}</p>
              <ul className="space-y-2 mb-4">
                {step.substeps.map((s, i) => (
                  <li key={i} className="flex gap-3 text-xs text-slate-600 leading-relaxed">
                    <span className="flex-shrink-0 w-4 h-4 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ul>
              <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-xs text-blue-700 leading-relaxed">
                <span className="font-semibold">Clinical Note: </span>{step.note}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ProgressRing = ({ value, size = 48, stroke = 4, color = "#dc2626" }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.8s ease" }} />
    </svg>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const HomePage = () => {
  const [file, setFile]               = useState(null);
  const [preview, setPreview]         = useState(null);
  const [prediction, setPrediction]   = useState(null);
  const [confidence, setConfidence]   = useState(null);
  const [heatmap, setHeatmap]         = useState(null);
  const [tumorSize, setTumorSize]     = useState(null);
  const [probabilities, setProbabilities] = useState(null); // [benign%, malignant%, normal%]
  const [patient, setPatient]         = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");
  const [resetForm, setResetForm]     = useState(false);
  const [activeTab, setActiveTab]     = useState("scan");

  const [checkedSteps, setCheckedSteps] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bc_steps") || "[]"); } catch { return []; }
  });
  const [weeklyChecked, setWeeklyChecked] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bc_weekly") || "[]"); } catch { return []; }
  });
  const [streak, setStreak]     = useState(() => parseInt(localStorage.getItem("bc_streak") || "0"));
  const [lastExam, setLastExam] = useState(() => localStorage.getItem("bc_lastexam") || "");
  const [banner, setBanner]     = useState(false);
  const resultRef = useRef(null);

  useEffect(() => { localStorage.setItem("bc_steps",  JSON.stringify(checkedSteps)); }, [checkedSteps]);
  useEffect(() => { localStorage.setItem("bc_weekly", JSON.stringify(weeklyChecked)); }, [weeklyChecked]);
  useEffect(() => { localStorage.setItem("bc_streak", streak); }, [streak]);
  useEffect(() => { if (lastExam) localStorage.setItem("bc_lastexam", lastExam); }, [lastExam]);

  useEffect(() => {
    if (prediction && resultRef.current)
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  }, [prediction]);

  // ── Helpers ──

  // probabilities array: [benign=0, malignant=1, normal=2]
  const getProb = (idx) => probabilities ? parseFloat(probabilities[idx]).toFixed(2) : "0.00";

  // Wire up the module-level helper used in RadarChart legend
  probToDisplay = getProb;

  const getRiskLevel = () => {
    if (!prediction) return "";
    if (prediction === "Normal") return "Normal";
    const malPct = parseFloat(getProb(1));
    if (prediction === "Malignant" && malPct > 80) return "High Risk";
    if (prediction === "Malignant") return "Moderate Risk";
    return "Low Risk";
  };

  const getPredictionColor = () => {
    if (prediction === "Malignant") return { bg: "bg-red-50",     border: "border-red-200",     text: "text-red-800",     subtext: "text-slate-600" };
    if (prediction === "Benign")    return { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-800", subtext: "text-slate-600" };
    return                                 { bg: "bg-blue-50",    border: "border-blue-200",    text: "text-blue-800",    subtext: "text-slate-600" };
  };

  const getVerdictText = () => {
    if (prediction === "Malignant") return {
      title: "Malignant Tissue Detected",
      body:  "High probability of malignancy identified. Immediate referral to a radiologist or oncologist is strongly recommended for histopathological confirmation.",
    };
    if (prediction === "Benign") return {
      title: "No Malignancy Detected — Benign Finding",
      body:  "Findings are consistent with benign tissue. Clinical correlation is advised. Continue regular monthly self-examination and adhere to annual screening schedules.",
    };
    return {
      title: "Normal Tissue — No Abnormality Detected",
      body:  "No abnormal findings detected. Tissue appearance is consistent with normal breast parenchyma. Continue routine annual screening as per clinical guidelines.",
    };
  };

  const validateFile = f => {
    if (!["image/png", "image/jpeg", "image/jpg"].includes(f.type)) { setError("Only PNG or JPG images are accepted."); return false; }
    if (f.size > 5 * 1024 * 1024) { setError("File size must not exceed 5 MB."); return false; }
    return true;
  };

  const handleFileChange = f => {
    if (!f || !validateFile(f)) return;
    setError(""); setFile(f); setPreview(URL.createObjectURL(f));
    setPrediction(null); setConfidence(null); setHeatmap(null);
    setTumorSize(null); setProbabilities(null);
  };

  const handlePredict = async () => {
    if (!patient) { setError("Patient details must be saved before running analysis."); return; }
    if (!file)    { setError("An ultrasound image is required."); return; }
    setLoading(true); setError("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res  = await fetch(API_URL, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Server returned an error.");
        setLoading(false);
        return;
      }
      setPrediction(data.prediction);
      setConfidence((parseFloat(data.confidence) * 100).toFixed(2));
      if (data.heatmap)       setHeatmap(`data:image/png;base64,${data.heatmap}`);
      if (data.tumor_size)    setTumorSize(data.tumor_size);
      // probabilities: backend sends [benign, malignant, normal]
      if (data.probabilities) setProbabilities(data.probabilities.map(p => (p * 100).toFixed(2)));
    } catch {
      setError("Unable to reach inference server. Verify Flask backend is running on port 5000.");
    }
    setLoading(false);
  };

  const handleReset = () => {
    setFile(null); setPreview(null); setPrediction(null);
    setConfidence(null); setHeatmap(null); setTumorSize(null);
    setProbabilities(null); setPatient(null); setError("");
    setResetForm(true); setTimeout(() => setResetForm(false), 0);
  };

  const toggleStep = id => {
    setCheckedSteps(prev => {
      const next = prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id];
      if (next.length === EXAM_STEPS.length && !prev.includes(id)) {
        const d = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
        setLastExam(d); setStreak(s => s + 1);
        setBanner(true); setTimeout(() => setBanner(false), 5000);
      }
      return next;
    });
  };

  const toggleWeekly = id => setWeeklyChecked(p => p.includes(id) ? p.filter(i => i !== id) : [...p, id]);

  const examPct   = Math.round((checkedSteps.length / EXAM_STEPS.length) * 100);
  const weeklyPct = Math.round((weeklyChecked.length / WEEKLY_HABITS.length) * 100);

  const verdict = prediction ? getVerdictText() : null;
  const predColors = prediction ? getPredictionColor() : null;

  const TABS = [
    { id: "scan",   label: "AI Scan",       icon: <Microscope size={13} /> },
    { id: "exam",   label: "Self-Exam",     icon: <CalendarDays size={13} /> },
    { id: "habits", label: "Weekly Habits", icon: <ClipboardList size={13} /> },
  ];

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#f8f9fb]" style={{ fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif" }}>

      {/* Completion Banner */}
      <AnimatePresence>
        {banner && (
          <motion.div initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -60, opacity: 0 }}
            className="fixed top-4 left-1/2 z-50 -translate-x-1/2 bg-emerald-700 text-white px-6 py-3 rounded-lg shadow-2xl flex items-center gap-2 text-sm font-medium whitespace-nowrap">
            <CheckCircle2 size={15} />
            Monthly self-examination complete — Streak: {streak} month{streak !== 1 ? "s" : ""}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded bg-red-600 flex items-center justify-center">
              <Activity size={13} className="text-white" />
            </div>
            <span className="font-semibold text-slate-900 text-sm">BreastAI Screening System</span>
            <span className="hidden sm:inline text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5 font-medium tracking-wide">EfficientNetB3</span>
          </div>
          <div className="flex items-center gap-5 text-xs text-slate-500">
            <span className="hidden sm:flex items-center gap-1.5 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              90% Accuracy
            </span>
            {streak > 0 && (
              <span className="font-semibold text-slate-700">{streak}-month streak</span>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

        {/* Tabs */}
        <div className="bg-white border border-slate-200 rounded-xl p-1 flex gap-1 w-fit mb-8 shadow-sm">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                activeTab === tab.id
                  ? "bg-red-600 text-white shadow"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ══════════════ AI SCAN TAB ══════════════ */}
        {activeTab === "scan" && (
          <div className="grid lg:grid-cols-12 gap-6">

            {/* Left column */}
            <div className="lg:col-span-5 space-y-5">
              <div className="relative rounded-2xl overflow-hidden">
                <img src={medicalImg} alt="Medical imaging" className="w-full h-52 object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-white text-sm font-semibold">AI-Powered Ultrasound Analysis</p>
                  <p className="text-slate-300 text-xs mt-0.5">Deep learning model trained on clinical datasets</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Model Accuracy", value: "90%",  sub: "EfficientNetB3" },
                  { label: "Inference Time", value: "< 2s", sub: "Per scan" },
                ].map(s => (
                  <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
                    <p className="text-xl font-bold text-slate-900 tabular-nums">{s.value}</p>
                    <p className="text-xs font-semibold text-slate-700 mt-0.5">{s.label}</p>
                    <p className="text-xs text-slate-400">{s.sub}</p>
                  </div>
                ))}
              </div>

              {/* Monthly exam reminder */}
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Bell size={13} className="text-slate-400" />
                    <span className="text-sm font-semibold text-slate-700">Monthly Self-Exam</span>
                  </div>
                  <div className="relative flex items-center justify-center">
                    <ProgressRing value={examPct} size={48} stroke={4} color="#dc2626" />
                    <span className="absolute text-[10px] font-bold text-red-600">{examPct}%</span>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  {EXAM_STEPS.slice(0, 4).map(s => (
                    <div key={s.id} className="flex items-center gap-2">
                      {checkedSteps.includes(s.id)
                        ? <CheckCircle2 size={12} className="text-emerald-500 flex-shrink-0" />
                        : <Circle size={12} className="text-slate-300 flex-shrink-0" />}
                      <span className={`text-xs ${checkedSteps.includes(s.id) ? "line-through text-slate-400" : "text-slate-600"}`}>
                        {s.title}
                      </span>
                    </div>
                  ))}
                  <p className="text-xs text-slate-400 pl-5">+{EXAM_STEPS.length - 4} additional steps</p>
                </div>
                {lastExam && <p className="text-xs text-slate-400 mb-3">Last completed: <span className="text-emerald-600 font-medium">{lastExam}</span></p>}
                <button onClick={() => setActiveTab("exam")}
                  className="w-full py-2 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors">
                  Open Self-Exam Checklist
                </button>
              </div>
            </div>

            {/* Right column */}
            <div className="lg:col-span-7 space-y-5">
              <PatientForm onSubmit={setPatient} reset={resetForm} />

              <AnimatePresence>
                {patient && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-3">
                    <CheckCircle2 size={15} className="text-emerald-500 flex-shrink-0" />
                    <p className="text-sm text-emerald-800">
                      <span className="font-semibold">{patient.name}</span>
                      <span className="text-emerald-600"> · Age {patient.age} · {patient.caseId}</span>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Upload */}
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">Upload Ultrasound Image</p>
                <div
                  onClick={() => document.getElementById("fileInput").click()}
                  className={`border-2 border-dashed rounded-xl cursor-pointer transition-all duration-150 ${
                    preview ? "border-slate-200 p-2" : "border-slate-200 hover:border-red-300 hover:bg-red-50/20 p-10 text-center"
                  }`}
                >
                  {!preview ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center">
                        <Upload size={16} className="text-slate-400" />
                      </div>
                      <p className="text-sm text-slate-600 font-medium">Click to upload</p>
                      <p className="text-xs text-slate-400">PNG or JPG · Max 5 MB</p>
                    </div>
                  ) : (
                    <img src={preview} alt="Uploaded scan" className="max-h-52 mx-auto rounded-lg" />
                  )}
                </div>
                <input id="fileInput" type="file" className="hidden"
                  accept="image/png,image/jpeg,image/jpg"
                  onChange={e => handleFileChange(e.target.files[0])} />

                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex items-start gap-2 mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <AlertTriangle size={13} className="text-red-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-red-700">{error}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="flex gap-3 mt-4">
                  <button onClick={handlePredict} disabled={loading || !patient}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold disabled:opacity-40 transition-colors text-sm">
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Analysing...
                      </span>
                    ) : "Run Analysis"}
                  </button>
                  {file && (
                    <button onClick={handleReset}
                      className="flex items-center gap-1.5 px-4 py-2.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-sm transition-colors">
                      <RotateCcw size={13} /> Reset
                    </button>
                  )}
                </div>
              </div>

              {/* ── Results Panel ── */}
              <AnimatePresence>
                {prediction && (
                  <motion.div ref={resultRef}
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden">

                    {/* Result header */}
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Diagnostic Result</p>
                      <RiskIndicator level={getRiskLevel()} />
                    </div>

                    <div className="p-5 space-y-6">

                      {/* Verdict box */}
                      <div className={`rounded-lg px-4 py-4 border ${predColors.bg} ${predColors.border}`}>
                        <p className={`text-sm font-bold mb-1.5 ${predColors.text}`}>{verdict.title}</p>
                        <p className={`text-xs leading-relaxed ${predColors.subtext}`}>{verdict.body}</p>
                      </div>

                      {/* ── Confidence Bars — ALL 3 CLASSES ── */}
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Prediction Confidence</p>
                        <ConfidenceBar
                          label="Malignant Probability"
                          value={parseFloat(getProb(1))}
                          color="#dc2626"
                          delay={0}
                        />
                        <ConfidenceBar
                          label="Benign Probability"
                          value={parseFloat(getProb(0))}
                          color="#059669"
                          delay={150}
                        />
                        <ConfidenceBar
                          label="Normal Probability"
                          value={parseFloat(getProb(2))}
                          color="#3b82f6"
                          delay={300}
                        />
                      </div>

                      {/* Radar chart */}
                      {/* <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Feature Analysis Radar</p>
                        <div className="bg-slate-50 rounded-xl flex justify-center py-4 border border-slate-100">
                          <RadarChart
                            confidence={getProb(1)}
                            prediction={prediction}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-2 text-center">
                          Illustrative feature scores derived from model confidence distribution
                        </p>
                      </div> */}

                      {/* Grad-CAM Heatmap */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            Grad-CAM Attention Heatmap
                          </p>
                          <span className="text-[10px] text-slate-400 border border-slate-200 rounded px-2 py-0.5 bg-slate-50 font-medium">
                            Gradient-weighted Class Activation Map
                          </span>
                        </div>

                        {heatmap ? (
                          <>
                            <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                              <img src={heatmap} alt="Grad-CAM heatmap" className="w-full object-contain max-h-80" />
                              <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-start gap-3">
                                <div className="flex-shrink-0 mt-0.5">
                                  <div className="w-20 h-2 rounded-full" style={{
                                    background: "linear-gradient(90deg, #3b82f6, #22c55e, #facc15, #ef4444)"
                                  }} />
                                  <div className="flex justify-between text-[9px] text-slate-400 mt-0.5">
                                    <span>Low</span><span>High</span>
                                  </div>
                                </div>
                                <p className="text-xs text-slate-500 leading-relaxed">
                                  Regions highlighted in <span className="text-red-600 font-semibold">red and yellow</span> indicate areas of highest model attention — the image features most influential in the classification decision.
                                </p>
                              </div>
                            </div>

                            {/* Side-by-side comparison */}
                            {preview && (
                              <div className="mt-4">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                                  Original vs. Heatmap Overlay
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="rounded-xl overflow-hidden border border-slate-200">
                                    <img src={preview}  alt="Original scan"    className="w-full h-40 object-cover" />
                                    <p className="text-center text-[10px] text-slate-500 py-2 bg-slate-50 border-t border-slate-100 font-medium">Original Ultrasound</p>
                                  </div>
                                  <div className="rounded-xl overflow-hidden border border-slate-200">
                                    <img src={heatmap} alt="Grad-CAM overlay"  className="w-full h-40 object-cover" />
                                    <p className="text-center text-[10px] text-slate-500 py-2 bg-slate-50 border-t border-slate-100 font-medium">Grad-CAM Overlay</p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center py-10 gap-2">
                            <Microscope size={22} className="text-slate-300" />
                            <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
                              Heatmap not returned by the backend.<br />
                              Ensure <code className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[10px] font-mono">data.heatmap</code> is included in the API response.
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Tumor Size — only for Benign or Malignant */}
                      {prediction !== "Normal" && (
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">
                            Tumor Size Estimation
                          </p>
                          <TumorSizePanel
                            tumorSize={tumorSize}
                            preview={preview}
                            prediction={prediction}
                          />
                        </div>
                      )}

                      {/* PDF Export — passes all data including tumorSize & probabilities */}
                      <button
                        onClick={() => generateReport(
                          patient,
                          prediction,
                          parseFloat(confidence),
                          heatmap,
                          tumorSize,
                          probabilities
                        )}
                        className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                      >
                        <FileText size={14} /> Download Clinical PDF Report
                      </button>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* ══════════════ SELF-EXAM TAB ══════════════ */}
        {activeTab === "exam" && (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-start justify-between mb-1">
                <div>
                  <h2 className="font-bold text-slate-900">Monthly Breast Self-Examination</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Systematic self-examination should be performed on the same date each month.
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-700 tabular-nums ml-4 flex-shrink-0">
                  {checkedSteps.length}/{EXAM_STEPS.length}
                </span>
              </div>
              <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div className="h-full rounded-full"
                  style={{ background: examPct === 100 ? "#059669" : "#dc2626" }}
                  initial={{ width: 0 }} animate={{ width: `${examPct}%` }} transition={{ duration: 0.7 }} />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mt-1.5">
                <span>{examPct}% complete</span>
                {lastExam && <span>Last: {lastExam}</span>}
              </div>
              {examPct === 100 && (
                <div className="mt-3 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3 text-sm text-emerald-800 font-medium">
                  This month's examination is complete. Return next month to repeat.
                </div>
              )}
              {checkedSteps.length > 0 && (
                <button onClick={() => setCheckedSteps([])}
                  className="mt-3 text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1">
                  <RotateCcw size={10} /> Reset for new month
                </button>
              )}
            </div>

            <div className="space-y-2">
              {EXAM_STEPS.map(step => (
                <ExamStepCard key={step.id} step={step}
                  checked={checkedSteps.includes(step.id)} onToggle={toggleStep} />
              ))}
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-4 text-xs text-blue-700 leading-relaxed">
              <span className="font-semibold">Medical Disclaimer: </span>
              Breast self-examination is a supplementary awareness tool and does not replace clinical breast examination, mammography, or other diagnostic modalities. Any persistent abnormal finding should be evaluated by a qualified healthcare professional.
            </div>
          </div>
        )}

        {/* ══════════════ WEEKLY HABITS TAB ══════════════ */}
        {activeTab === "habits" && (
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-start justify-between mb-1">
                <div>
                  <h2 className="font-bold text-slate-900">Weekly Health Habit Tracker</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Evidence-based lifestyle factors associated with reduced breast cancer risk.</p>
                </div>
                <span className="text-sm font-bold text-slate-700 ml-4 flex-shrink-0 tabular-nums">
                  {weeklyChecked.length}/{WEEKLY_HABITS.length}
                </span>
              </div>
              <div className="mt-4 h-1.5 bg-slate-100 rounded-full overflow-hidden mb-5">
                <motion.div className="h-full rounded-full bg-red-600"
                  initial={{ width: 0 }} animate={{ width: `${weeklyPct}%` }} transition={{ duration: 0.7 }} />
              </div>
              <div className="space-y-2">
                {WEEKLY_HABITS.map(habit => (
                  <button key={habit.id} onClick={() => toggleWeekly(habit.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-all duration-150 ${
                      weeklyChecked.includes(habit.id)
                        ? "bg-slate-50 border-slate-200"
                        : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }`}>
                    {weeklyChecked.includes(habit.id)
                      ? <CheckCircle2 size={15} className="text-emerald-500 flex-shrink-0" />
                      : <Circle size={15} className="text-slate-300 flex-shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs leading-snug ${weeklyChecked.includes(habit.id) ? "line-through text-slate-400" : "text-slate-700"}`}>
                        {habit.label}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{habit.category}</p>
                    </div>
                  </button>
                ))}
              </div>
              {weeklyChecked.length > 0 && (
                <button onClick={() => setWeeklyChecked([])}
                  className="mt-4 text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1">
                  <RotateCcw size={10} /> Reset for new week
                </button>
              )}
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3">Clinical Evidence Summary</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {HEALTH_TIPS.map(tip => (
                  <div key={tip.title} className="bg-white rounded-xl border border-slate-200 p-4">
                    <p className="text-xs font-bold text-slate-800 mb-2">{tip.title}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{tip.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-4 text-xs text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-700">Note: </span>
              These lifestyle recommendations are drawn from peer-reviewed epidemiological evidence. They represent risk-modifying behaviours and are not a substitute for genetic counselling, clinical screening, or medical advice.
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default HomePage;