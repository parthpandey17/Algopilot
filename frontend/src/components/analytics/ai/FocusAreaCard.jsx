import { Card, CardBody } from '../../ui/Card.jsx';
import Badge from '../../ui/Badge.jsx';
import ConfidenceBar from '../../ui/ConfidenceBar.jsx';

// AI focus area: the numbers/reasons/resources come from the engine; only `explanation`
// is model prose. Resources are curated links (never model-generated).
export default function FocusAreaCard({ area }) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="tabular grid h-6 w-6 place-items-center rounded-md bg-subtle text-xs font-bold">{area.rank}</span>
            <span className="font-display text-sm font-semibold">{area.tag}</span>
          </div>
          <Badge tone="weak">confidence {area.confidence}</Badge>
        </div>
        <ConfidenceBar value={area.confidence} showValue={false} />
        {area.explanation && <p className="text-sm text-muted">{area.explanation}</p>}
        {area.reasons?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{area.reasons.map((r, i) => <Badge key={i} tone="neutral">{r}</Badge>)}</div>
        )}
        {area.resources?.length > 0 && (
          <div className="border-t border-line pt-3">
            <p className="mb-1.5 text-xs font-medium text-muted">Practice</p>
            <ul className="space-y-1">
              {area.resources.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand hover:underline">
                    {r.title} <span className="text-xs text-muted">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
