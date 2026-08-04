// Accessible tablist. Capability-driven: parent passes only the tabs a platform supports.
export default function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div role="tablist" aria-label="Sections" className={`flex flex-wrap gap-1 border-b border-line ${className}`}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              active ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
