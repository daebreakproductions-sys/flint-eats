import { useState } from "react";
import { Download, Leaf, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REPORT } from "@/lib/boardReportData";
import { downloadBoardReport } from "@/lib/boardReportPdf";
import MonthSection from "@/components/report/MonthSection";

export default function BoardReport() {
  const [busy, setBusy] = useState(false);

  const handleDownload = async () => {
    setBusy(true);
    try {
      await downloadBoardReport();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 pb-24 md:pb-10">
      <div className="rounded-2xl overflow-hidden border border-green-100 shadow-sm">
        <div className="bg-gradient-to-br from-green-700 via-emerald-800 to-green-900 text-white p-6 sm:p-8">
          <div className="flex items-center gap-2 text-green-100 text-[11px] font-semibold tracking-[0.2em] uppercase mb-4">
            <Leaf className="w-4 h-4" /> {REPORT.brand}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{REPORT.title}</h1>
          <p className="text-green-100 text-sm mt-2">{REPORT.period}</p>
          <p className="text-green-200 text-xs mt-1">Prepared {REPORT.prepared}</p>
          <Button
            onClick={handleDownload}
            disabled={busy}
            className="mt-5 w-full sm:w-auto bg-white text-green-800 hover:bg-green-50 font-semibold"
          >
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
            {busy ? "Preparing PDF…" : "Download PDF"}
          </Button>
          <p className="text-green-200 text-[11px] mt-2 leading-relaxed">
            On a phone or tablet, choose “Save to Files” or “Save to device” when the share sheet opens.
          </p>
        </div>

        <div className="bg-white p-5 sm:p-8">
          <p className="text-sm text-gray-600 leading-relaxed">{REPORT.summary}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
            {REPORT.stats.map((stat) => (
              <div key={stat.label} className="rounded-xl bg-green-50 border border-green-100 p-3">
                <p className="text-xl font-bold text-green-800 leading-none">{stat.value}</p>
                <p className="text-xs text-green-900/70 mt-1.5 leading-snug">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {REPORT.months.map((month) => (
          <MonthSection key={month.month} month={month} />
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-5">
        <h2 className="text-sm font-bold text-gray-900 mb-3">About this report</h2>
        <ul className="space-y-2">
          {REPORT.notes.map((note) => (
            <li key={note} className="flex gap-2.5 text-xs text-gray-600 leading-relaxed">
              <span className="mt-[6px] w-1.5 h-1.5 rounded-full bg-gray-300 shrink-0" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}