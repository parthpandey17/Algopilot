// Activity trends from the calendar (Phase 5 §7). Pure.
import { trendDirection } from '../../../shared/utils/stats.js';

function bucket(calendar, keyFn) {
  const m = new Map();
  for (const { date, count } of calendar) {
    const k = keyFn(date);
    m.set(k, (m.get(k) ?? 0) + count);
  }
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => ({ bucket: k, count: v }));
}

export function computeTrends(calendar = []) {
  const daily = bucket(calendar, (d) => d);
  const monthly = bucket(calendar, (d) => d.slice(0, 7));
  const yearly = bucket(calendar, (d) => d.slice(0, 4));
  const submissionTrend = monthly;
  return {
    daily,
    monthly,
    yearly,
    submissionTrend,
    submissionDirection: trendDirection(monthly.map((b) => b.count)),
  };
}
