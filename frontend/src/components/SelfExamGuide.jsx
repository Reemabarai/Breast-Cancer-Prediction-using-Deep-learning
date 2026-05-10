import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { FaCheckCircle } from "react-icons/fa";

const steps = [
  {
    id: 1,
    title: "1. Visual Inspection",
    icon: "👁️",
    color: "#f43f5e",
    short: "Stand before a mirror — check shape & skin",
    detail: "Stand undressed from the waist up in front of a well-lit mirror. Observe both breasts for any change in size, shape, symmetry, dimpling, puckering, or skin changes. Repeat with arms raised overhead and hands pressed on hips.",
  },
  {
    id: 2,
    title: "2. Nipple Check",
    icon: "🔍",
    color: "#f97316",
    short: "Check for discharge, inversion or skin changes",
    detail: "Gently squeeze each nipple between thumb and forefinger. Look for any discharge (especially bloody), newly inverted nipples, or redness and flaking of the areola. Any unexpected discharge should be discussed with a doctor.",
  },
  {
    id: 3,
    title: "3. Standing Palpation",
    icon: "🖐️",
    color: "#8b5cf6",
    short: "Feel for lumps using circular finger motions",
    detail: "Use the pads of your three middle fingers to feel for any lump, thickening, or hardened knot. Apply three levels of pressure — light, medium, and firm — in small circular motions. Work in vertical strips across the entire breast and into the armpit.",
  },
  {
    id: 4,
    title: "4. Lying-Down Palpation",
    icon: "🛏️",
    color: "#0ea5e9",
    short: "Lie flat to spread tissue and feel deeper",
    detail: "Lie down with one arm behind your head and a pillow under the same shoulder. Use the opposite hand to feel the breast with circular motions, covering from the outer edges toward the nipple. Repeat on the other side. This position makes chest-wall lumps easier to detect.",
  },
  {
    id: 5,
    title: "5. Axillary Check",
    icon: "🧬",
    color: "#10b981",
    short: "Check armpit and collarbone for lymph nodes",
    detail: "Breast tissue and lymph nodes extend into the armpit. Raise your arm slightly and use the fingers of your opposite hand to gently feel the entire armpit area and below the collarbone. Note any new swelling or tender lumps that persist.",
  },
  {
    id: 6,
    title: "6. Log Your Findings",
    icon: "📋",
    color: "#64748b",
    short: "Record observations to track changes over time",
    detail: "Write down the date and any observations — including 'nothing found'. Note the location of any unusual findings using clock positions and size comparison (pea, grape). Compare with last month's notes and contact your doctor if anything new appears.",
  },
];

const FlipCard = ({ step, checked, onCheck }) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="relative" style={{ perspective: "1000px", height: "160px" }}>
      <motion.div
        style={{ transformStyle: "preserve-3d", position: "relative", width: "100%", height: "100%" }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 80 }}
      >
        {/* Front */}
        <div
          className="absolute inset-0 rounded-2xl border bg-white shadow-sm cursor-pointer flex flex-col items-center justify-center gap-2 p-4 text-center"
          style={{ backfaceVisibility: "hidden", borderColor: checked ? step.color + "60" : "#e2e8f0", background: checked ? step.color + "0a" : "white" }}
          onClick={() => setFlipped(true)}
        >
          <span className="text-3xl">{step.icon}</span>
          <p className="font-bold text-sm text-slate-800">{step.title}</p>
          <p className="text-xs text-slate-400">{step.short}</p>
          <span className="text-xs font-medium mt-1" style={{ color: step.color }}>Tap to expand →</span>
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 rounded-2xl border p-4 shadow-sm cursor-pointer flex flex-col justify-between"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            borderColor: step.color + "40",
            background: step.color + "08",
          }}
          onClick={() => setFlipped(false)}
        >
          <p className="text-xs text-slate-600 leading-relaxed overflow-auto">{step.detail}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs" style={{ color: step.color }}>← Flip back</span>
            <button
              onClick={e => { e.stopPropagation(); onCheck(step.id); }}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border transition-colors ${
                checked
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600"
              }`}
            >
              <FaCheckCircle size={10} />
              {checked ? "Done ✓" : "Mark done"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const SelfExamGuide = ({ checkedSteps = [], onToggle = () => {} }) => {
  const progress = Math.round((checkedSteps.length / steps.length) * 100);

  return (
    <div className="space-y-6 p-4">
      <div>
        <h3 className="text-xl font-bold text-slate-800 mb-1">Guided Self-Examination</h3>
        <p className="text-sm text-slate-500">Tap each card to read the full instructions, then mark it done.</p>
      </div>

      {/* Progress */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium text-slate-700">Monthly Progress</span>
          <span className="font-bold text-rose-600">{checkedSteps.length}/{steps.length}</span>
        </div>
        <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: progress === 100 ? "#10b981" : "#e11d48" }}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.7 }}
          />
        </div>
      </div>

      {/* Cards grid */}
      <div className="grid sm:grid-cols-2 gap-4">
        {steps.map(step => (
          <FlipCard
            key={step.id}
            step={step}
            checked={checkedSteps.includes(step.id)}
            onCheck={onToggle}
          />
        ))}
      </div>

      <p className="text-xs text-slate-400 text-center">
        ⚕️ Self-exam is not a replacement for annual clinical screening or mammography.
      </p>
    </div>
  );
};

export default SelfExamGuide;