import { usePlatformDashboard } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import { Card, CardBody, CardHeader } from '../../ui/Card.jsx';
import Stat from '../../ui/Stat.jsx';
import ChartCard from '../../charts/ChartCard.jsx';
import DonutChart from '../../charts/DonutChart.jsx';
import TrendLineChart from '../../charts/TrendLineChart.jsx';
import CalendarHeatmap from '../../charts/CalendarHeatmap.jsx';

const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const ago = (ts) => {
  const d = Math.floor((Date.now() - ts) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d}d ago`;
};

export default function OverviewTab({ platform }) {
  const q = usePlatformDashboard(platform);
  return (
    <QueryBoundary query={q} isEmpty={(d) => !d?.totals}>
      {(d) => {
        const s = d.totals.solved;
        const diff = [
          { name: 'Easy', value: s.easy }, { name: 'Medium', value: s.medium }, { name: 'Hard', value: s.hard },
        ];
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card><CardBody><Stat label="Solved" value={s.total} /></CardBody></Card>
              <Card><CardBody><Stat label="Acceptance" value={pct(d.totals.acceptanceRate)} /></CardBody></Card>
              <Card><CardBody><Stat label="Current streak" value={`${d.totals.currentStreak}d`} /></CardBody></Card>
              <Card><CardBody><Stat label="Best streak" value={`${d.totals.maxStreak}d`} /></CardBody></Card>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
              <ChartCard title="Difficulty mix" subtitle="Problems solved by difficulty">
                <DonutChart data={diff} colors={['rgb(var(--strong))', 'rgb(var(--stretch))', 'rgb(var(--weak))']} />
              </ChartCard>
              <div className="lg:col-span-2">
                <ChartCard title="Submissions over time" subtitle="Monthly activity">
                  <TrendLineChart data={d.trends?.monthly ?? []} xKey="bucket" yKey="count" />
                </ChartCard>
              </div>
            </div>

            <Card>
              <CardHeader title="Activity" subtitle="Submissions in the last ~26 weeks" />
              <CardBody><CalendarHeatmap calendar={d.calendar ?? []} /></CardBody>
            </Card>

            <div className="grid gap-5 md:grid-cols-2">
              <Card>
                <CardHeader title="Languages" />
                <CardBody className="space-y-2">
                  {(d.languages ?? []).slice(0, 6).map((l) => (
                    <div key={l.lang} className="flex items-center justify-between text-sm">
                      <span>{l.lang}</span><span className="tabular text-muted">{l.count}</span>
                    </div>
                  ))}
                  {(!d.languages || d.languages.length === 0) && <p className="text-sm text-muted">No language data.</p>}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Recent solves" />
                <CardBody className="space-y-2">
                  {(d.recentActivity ?? []).slice(0, 6).map((r) => (
                    <div key={r.titleSlug} className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate">{r.title}</span>
                      <span className="tabular shrink-0 text-xs text-muted">{ago(r.timestamp)}</span>
                    </div>
                  ))}
                  {(!d.recentActivity || d.recentActivity.length === 0) && <p className="text-sm text-muted">No recent activity.</p>}
                </CardBody>
              </Card>
            </div>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
