import { usePlatformDashboard } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import { Card, CardBody, CardHeader } from '../../ui/Card.jsx';
import Stat from '../../ui/Stat.jsx';
import ChartCard from '../../charts/ChartCard.jsx';
import BarsChart from '../../charts/BarsChart.jsx';
import CalendarHeatmap from '../../charts/CalendarHeatmap.jsx';
import { bandColor } from '../../../lib/themeColors.js';

const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);

export default function OverviewTab({ platform }) {
  const q = usePlatformDashboard(platform);
  return (
    <QueryBoundary query={q} isEmpty={(d) => !d?.profile}>
      {(d) => {
        const hist = (d.ratingHistogram ?? []).map((b) => ({ rating: b.rating, solved: b.solved, solveRate: b.solveRate }));
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card><CardBody><Stat label="Rating" value={d.profile.currentRating || '—'} hint={d.profile.rank} /></CardBody></Card>
              <Card><CardBody><Stat label="Max rating" value={d.profile.maxRating || '—'} hint={d.profile.maxRank} /></CardBody></Card>
              <Card><CardBody><Stat label="Solved" value={d.problemsSolved} /></CardBody></Card>
              <Card><CardBody><Stat label="Acceptance" value={pct(d.acceptanceRate)} /></CardBody></Card>
            </div>

            <ChartCard title="Solved by difficulty rating" subtitle="Distinct problems solved in each rating band">
              <BarsChart data={hist} xKey="rating" yKey="solved" xInterval={3} colorBy={(b) => bandColor((b.solveRate ?? 0) * 100)} />
            </ChartCard>

            <Card>
              <CardHeader title="Activity" subtitle="Submissions in the last ~26 weeks" />
              <CardBody><CalendarHeatmap calendar={d.calendar ?? []} /></CardBody>
            </Card>

            <Card>
              <CardHeader title="Languages" />
              <CardBody className="space-y-2">
                {(d.languages ?? []).slice(0, 6).map((l) => (
                  <div key={l.lang} className="flex items-center justify-between text-sm"><span>{l.lang}</span><span className="tabular text-muted">{l.count}</span></div>
                ))}
                {(!d.languages || d.languages.length === 0) && <p className="text-sm text-muted">No language data.</p>}
              </CardBody>
            </Card>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
