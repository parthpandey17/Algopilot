import Badge from '../../ui/Badge.jsx';
// Compact strong / weak / untouched groupings for a topics view.
export default function ClassificationChips({ classification }) {
  const groups = [
    { key: 'strong', label: 'Strong', tone: 'strong', tags: classification.strong },
    { key: 'weak', label: 'Weak', tone: 'weak', tags: classification.weak },
    { key: 'untouched', label: 'Untouched', tone: 'neutral', tags: classification.untouched },
  ].filter((g) => g.tags?.length);
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={g.key} className="flex flex-wrap items-center gap-2">
          <span className={`w-20 shrink-0 text-xs font-medium ${g.tone === 'strong' ? 'text-strong' : g.tone === 'weak' ? 'text-weak' : 'text-muted'}`}>{g.label}</span>
          {g.tags.slice(0, 12).map((t) => <Badge key={t} tone="neutral">{t}</Badge>)}
        </div>
      ))}
    </div>
  );
}
