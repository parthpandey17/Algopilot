import { Card, CardBody } from '../../ui/Card.jsx';
import Badge from '../../ui/Badge.jsx';
import ConfidenceBar from '../../ui/ConfidenceBar.jsx';
import { detectorLabel } from '../../../lib/detectors.js';

// One ranked weak area with its evidence. `metricRows` lets each platform pass the
// metrics that make sense for it (LeetCode acceptance vs Codeforces rating reach).
export default function WeakAreaCard({ item, metricRows = [] }) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="tabular grid h-6 w-6 place-items-center rounded-md bg-subtle text-xs font-bold">{item.weaknessRank}</span>
            <span className="font-display text-sm font-semibold">{item.tag}</span>
          </div>
          <Badge tone="weak">weak · {item.confidence}</Badge>
        </div>
        <ConfidenceBar value={item.confidence} showValue={false} />
        {item.detectors?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.detectors.map((d) => <Badge key={d} tone="neutral">{detectorLabel(d)}</Badge>)}
          </div>
        )}
        {metricRows.length > 0 && (
          <dl className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
            {metricRows.map((m) => (
              <div key={m.label}>
                <dt className="text-muted">{m.label}</dt>
                <dd className="tabular mt-0.5 font-medium">{m.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardBody>
    </Card>
  );
}
