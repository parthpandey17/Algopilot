// A labeled metric. Value uses the mono face (data is the subject's material).
export default function Stat({ label, value, hint, tone }) {
  const color = tone === 'strong' ? 'text-strong' : tone === 'weak' ? 'text-weak' : tone === 'stretch' ? 'text-stretch' : 'text-ink';
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className={`tabular mt-1 text-2xl font-semibold ${color}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
