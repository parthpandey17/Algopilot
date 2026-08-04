import { bandColor } from '../../lib/themeColors.js';
// SVG ring for a single 0–100 score (e.g. overall confidence). Colored by band.
export default function ProgressRing({ value = 0, size = 120, stroke = 10, label }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, value)) / 100) * circ;
  const color = bandColor(value);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--subtle))" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${dash} ${circ - dash}`} />
      </svg>
      <div className="absolute text-center">
        <div className="tabular text-2xl font-semibold">{Math.round(value)}</div>
        {label && <div className="text-[11px] text-muted">{label}</div>}
      </div>
    </div>
  );
}
