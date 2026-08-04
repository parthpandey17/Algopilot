export default function SyncProgress({ progress }) {
  const pct = progress?.percent ?? 0;
  const phase = progress?.message ?? 'Working…';
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-muted">
        <span>{phase}</span>
        <span className="tabular">{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
