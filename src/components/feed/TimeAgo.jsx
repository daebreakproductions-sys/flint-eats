import { useState, useEffect } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { parseDate } from "@/lib/parseDate";

function formatAgo(dateStr) {
  const date = parseDate(dateStr);
  if (!date) return "";
  // Clock skew can put a brand-new post a few seconds ahead — never show "in X ago"
  if (date.getTime() > Date.now()) return "just now";
  const str = formatDistanceToNowStrict(date);
  return str
    .replace(" seconds", "s")
    .replace(" second", "s")
    .replace(" minutes", " min")
    .replace(" minute", " min")
    .replace(" hours", " hr")
    .replace(" hour", " hr")
    .replace(" days", "d")
    .replace(" day", "d")
    .replace(" months", " mo")
    .replace(" month", " mo")
    .replace(" years", " yr")
    .replace(" year", " yr")
    + " ago";
}

export default function TimeAgo({ date, interval = 30000 }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), interval);
    return () => clearInterval(id);
  }, [interval]);
  return <>{formatAgo(date)}</>;
}