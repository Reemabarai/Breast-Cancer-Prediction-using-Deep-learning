import { useEffect, useRef, useState } from "react";

/**
 * TumorSizePanel
 *
 * Props
 * -----
 * tumorSize   – object returned by the backend `tumor_size` field, or null
 * preview     – original image object URL (for overlay canvas)
 * prediction  – "Malignant" | "Benign" | "Normal"
 */
const TumorSizePanel = ({ tumorSize, preview, prediction }) => {
  const canvasRef  = useRef(null);
  const [activeView, setActiveView] = useState("overlay"); // "overlay" | "mask"

  // Draw bounding-box overlay on the original image
  useEffect(() => {
    if (!canvasRef.current || !preview || !tumorSize) return;
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");
    const img    = new Image();
    img.onload   = () => {
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);

      const { x, y, width, height } = tumorSize.bbox_norm;
      const bx = x      * canvas.width;
      const by = y      * canvas.height;
      const bw = width  * canvas.width;
      const bh = height * canvas.height;

      // Bounding box
      const color = prediction === "Malignant" ? "#ef4444" : "#10b981";
      ctx.strokeStyle = color;
      ctx.lineWidth   = Math.max(2, canvas.width * 0.005);
      ctx.setLineDash([6, 3]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.setLineDash([]);

      // Corner ticks
      const tick = Math.min(bw, bh) * 0.12;
      ctx.lineWidth = Math.max(2, canvas.width * 0.007);
      [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + (cx === bx ? tick : -tick), cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + (cy === by ? tick : -tick));
        ctx.strokeStyle = color;
        ctx.stroke();
      });

      // Dimension label
      const label = `${tumorSize.width_mm} × ${tumorSize.height_mm} mm`;
      const fontSize = Math.max(11, canvas.width * 0.028);
      ctx.font      = `600 ${fontSize}px 'DM Sans', sans-serif`;
      const tw      = ctx.measureText(label).width;
      const pad     = fontSize * 0.4;
      const lx      = bx + bw / 2 - tw / 2 - pad;
      const ly      = by - fontSize - pad * 1.5;

      ctx.fillStyle   = color + "dd";
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw + pad * 2, fontSize + pad * 2, 4);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, lx + pad, ly + fontSize + pad * 0.6);
    };
    img.src = preview;
  }, [preview, tumorSize, prediction]);

  if (!tumorSize) {
    return (
      <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center py-10 gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <p className="text-xs text-slate-400 text-center leading-relaxed max-w-xs">
          Tumor size estimation is unavailable.<br />
          This may occur for <span className="font-medium">Normal</span> predictions or if the segmentation threshold found no significant region.
        </p>
      </div>
    );
  }

  const isMalignant   = prediction === "Malignant";
  const accentColor   = isMalignant ? "#dc2626" : "#059669";
  const regularity    = tumorSize.shape_regularity;
  const regularityPct = regularity !== null ? Math.round(regularity * 100) : null;

  const regularityLabel = () => {
    if (regularity === null) return "—";
    if (regularity >= 0.80) return "Regular (Circular)";
    if (regularity >= 0.55) return "Moderately Irregular";
    return "Irregular (Elongated)";
  };

  const regularityColor = () => {
    if (regularity === null) return "#94a3b8";
    if (regularity >= 0.80) return "#059669";
    if (regularity >= 0.55) return "#d97706";
    return "#dc2626";
  };

  return (
    <div className="space-y-4">

      {/* ── Measurement Cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Width",    value: `${tumorSize.width_mm} mm`,    sub: "Bounding box" },
          { label: "Height",   value: `${tumorSize.height_mm} mm`,   sub: "Bounding box" },
          { label: "Diameter", value: `${tumorSize.diameter_mm} mm`, sub: "Equivalent circle" },
          { label: "Area",     value: `${tumorSize.area_mm2} mm²`,   sub: "Lesion region" },
        ].map(m => (
          <div key={m.label} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{m.label}</p>
            <p className="text-base font-bold tabular-nums" style={{ color: accentColor }}>{m.value}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Size Category + Shape ── */}
      <div className="grid grid-cols-2 gap-3">
        {/* Category */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Size Category</p>
          <p className="text-sm font-semibold text-slate-800">{tumorSize.size_category}</p>
          <p className="text-[10px] text-slate-400 mt-1">Pixel spacing: {tumorSize.pixel_spacing_mm} mm/px</p>
          {tumorSize.ellipse_axes_mm && (
            <div className="mt-2 pt-2 border-t border-slate-100">
              <p className="text-[10px] text-slate-400">
                Ellipse — Major: <span className="font-semibold text-slate-600">{tumorSize.ellipse_axes_mm.major_mm} mm</span>
                {" / "}Minor: <span className="font-semibold text-slate-600">{tumorSize.ellipse_axes_mm.minor_mm} mm</span>
              </p>
            </div>
          )}
        </div>

        {/* Shape Regularity */}
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Shape Regularity</p>
          {regularityPct !== null ? (
            <>
              <div className="flex items-end gap-2 mb-2">
                <p className="text-2xl font-bold tabular-nums" style={{ color: regularityColor() }}>
                  {regularityPct}%
                </p>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${regularityPct}%`, backgroundColor: regularityColor() }} />
              </div>
              <p className="text-[10px] font-semibold" style={{ color: regularityColor() }}>
                {regularityLabel()}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Irregular shapes are associated with higher malignancy probability
              </p>
            </>
          ) : (
            <p className="text-xs text-slate-400">Insufficient contour points</p>
          )}
        </div>
      </div>

      {/* ── Visual Panel ── */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex border-b border-slate-100">
          {[
            { id: "overlay", label: "Measurement Overlay" },
            { id: "mask",    label: "Segmentation Mask"   },
          ].map(v => (
            <button key={v.id} onClick={() => setActiveView(v.id)}
              className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
                activeView === v.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}>
              {v.label}
            </button>
          ))}
        </div>

        <div className="p-3 bg-slate-50">
          {activeView === "overlay" && preview && (
            <canvas
              ref={canvasRef}
              className="w-full rounded-lg"
              style={{ imageRendering: "crisp-edges" }}
            />
          )}

          {activeView === "mask" && tumorSize.segmentation_mask && (
            <div className="relative">
              <img
                src={`data:image/png;base64,${tumorSize.segmentation_mask}`}
                alt="Segmentation mask"
                className="w-full rounded-lg"
              />
              <div className="mt-2 flex items-center gap-2 justify-center">
                <span className="w-3 h-3 rounded-sm bg-white border border-slate-300 inline-block" />
                <span className="text-[10px] text-slate-500">White region = detected lesion boundary</span>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-100">
          <p className="text-[10px] text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-600">Estimation method: </span>
            Grad-CAM activation thresholding with morphological refinement. 
            Measurements are approximate and derived from model attention patterns — 
            not a direct segmentation model output. Clinical validation with dedicated 
            measurement tools is required before diagnostic use.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TumorSizePanel;