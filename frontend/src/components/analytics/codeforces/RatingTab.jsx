import { usePlatformRating } from '../../../lib/hooks/usePlatformData.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import { Card, CardBody, CardHeader } from '../../ui/Card.jsx';
import Stat from '../../ui/Stat.jsx';
import ChartCard from '../../charts/ChartCard.jsx';
import BarsChart from '../../charts/BarsChart.jsx';
import { bandColor } from '../../../lib/themeColors.js';

const zoneMeta = {
  comfort: { label: 'Comfort', tone: 'text-strong', note: 'high solve rate' },
  stretch: { label: 'Stretch', tone: 'text-stretch', note: 'where growth happens' },
  impossible: { label: 'Out of reach', tone: 'text-weak', note: 'rarely solved for now' },
};

function Zone({ id, range }) {
  const m = zoneMeta[id];
  return (
    <div className="rounded-lg border border-line p-4">
      <p className={`text-xs font-semibold ${m.tone}`}>{m.label}</p>
      <p className="tabular mt-1 text-lg font-semibold">{range ? `${range.min}–${range.max}` : '—'}</p>
      <p className="mt-0.5 text-xs text-muted">{m.note}</p>
    </div>
  );
}

export default function RatingTab({ platform }) {
  const q = usePlatformRating(platform);
  return (
    <QueryBoundary query={q} isEmpty={(d) => !d?.ratingHistogram?.length}>
      {(d) => {
        const hist = d.ratingHistogram.map((b) => ({ rating: b.rating, solved: b.solved, solveRate: b.solveRate }));
        return (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Card><CardBody><Stat label="Avg solved rating" value={d.ratingStats?.averageSolvedRating ?? '—'} /></CardBody></Card>
              <Card><CardBody><Stat label="Highest solved" value={d.ratingStats?.highestSolvedRating ?? '—'} tone="strong" /></CardBody></Card>
            </div>
            <ChartCard title="Rating histogram" subtitle="Problems solved per rating band — bar color reflects your solve rate there">
              <BarsChart data={hist} xKey="rating" yKey="solved" xInterval={3} colorBy={(b) => bandColor((b.solveRate ?? 0) * 100)} />
            </ChartCard>
            <Card>
              <CardHeader title="Difficulty zones" subtitle="Relative to your current rating" />
              <CardBody className="grid gap-3 sm:grid-cols-3">
                <Zone id="comfort" range={d.zones?.comfort} />
                <Zone id="stretch" range={d.zones?.stretch} />
                <Zone id="impossible" range={d.zones?.impossible} />
              </CardBody>
            </Card>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
