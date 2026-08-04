import { useAiReport, useRefreshAiReport } from '../../../lib/hooks/useAiReport.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import { Card, CardBody, CardHeader } from '../../ui/Card.jsx';
import Badge from '../../ui/Badge.jsx';
import Button from '../../ui/Button.jsx';
import FocusAreaCard from './FocusAreaCard.jsx';
import { reasonText } from './reasonText.js';

// Coaching view. The source badge is honest: AI-written vs generated, and when we fall
// back the reason is shown plainly. Numbers + resources always come from the engine.
export default function AiCoachingTab({ platform }) {
  const q = useAiReport(platform);
  const refresh = useRefreshAiReport(platform);
  return (
    <QueryBoundary query={q} isEmpty={(d) => !d}>
      {(r) => {
        const isAi = r.source === 'ai';
        const note = reasonText(r.reason);
        return (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <Badge tone={isAi ? 'brand' : 'neutral'}>{isAi ? 'AI-written' : 'Generated'}</Badge>
                  {isAi && r.model && <span className="tabular text-[11px] text-muted">{r.model}</span>}
                </div>
                <h2 className="font-display text-lg font-semibold">{r.headline}</h2>
                {r.summary && <p className="mt-1 max-w-2xl text-sm text-muted">{r.summary}</p>}
              </div>
              <Button variant="secondary" size="sm" loading={refresh.isPending} onClick={() => refresh.mutate()}>Regenerate</Button>
            </div>

            {note && (
              <div className="rounded-lg border border-line bg-subtle px-4 py-3 text-xs text-muted">{note}</div>
            )}

            {r.strengths?.length > 0 && (
              <Card>
                <CardHeader title="Strengths" subtitle="Where you’re solid" />
                <CardBody className="flex flex-wrap gap-2">
                  {r.strengths.map((s) => <Badge key={s.tag} tone="strong">{s.tag}</Badge>)}
                </CardBody>
              </Card>
            )}

            <div>
              <h3 className="mb-3 font-display text-sm font-semibold">Focus areas</h3>
              {r.focusAreas?.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">{r.focusAreas.map((a) => <FocusAreaCard key={a.tag} area={a} />)}</div>
              ) : (
                <p className="text-sm text-muted">No clear focus areas right now — keep building volume and reach.</p>
              )}
            </div>

            {r.actionPlan?.length > 0 && (
              <Card>
                <CardHeader title="Action plan" subtitle="What to do next" />
                <CardBody>
                  <ol className="space-y-2">
                    {r.actionPlan.map((step, i) => (
                      <li key={i} className="flex gap-3 text-sm">
                        <span className="tabular grid h-5 w-5 shrink-0 place-items-center rounded bg-brand-soft text-[11px] font-bold text-brand">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardBody>
              </Card>
            )}
          </div>
        );
      }}
    </QueryBoundary>
  );
}
