import { usePlatformHistory } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import InsufficientData from '../../states/InsufficientData.jsx';
import ChartCard from '../../charts/ChartCard.jsx';
import TrendLineChart from '../../charts/TrendLineChart.jsx';

export default function HistoryTab({ platform }) {
  const q = usePlatformHistory(platform);
  return (
    <QueryBoundary query={q} isInsufficient={(d) => (d?.series?.length ?? 0) < 2}>
      {(d) => {
        const series = d.series.map((p) => ({ bucket: p.date?.slice(5) ?? '', count: p.currentRating ?? 0 }));
        if (series.length < 2) return <InsufficientData />;
        return (
          <ChartCard title="Rating over time" subtitle="Current rating, from daily snapshots">
            <TrendLineChart data={series} xKey="bucket" yKey="count" />
          </ChartCard>
        );
      }}
    </QueryBoundary>
  );
}
