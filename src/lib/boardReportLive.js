import { base44 } from "@/api/base44Client";
import { buildReport } from "@/lib/boardReportData";

export async function loadLiveReport() {
  const response = await base44.functions.invoke("boardReportStats", {});
  return buildReport(response.data);
}