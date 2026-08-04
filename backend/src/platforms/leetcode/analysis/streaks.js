// Streaks + heatmap from the submission calendar (Phase 5 §7). Pure.
// Days are compared in the order given; the calendar is expected pre-bucketed by day.
export function computeStreaks(calendar = []) {
  const active = calendar.filter((d) => d.count > 0).map((d) => d.date).sort();
  if (active.length === 0) return { currentStreak: 0, maxStreak: 0 };

  const dayMs = 86_400_000;
  const toDay = (s) => Math.floor(new Date(s + 'T00:00:00Z').getTime() / dayMs);
  const days = active.map(toDay);

  let max = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    if (days[i] === days[i - 1] + 1) run++;
    else if (days[i] !== days[i - 1]) run = 1;
    max = Math.max(max, run);
  }

  // current streak: consecutive days ending today or yesterday
  const today = Math.floor(Date.now() / dayMs);
  const last = days[days.length - 1];
  let current = 0;
  if (last === today || last === today - 1) {
    current = 1;
    for (let i = days.length - 1; i > 0; i--) {
      if (days[i] === days[i - 1] + 1) current++;
      else break;
    }
  }
  return { currentStreak: current, maxStreak: max };
}
