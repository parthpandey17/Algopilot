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
      isEmpty={(d) => !d?.weakTopics?.length}
      empty={<EmptyState title="No clear weak areas" message="Nothing is standing out as a weakness right now — keep building volume and reach." />}
    >
      {(d) => (
        <div className="grid gap-4 sm:grid-cols-2">
          {d.weakTopics.map((w) => (
            <WeakAreaCard
              key={w.tag}
              item={w}
              metricRows={[
                { label: 'Solved', value: w.metrics.problemsSolved },
                { label: 'Acceptance', value: pct(w.metrics.acceptance) },
                { label: 'Last solved', value: w.metrics.recencyDays == null ? '—' : `${w.metrics.recencyDays}d` },
              ]}
            />
          ))}
        </div>
      )}
    </QueryBoundary>
  );
}
