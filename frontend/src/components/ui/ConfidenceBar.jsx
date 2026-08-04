// The product's signature motif: mastery as a strong→weak segment. Reused everywhere.
export function bandOf(value) {
  return value >= 70 ? 'strong' : value >= 50 ? 'stretch' : 'weak';
}
export default function ConfidenceBar({ value = 0, label, showValue = true }) {
  const band = bandOf(value);
  const color = `rgb(var(--${band}))`;
  return (
    <div className="flex items-center gap-3">
      {label && <span className="tabular w-28 shrink-0 truncate text-xs text-muted" title={label}>{label}</span>}
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={`${label ?? 'confidence'}: ${value}`}>
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
      {showValue && <span className="tabular w-8 text-right text-xs text-ink">{value}</span>}
    </div>
  );
}
