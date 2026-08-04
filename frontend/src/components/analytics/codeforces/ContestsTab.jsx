import { usePlatformContests } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import EmptyState from '../../states/EmptyState.jsx';
import ChartCard from '../../charts/ChartCard.jsx';
import TrendLineChart from '../../charts/TrendLineChart.jsx';
import Badge from '../../ui/Badge.jsx';
import { Card, CardHeader, CardBody } from '../../ui/Card.jsx';

const dirTone = { improving: 'strong', declining: 'weak', stable: 'stretch', 'insufficient-data': 'neutral' };

export default function ContestsTab({ platform }) {
  const q = usePlatformContests(platform);
  return (
    <QueryBoundary query={q} isEmpty={(d) => !d?.contests?.length} empty={<EmptyState title="No rated contests yet" message="Your rating history will appear here after you compete." />}>
      {(d) => {
        const series = d.contests.map((c) => ({ bucket: (c.name ?? '').replace(/Codeforces\s*/i, '').slice(0, 14) || '#', count: c.newRating }));
        const t = d.trends;
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone={dirTone[t?.performanceDirection] ?? 'neutral'}>rating {t?.performanceDirection ?? '—'}</Badge>
              <span className="text-sm text-muted">{t?.contestsAttended ?? 0} contests · consistency {t?.consistency ?? '—'}</span>
            </div>
            <ChartCard title="Rating history" subtitle="Rating after each rated contest">
              <TrendLineChart data={series} xKey="bucket" yKey="count" />
            </ChartCard>
            <Card>
              <CardHeader title="Contest history" />
              <CardBody className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Contest</th><th className="font-medium">Rank</th><th className="font-medium">Δ</th><th className="font-medium">New</th></tr></thead>
                  <tbody>
                    {d.contests.map((c) => (
                      <tr key={c.contestId} className="border-t border-line">
                        <td className="py-2 pr-3">{c.name}</td>
                        <td className="tabular pr-3">{c.rank ?? '—'}</td>
                        <td className={`tabular pr-3 ${c.ratingChange > 0 ? 'text-strong' : c.ratingChange < 0 ? 'text-weak' : 'text-muted'}`}>{c.ratingChange > 0 ? '+' : ''}{c.ratingChange}</td>
                        <td className="tabular">{c.newRating}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
