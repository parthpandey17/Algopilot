import { usePlatformWeak } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import EmptyState from '../../states/EmptyState.jsx';
import WeakAreaCard from '../shared/WeakAreaCard.jsx';

const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

export default function WeakTab({ platform }) {
  const q = usePlatformWeak(platform);
  return (
    <QueryBoundary
      query={q}
      isEmpty={(d) => !d?.weakTags?.length}
      empty={<EmptyState title="No clear weak tags" message="Nothing is standing out as a weakness right now — try reaching for harder problems." />}
    >
      {(d) => (
        <div className="grid gap-4 sm:grid-cols-2">
          {d.weakTags.map((w) => (
            <WeakAreaCard
              key={w.tag}
              item={w}
              metricRows={[
                { label: 'Solved', value: w.metrics.count },
                { label: 'Accuracy', value: pct(w.metrics.accuracy) },
                { label: 'Max solved', value: w.metrics.maxSolvedRating ?? '—' },
              ]}
            />
          ))}
        </div>
      )}
    </QueryBoundary>
  );
}
