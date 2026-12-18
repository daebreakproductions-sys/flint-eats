import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Leaf, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadLiveReport } from "@/lib/boardReportLive";
import { downloadBoardReport } from "@/lib/boardReportPdf";
import MonthSection from "@/components/report/MonthSection";

const timeLabel = (ts) =>
  new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Detroit" });

export default function BoardReport() {
  const [busy, setBusy] = useState(false);
  const { data: report, isLoading, isFetching, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["boardReport"],
    queryFn: loadLiveReport,
    staleTime: 0,
  });

  const handleDownload = async () => {
    if (!report) return;
    setBusy(true);
    try {
      await downloadBoardReport(report);
    } finally {
      setBusy(false);
    }
  };

  if (isLoading || !report) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-gray-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading live report…
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 pb-24 md:pb-10">
      <div className="rounded-2xl overflow-hidden border border-green-100 shadow-sm">
        <div className="bg-gradient-to-br from-green-700 via-emerald-800 to-green-900 text-white p-6 sm:p-8">
          <div className="flex items-center gap-2 text-green-100 text-[11px] font-semibold tracking-[0.2em] uppercase mb-4">
            <Leaf className="w-4 h-4" /> {report.brand}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{report.title}</h1>
          <p className="text-green-100 text-sm mt-2">{report.period}</p>
          <p className="text-green-200 text-xs mt-1">Prepared {report.prepared}</p>

          <div className="mt-3 flex items-center gap-3 text-green-100 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-300" />
              Live data · updated {timeLabel(dataUpdatedAt)}
            </span>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-white disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${isFetching ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>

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
          <p className="text-sm text-gray-600 leading-relaxed">{report.summary}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
            {report.stats.map((stat) => (
              <div key={stat.label} className="rounded-xl bg-green-50 border border-green-100 p-3">
                <p className="text-xl font-bold text-green-800 leading-none">{stat.value}</p>
                <p className="text-xs text-green-900/70 mt-1.5 leading-snug">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {report.months.map((month) => (
          <MonthSection key={month.month} month={month} />
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-5">
        <h2 className="text-sm font-bold text-gray-900 mb-3">About this report</h2>
        <ul className="space-y-2">
          {report.notes.map((note) => (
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