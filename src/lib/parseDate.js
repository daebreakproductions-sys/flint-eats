// Feed/list timestamps come back without a timezone (e.g. 2026-12-18T07:19:44.452000)
// even though they are stored in UTC. Parsed as-is, the browser treats them as local
// time and every fresh post jumps ahead by the timezone offset (5 hours in Michigan).
export function parseDate(dateStr) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(dateStr);
  const normalized = !hasTimezone && dateStr.includes("T") ? `${dateStr}Z` : dateStr;
  const d = new Date(normalized);
  return isNaN(d.getTime()) ? null : d;
}