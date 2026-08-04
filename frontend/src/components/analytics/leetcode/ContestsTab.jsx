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
    <QueryBoundary query={q} isEmpty={(d) => !d?.contests?.length} empty={<EmptyState title="No contests yet" message="Contest history will appear here once you’ve competed." />}>
      {(d) => {
        const series = d.contests.map((c, i) => ({ bucket: c.title ?? `#${i + 1}`, count: c.rating }));
        const t = d.trends;
        return (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone={dirTone[t?.ratingDirection] ?? 'neutral'}>rating {t?.ratingDirection ?? '—'}</Badge>
              <span className="text-sm text-muted">{t?.contestsAttended ?? 0} contests · avg {t?.avgSolvedPerContest ?? '—'} solved</span>
            </div>
            <ChartCard title="Contest rating" subtitle="Rating across attended contests">
              <TrendLineChart data={series} xKey="bucket" yKey="count" />
            </ChartCard>
            <Card>
              <CardHeader title="Contest history" />
              <CardBody className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-medium">Contest</th><th className="font-medium">Rating</th><th className="font-medium">Rank</th><th className="font-medium">Solved</th></tr></thead>
                  <tbody>
                    {d.contests.map((c, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="py-2 pr-3">{c.title ?? `#${i + 1}`}</td>
                        <td className="tabular pr-3">{c.rating ?? '—'}</td>
                        <td className="tabular pr-3">{c.ranking ?? '—'}</td>
                        <td className="tabular">{c.solved}/{c.totalProblems}</td>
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
