import { usePlatformHistory } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import InsufficientData from '../../states/InsufficientData.jsx';
import ChartCard from '../../charts/ChartCard.jsx';
import TrendLineChart from '../../charts/TrendLineChart.jsx';

// Trends-over-time from daily snapshots. Needs at least two points to be meaningful.
export default function HistoryTab({ platform }) {
  const q = usePlatformHistory(platform);
  return (
    <QueryBoundary query={q} isInsufficient={(d) => (d?.series?.length ?? 0) < 2}>
      {(d) => {
        const series = d.series.map((p) => ({ bucket: p.date?.slice(5) ?? '', count: p.solved?.total ?? 0 }));
        if (series.length < 2) return <InsufficientData />;
        return (
          <ChartCard title="Solved over time" subtitle="Total problems solved, from daily snapshots">
            <TrendLineChart data={series} xKey="bucket" yKey="count" />
          </ChartCard>
        );
      }}
    </QueryBoundary>
  );
}
