// Shared frame for empty/error/insufficient states: an icon glyph, a headline, a line
// of direction, and an optional action. Copy gives direction, never mood.
export default function StateBlock({ glyph, title, message, action, tone = 'neutral' }) {
  const ring = tone === 'error' ? 'border-weak/40 text-weak' : 'border-line text-muted';
  return (
    <div className="mx-auto max-w-sm py-14 text-center animate-fade-in">
      <div className={`mx-auto grid h-12 w-12 place-items-center rounded-xl border ${ring} text-xl`}>{glyph}</div>
      <h3 className="mt-4 font-display text-base font-semibold text-ink">{title}</h3>
      {message && <p className="mt-1 text-sm text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
