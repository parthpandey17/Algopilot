// Submission heatmap (last ~26 weeks) rendered as a compact SVG grid — GitHub-style.
// Intensity buckets use the strong color at increasing opacity. Pure presentational.
export default function CalendarHeatmap({ calendar = [], weeks = 26 }) {
  const byDate = new Map(calendar.map((d) => [d.date, d.count]));
  const today = new Date();
  const cells = [];
  let max = 1;
  for (const d of calendar) max = Math.max(max, d.count);

  const start = new Date(today);
  start.setDate(start.getDate() - weeks * 7);
  // align to Sunday
  start.setDate(start.getDate() - start.getDay());

  const cols = [];
  const cur = new Date(start);
  while (cur <= today) {
    const col = [];
    for (let dow = 0; dow < 7; dow++) {
      const key = cur.toISOString().slice(0, 10);
      const count = byDate.get(key) ?? 0;
      col.push({ key, count });
      cur.setDate(cur.getDate() + 1);
    }
    cols.push(col);
  }

  const cell = 12, gap = 3;
  const width = cols.length * (cell + gap);
  const height = 7 * (cell + gap);
  const intensity = (c) => (c === 0 ? 0 : 0.2 + 0.8 * Math.min(1, c / max));

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} role="img" aria-label="Submission activity heatmap">
        {cols.map((col, x) =>
          col.map((d, y) => (
            <rect
              key={d.key}
              x={x * (cell + gap)}
              y={y * (cell + gap)}
              width={cell}
              height={cell}
              rx={2}
              fill={d.count === 0 ? 'rgb(var(--subtle))' : 'rgb(var(--strong))'}
              fillOpacity={d.count === 0 ? 1 : intensity(d.count)}
            >
              <title>{`${d.key}: ${d.count} submissions`}</title>
            </rect>
          )),
        )}
      </svg>
    </div>
  );
}
