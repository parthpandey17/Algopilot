const CODES = { leetcode: 'LC', codeforces: 'CF' };
export default function PlatformMark({ platformKey, name, size = 'md' }) {
  const dim = size === 'lg' ? 'h-10 w-10 text-sm' : 'h-8 w-8 text-xs';
  return (
    <div className="flex items-center gap-2.5">
      <span className={`tabular grid ${dim} place-items-center rounded-lg border border-line bg-subtle font-bold text-ink`}>
        {CODES[platformKey] ?? platformKey.slice(0, 2).toUpperCase()}
      </span>
      {name && <span className="font-display text-sm font-semibold">{name}</span>}
    </div>
  );
}
