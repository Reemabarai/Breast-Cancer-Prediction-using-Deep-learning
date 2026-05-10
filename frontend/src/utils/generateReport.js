import jsPDF from "jspdf";

export const generateReport = (patient, prediction, confidence, heatmap, tumorSize, probabilities) => {
  const doc = new jsPDF("p", "mm", "a4");
  const pageW  = doc.internal.pageSize.getWidth();
  const pageH  = doc.internal.pageSize.getHeight();
  const margin = 14;
  const today  = new Date().toLocaleString();

  // ── helpers ──────────────────────────────────────────────────────────────
  const checkNewPage = (y, needed = 20) => {
    if (y + needed > pageH - 14) { doc.addPage(); return 20; }
    return y;
  };

  const sectionHeader = (text, y) => {
    y = checkNewPage(y, 14);
    doc.setFillColor(30, 30, 30);
    doc.rect(margin, y - 5, pageW - margin * 2, 9, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(text, margin + 2, y + 1);
    doc.setTextColor(0, 0, 0);
    return y + 11;
  };

  const labelValue = (label, value, x, y, labelColor = [100, 100, 100]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...labelColor);
    doc.text(label, x, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 30, 30);
    doc.text(String(value), x, y + 5);
    return y + 11;
  };

  // risk
  let riskLevel  = "Low Risk";
  let riskColor  = [5, 150, 105];
  if (prediction === "Malignant" && confidence > 80) { riskLevel = "High Risk";     riskColor = [220, 38, 38]; }
  else if (prediction === "Malignant")               { riskLevel = "Moderate Risk"; riskColor = [217, 119, 6]; }

  // ── PAGE 1 ────────────────────────────────────────────────────────────────

  // Title bar
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 0, pageW, 22, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text("AI Breast Cancer Screening Report", pageW / 2, 14, { align: "center" });
  doc.setTextColor(0, 0, 0);

  let y = 30;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generated: ${today}`, margin, y);
  doc.text(`Powered by EfficientNetB3 · For clinical correlation only`, pageW - margin, y, { align: "right" });
  doc.setTextColor(0, 0, 0);
  y += 8;

  // ── Patient ──
  y = sectionHeader("PATIENT INFORMATION", y);
  const colW = (pageW - margin * 2) / 3;
  labelValue("Patient Name",  patient.name,   margin,           y);
  labelValue("Age",           patient.age,    margin + colW,    y);
  labelValue("Case ID",       patient.caseId, margin + colW*2,  y);
  y += 14;

  // ── Diagnosis ──
  y = sectionHeader("DIAGNOSTIC RESULT", y);

  // Risk badge
  doc.setFillColor(...riskColor);
  doc.roundedRect(margin, y, 40, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(riskLevel, margin + 20, y + 6.5, { align: "center" });
  doc.setTextColor(0, 0, 0);

  // Prediction pill
  doc.setFillColor(245, 245, 245);
  doc.roundedRect(margin + 44, y, 50, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...(prediction === "Malignant" ? [220,38,38] : prediction === "Benign" ? [5,150,105] : [59,130,246]));
  doc.text(`Prediction: ${prediction}`, margin + 69, y + 6.5, { align: "center" });
  doc.setTextColor(0, 0, 0);
  y += 15;

  // Confidence bars (all 3 classes)
  const barData = [
    { label: "Malignant", pct: probabilities ? parseFloat(probabilities[1]) : 0, color: [220, 38, 38] },
    { label: "Benign",    pct: probabilities ? parseFloat(probabilities[0]) : 0, color: [5, 150, 105] },
    { label: "Normal",    pct: probabilities ? parseFloat(probabilities[2]) : 0, color: [59, 130, 246] },
  ];
  const barW = pageW - margin * 2;

  barData.forEach(({ label, pct, color }) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text(label, margin, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...color);
    doc.text(`${pct.toFixed(2)}%`, pageW - margin, y, { align: "right" });
    doc.setTextColor(0, 0, 0);
    y += 4;

    // track
    doc.setFillColor(230, 230, 230);
    doc.roundedRect(margin, y, barW, 4, 1, 1, "F");
    // fill
    const fillW = Math.max(2, (pct / 100) * barW);
    doc.setFillColor(...color);
    doc.roundedRect(margin, y, fillW, 4, 1, 1, "F");
    y += 9;
  });
  y += 3;

  // ── Clinical Recommendation ──
  y = sectionHeader("CLINICAL RECOMMENDATION", y);
  let recommendation = "";
  if (prediction === "Malignant") {
    recommendation = "High probability of malignancy identified. Immediate referral to a radiologist or oncologist is strongly recommended for histopathological confirmation via core needle biopsy or surgical excision. Do not delay further evaluation.";
  } else if (prediction === "Benign") {
    recommendation = "Findings are consistent with benign breast tissue. Clinical correlation is advised. The patient should continue regular monthly self-examinations and adhere to annual screening mammography schedules. Follow-up ultrasound in 6 months is advisable if any clinical concern persists.";
  } else {
    recommendation = "No abnormal findings detected. Tissue appearance is consistent with normal breast parenchyma. Continue routine annual screening as per clinical guidelines.";
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(recommendation, barW);
  lines.forEach(line => {
    y = checkNewPage(y, 7);
    doc.text(line, margin, y);
    y += 6;
  });
  y += 4;

  // ── Tumor Size ──
  if (tumorSize) {
    y = checkNewPage(y, 60);
    y = sectionHeader("TUMOR SIZE ESTIMATION", y);

    // 4-column measurement cards
    const metrics = [
      { label: "Width",    value: `${tumorSize.width_mm} mm`    },
      { label: "Height",   value: `${tumorSize.height_mm} mm`   },
      { label: "Diameter", value: `${tumorSize.diameter_mm} mm` },
      { label: "Area",     value: `${tumorSize.area_mm2} mm²`   },
    ];
    const cardW = (barW - 6) / 4;
    metrics.forEach((m, i) => {
      const cx = margin + i * (cardW + 2);
      doc.setFillColor(248, 248, 248);
      doc.roundedRect(cx, y, cardW, 18, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(m.label, cx + cardW / 2, y + 5.5, { align: "center" });
      doc.setFontSize(10);
      doc.setTextColor(...riskColor);
      doc.text(m.value, cx + cardW / 2, y + 13, { align: "center" });
      doc.setTextColor(0, 0, 0);
    });
    y += 22;

    // Size category + Shape regularity
    const halfW = (barW - 3) / 2;
    // left card
    doc.setFillColor(248, 248, 248);
    doc.roundedRect(margin, y, halfW, 22, 2, 2, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(120,120,120);
    doc.text("Size Category", margin + halfW/2, y + 5.5, { align: "center" });
    doc.setFontSize(9); doc.setTextColor(30,30,30);
    doc.text(tumorSize.size_category, margin + halfW/2, y + 12, { align: "center" });
    doc.setFontSize(7); doc.setTextColor(150,150,150);
    doc.text(`Pixel spacing: ${tumorSize.pixel_spacing_mm} mm/px`, margin + halfW/2, y + 18, { align: "center" });

    // right card — shape regularity
    const rx = margin + halfW + 3;
    doc.setFillColor(248, 248, 248);
    doc.roundedRect(rx, y, halfW, 22, 2, 2, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(120,120,120);
    doc.text("Shape Regularity", rx + halfW/2, y + 5.5, { align: "center" });
    doc.setTextColor(0,0,0);
    if (tumorSize.shape_regularity !== null) {
      const regPct   = Math.round(tumorSize.shape_regularity * 100);
      const regLabel = regPct >= 80 ? "Regular (Circular)" : regPct >= 55 ? "Moderately Irregular" : "Irregular (Elongated)";
      const regCol   = regPct >= 80 ? [5,150,105] : regPct >= 55 ? [217,119,6] : [220,38,38];
      doc.setFontSize(9); doc.setTextColor(...regCol);
      doc.text(`${regPct}% — ${regLabel}`, rx + halfW/2, y + 12, { align: "center" });
    } else {
      doc.setFontSize(9); doc.setTextColor(150,150,150);
      doc.text("Insufficient data", rx + halfW/2, y + 12, { align: "center" });
    }
    if (tumorSize.ellipse_axes_mm) {
      doc.setFontSize(7); doc.setTextColor(150,150,150);
      doc.text(
        `Ellipse — Major: ${tumorSize.ellipse_axes_mm.major_mm} mm / Minor: ${tumorSize.ellipse_axes_mm.minor_mm} mm`,
        rx + halfW/2, y + 18, { align: "center" }
      );
    }
    doc.setTextColor(0,0,0);
    y += 27;

    // Estimation note
    doc.setFont("helvetica", "italic"); doc.setFontSize(8); doc.setTextColor(150,150,150);
    const noteLines = doc.splitTextToSize(
      "Estimation method: Grad-CAM activation thresholding with morphological refinement. Measurements are approximate — clinical validation with dedicated ultrasound calipers is required before diagnostic use.",
      barW
    );
    noteLines.forEach(l => { y = checkNewPage(y,6); doc.text(l, margin, y); y += 5; });
    doc.setTextColor(0,0,0);
    y += 4;
  }

  // ── PAGE 2 — Grad-CAM ─────────────────────────────────────────────────────
  if (heatmap) {
    doc.addPage();
    y = 20;
    y = sectionHeader("GRAD-CAM ATTENTION HEATMAP", y);

    // Heatmap image
    const imgH = 90;
    y = checkNewPage(y, imgH + 5);
    doc.addImage(heatmap, "PNG", margin, y, barW, imgH);
    y += imgH + 4;

    // Colour scale legend
    const legendW = 60, legendH = 4;
    const legendX = pageW / 2 - legendW / 2;
    // gradient simulation (5 rects)
    const gradColors = [[59,130,246],[34,197,94],[250,204,21],[239,68,68]];
    const segW = legendW / gradColors.length;
    gradColors.forEach((c, i) => {
      doc.setFillColor(...c);
      doc.rect(legendX + i * segW, y, segW, legendH, "F");
    });
    doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(120,120,120);
    doc.text("Low activation", legendX, y + legendH + 4);
    doc.text("High activation", legendX + legendW, y + legendH + 4, { align: "right" });
    y += legendH + 11;

    // Explanation
    y = sectionHeader("GRAD-CAM EXPLANATION", y);

    const gradcamIntro = `Gradient-weighted Class Activation Mapping (Grad-CAM) is an explainability technique that visualises which spatial regions of the input image were most influential in the model's classification decision.`;

    const gradcamHow = `How it works: Grad-CAM computes the gradient of the predicted class score with respect to the feature maps at the final convolutional layer (top_conv in EfficientNetB3). These gradients are global-average-pooled to produce importance weights, which are then used to compute a weighted combination of the forward activation maps. The resulting heatmap is upsampled to the input resolution and overlaid on the original image.`;

    const gradcamInterp = `Interpreting the colours:
• Red / Yellow regions — highest model attention; these areas contributed most strongly to the "${prediction}" classification.
• Green regions — moderate attention.
• Blue regions — low or negligible contribution to the decision.`;

    const gradcamClinical = `Clinical relevance: For a "${prediction}" prediction, the highlighted region corresponds to the tissue area the model identified as most diagnostically significant. If this region aligns with a clinically visible lesion or structural anomaly in the original ultrasound, it increases interpretive confidence. If the high-attention region appears in an unexpected area (e.g. image border, artifact), the prediction should be treated with caution and re-evaluated clinically.`;

    const gradcamDisclaimer = `Limitation: Grad-CAM is a post-hoc explanation method and does not alter the model's decision. It provides qualitative spatial insight only. The attention map should not be used as a standalone diagnostic tool and must always be interpreted alongside the original image and clinical findings by a qualified radiologist.`;

    const explanationBlocks = [gradcamIntro, gradcamHow, gradcamInterp, gradcamClinical, gradcamDisclaimer];

    explanationBlocks.forEach((block, idx) => {
      const blockLines = doc.splitTextToSize(block, barW);
      blockLines.forEach(l => {
        y = checkNewPage(y, 6);
        doc.setFont("helvetica", idx === 0 ? "normal" : "normal");
        doc.setFontSize(9);
        doc.setTextColor(30, 30, 30);
        doc.text(l, margin, y);
        y += 5.5;
      });
      y += 3;
    });
  }

  // ── Footer on every page ──────────────────────────────────────────────────
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
    doc.setFont("helvetica", "italic"); doc.setFontSize(7); doc.setTextColor(160,160,160);
    doc.text(
      "Disclaimer: This AI-generated report is for preliminary screening only and does not constitute a final medical diagnosis. Consult a qualified healthcare professional.",
      margin, pageH - 7, { maxWidth: barW - 20 }
    );
    doc.text(`Page ${i} of ${totalPages}`, pageW - margin, pageH - 7, { align: "right" });
  }

  doc.save(`${patient.caseId}_Breast_Cancer_Report.pdf`);
};