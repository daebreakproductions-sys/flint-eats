import { jsPDF } from "jspdf";
import { REPORT } from "@/lib/boardReportData";

const W = 612;
const H = 792;
const M = 56;
const CONTENT_W = W - M * 2;
const BOTTOM = H - 64;

const GREEN = [21, 128, 61];
const INK = [24, 24, 27];
const MUTED = [100, 116, 139];
const RULE = [226, 232, 240];

export function downloadBoardReport() {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  let y = M;

  const runningHead = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`${REPORT.brand} — ${REPORT.title}`, M, 34);
    doc.text(REPORT.period, W - M, 34, { align: "right" });
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.7);
    doc.line(M, 42, W - M, 42);
  };

  const addPage = () => {
    doc.addPage();
    runningHead();
    y = 64;
  };

  const ensure = (needed) => {
    if (y + needed > BOTTOM) addPage();
  };

  const paragraph = (text, { size = 10.5, color = INK, lineHeight = 15, indent = 0, width = CONTENT_W } = {}) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, width - indent);
    lines.forEach((line) => {
      ensure(lineHeight);
      doc.text(line, M + indent, y);
      y += lineHeight;
    });
  };

  const label = (text) => {
    ensure(26);
    y += 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...GREEN);
    doc.text(text.toUpperCase(), M + 12, y);
    y += 12;
  };

  const bullet = (text) => {
    const indent = 24;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...INK);
    const lines = doc.splitTextToSize(text, CONTENT_W - indent);
    lines.forEach((line, i) => {
      ensure(14);
      if (i === 0) {
        doc.setFillColor(...GREEN);
        doc.circle(M + 14, y - 3, 1.7, "F");
      }
      doc.text(line, M + indent, y);
      y += 14;
    });
    y += 2;
  };

  // ── Cover band ────────────────────────────────────────────────────────────
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, W, 172, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("FLINT EATS", M, 54);
  doc.setFontSize(25);
  doc.text("App Change Report", M, 92);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(REPORT.period, M, 118);
  doc.setFontSize(9.5);
  doc.setTextColor(209, 250, 229);
  doc.text(`Prepared ${REPORT.prepared}`, M, 138);

  y = 206;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  doc.text("OVERVIEW", M, y);
  y += 18;
  paragraph(REPORT.summary, { color: [63, 63, 70] });
  y += 10;

  // ── At a glance ───────────────────────────────────────────────────────────
  const rows = [];
  for (let i = 0; i < REPORT.stats.length; i += 2) rows.push(REPORT.stats.slice(i, i + 2));
  const boxH = rows.length * 26 + 16;
  ensure(boxH + 12);
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(M, y - 8, CONTENT_W, boxH, 6, 6, "F");
  let sy = y + 14;
  rows.forEach((row) => {
    row.forEach((stat, i) => {
      const x = M + 18 + i * (CONTENT_W / 2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...GREEN);
      doc.text(String(stat.value), x, sy);
      const valueWidth = doc.getTextWidth(String(stat.value));
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(stat.label, x + valueWidth + 6, sy);
    });
    sy += 26;
  });
  y = y - 8 + boxH + 24;

  // ── Months ────────────────────────────────────────────────────────────────
  REPORT.months.forEach((month) => {
    ensure(64);
    y += 8;
    doc.setFillColor(...GREEN);
    doc.rect(M, y - 12, 3, 20, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...INK);
    doc.text(month.month, M + 12, y);
    y += 14;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    doc.splitTextToSize(month.headline, CONTENT_W - 12).forEach((line) => {
      ensure(12);
      doc.text(line, M + 12, y);
      y += 12;
    });

    const hasBuild = month.build && month.build.length > 0;
    const hasActivity = month.activity && month.activity.length > 0;

    if (hasBuild) {
      label("Product & build changes");
      month.build.forEach(bullet);
    }
    if (hasActivity) {
      label("Activity & data");
      month.activity.forEach(bullet);
    }
    if (!hasBuild && !hasActivity) {
      ensure(16);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9.5);
      doc.setTextColor(...MUTED);
      doc.text(month.empty || "No verified activity recorded.", M + 12, y);
      y += 16;
    } else if (month.empty) {
      ensure(16);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.splitTextToSize(month.empty, CONTENT_W - 12).forEach((line) => {
        ensure(12);
        doc.text(line, M + 12, y);
        y += 12;
      });
      y += 4;
    }
    y += 8;
  });

  // ── Notes ─────────────────────────────────────────────────────────────────
  ensure(60);
  y += 6;
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.7);
  doc.line(M, y, W - M, y);
  y += 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  doc.text("ABOUT THIS REPORT", M, y);
  y += 18;
  REPORT.notes.forEach(bullet);

  // ── Footers ───────────────────────────────────────────────────────────────
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text("Flint Eats — community food access for Genesee County", M, H - 34);
    doc.text(`Page ${i} of ${total}`, W - M, H - 34, { align: "right" });
  }

  doc.save("Flint-Eats-App-Change-Report-2026.pdf");
}