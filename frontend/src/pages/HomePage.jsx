import { Link } from 'react-router-dom';

// Landing / hero. The signature is the "confidence bar" motif that recurs across the
// app: a topic's mastery shown as a strong→weak gradient segment. Here it introduces
// the product's core idea — turning raw solves into an honest read on strengths + gaps.
function ConfidenceBar({ value, label }) {
  return (
    <div className="flex items-center gap-3">
      <span className="tabular w-24 text-xs text-muted">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
        <div
          className="h-full rounded-full"
          style={{
            width: `${value}%`,
            background:
              value >= 70 ? 'rgb(var(--strong))' : value >= 50 ? 'rgb(var(--stretch))' : 'rgb(var(--weak))',
          }}
        />
      </div>
      <span className="tabular w-8 text-right text-xs text-ink">{value}</span>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="animate-fade-in">
      <section className="grid items-center gap-10 py-10 md:grid-cols-2">
        <div>
          <p className="tabular mb-3 text-xs uppercase tracking-widest text-brand">competitive programming, analyzed</p>
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            Know exactly what to practice next.
          </h1>
          <p className="mt-4 max-w-md text-muted">
            Connect a LeetCode or Codeforces handle and get an honest, evidence-backed read on
            your strengths and weak spots — with coaching that only ever cites your real numbers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/login" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
              Connect a profile
            </Link>
            <Link to="/explore" className="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-subtle">
              Explore the demo
            </Link>
          </div>
        </div>

        <div className="rounded-xl2 border border-line bg-panel p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <span className="font-display text-sm font-semibold">Topic confidence</span>
            <span className="tabular rounded-md bg-subtle px-2 py-0.5 text-[11px] text-muted">demo</span>
          </div>
          <div className="space-y-3">
            <ConfidenceBar label="arrays" value={94} />
            <ConfidenceBar label="strings" value={88} />
            <ConfidenceBar label="graphs" value={51} />
            <ConfidenceBar label="dp" value={33} />
          </div>
          <p className="mt-4 text-xs text-muted">
            Higher is stronger. Weak areas are ranked with the evidence behind them.
          </p>
        </div>
      </section>
    </div>
  );
}
