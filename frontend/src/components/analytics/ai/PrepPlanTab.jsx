import { useState } from 'react';
import { usePrepPlan, useGeneratePlan, useCustomizePlan, useUpdatePlanProgress } from '../../../lib/hooks/usePrepPlan.js';
import QueryBoundary from '../../states/QueryBoundary.jsx';
import { Card, CardBody, CardHeader } from '../../ui/Card.jsx';
import Badge from '../../ui/Badge.jsx';
import Button from '../../ui/Button.jsx';
import Stat from '../../ui/Stat.jsx';
import PlanCustomizeModal from './PlanCustomizeModal.jsx';
import { reasonText } from './reasonText.js';

const ACTIVITY_LABEL = { learn: 'Learn', practice: 'Practice', revise: 'Revise', timed: 'Timed' };

// A personalized, grounded preparation plan. The structure (topics/order/allocations) is
// deterministic; when AI is on it only rewrites the prose, so the badge is honest.
export default function PrepPlanTab({ platform }) {
  const q = usePrepPlan(platform);
  const generate = useGeneratePlan(platform);
  const customize = useCustomizePlan(platform);
  const progress = useUpdatePlanProgress(platform);
  const [modal, setModal] = useState(null); // 'create' | 'customize' | null

  const availableTags = (q.data?.priorities ?? []).map((p) => p.tag);

  return (
    <QueryBoundary
      query={q}
      isEmpty={(d) => !d}
      empty={
        <Card>
          <CardBody className="space-y-3 py-10 text-center">
            <h2 className="font-display text-lg font-semibold">Build a personalized plan</h2>
            <p className="mx-auto max-w-md text-sm text-muted">
              Turn your analysis into a day-by-day schedule — prioritised, prerequisite-ordered, and grounded in your real weak areas.
            </p>
            <div className="pt-1"><Button onClick={() => setModal('create')}>Create my plan</Button></div>
          </CardBody>
          <PlanCustomizeModal
            open={modal === 'create'} onClose={() => setModal(null)} submitting={generate.isPending}
            onSubmit={(c) => generate.mutate(c, { onSuccess: () => setModal(null) })}
            tags={[]} title="Create your plan"
          />
        </Card>
      }
    >
      {(plan) => {
        const isAi = plan.source === 'ai';
        const note = reasonText(plan.reason);
        const toggleTask = (taskId, done) => progress.mutate({ taskId, done });
        const toggleMs = (milestoneId, done) => progress.mutate({ milestoneId, done });

        return (
          <div className="space-y-5">
            {/* header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <Badge tone={isAi ? 'brand' : 'neutral'}>{isAi ? 'AI-written' : 'Generated'}</Badge>
                  {isAi && plan.model && <span className="tabular text-[11px] text-muted">{plan.model}</span>}
                </div>
                <h2 className="font-display text-lg font-semibold">Your preparation plan</h2>
                {plan.overview?.targetSummary && <p className="mt-1 max-w-2xl text-sm text-muted">{plan.overview.targetSummary}</p>}
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setModal('customize')}>Customize</Button>
                <Button variant="ghost" size="sm" loading={generate.isPending}
                  onClick={() => generate.mutate(plan.constraints ?? {})}>Regenerate</Button>
              </div>
            </div>

            {plan.stale && (
              <div className="rounded-lg border border-stretch/40 bg-subtle px-4 py-3 text-xs text-stretch">
                Your profile has changed since this plan was built. Regenerate to reassess against your latest analysis.
              </div>
            )}
            {note && <div className="rounded-lg border border-line bg-subtle px-4 py-3 text-xs text-muted">{note}</div>}

            {/* overview */}
            <Card>
              <CardBody className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat label="Goal" value={labelGoal(plan.overview.goal)} />
                <Stat label="Duration" value={`${plan.overview.durationDays}d`} hint={`${plan.overview.dailyMinutes} min/day`} />
                <Stat label="Progress" value={`${plan.progress.percent}%`} hint={`${plan.progress.completedTasks}/${plan.progress.totalTasks} tasks`} tone={plan.progress.percent >= 70 ? 'strong' : 'stretch'} />
                <Stat label="Level" value={plan.overview.level} />
              </CardBody>
            </Card>

            {/* priorities */}
            {plan.priorities?.length > 0 && (
              <div>
                <h3 className="mb-3 font-display text-sm font-semibold">Topic priorities</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {plan.priorities.map((p, i) => (
                    <Card key={p.tag}>
                      <CardBody className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span className="tabular grid h-6 w-6 place-items-center rounded-md bg-subtle text-xs font-bold">{i + 1}</span>
                            <span className="font-display text-sm font-semibold">{p.tag}</span>
                            {p.kind === 'maintenance' && <Badge tone="neutral">upkeep</Badge>}
                          </div>
                          {p.confidence != null && <Badge tone="weak">confidence {p.confidence}</Badge>}
                        </div>
                        {p.why && <p className="text-sm text-muted">{p.why}</p>}
                        <div className="flex flex-wrap gap-3 text-xs text-muted">
                          <span>{p.allocationDays} day(s)</span>
                          {p.targetProblems != null && <span>target {p.targetProblems} problems</span>}
                        </div>
                        {p.reasons?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">{p.reasons.map((r, k) => <Badge key={k} tone="neutral">{r}</Badge>)}</div>
                        )}
                        {p.resources?.length > 0 && (
                          <ul className="border-t border-line pt-2">
                            {p.resources.map((r) => (
                              <li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand hover:underline">{r.title} <span className="text-xs text-muted">↗</span></a></li>
                            ))}
                          </ul>
                        )}
                      </CardBody>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* weekly schedule */}
            {plan.weeks?.length > 0 && (
              <div>
                <h3 className="mb-3 font-display text-sm font-semibold">Schedule</h3>
                <div className="space-y-2">
                  {plan.weeks.map((w) => (
                    <details key={w.index} open={w.index === 1} className="rounded-xl2 border border-line bg-panel">
                      <summary className="flex cursor-pointer items-center justify-between px-5 py-3 text-sm font-medium">
                        <span>{w.label}</span>
                        <span className="text-xs text-muted">{w.focusTags.join(', ')}</span>
                      </summary>
                      <div className="space-y-2 border-t border-line p-4">
                        {w.dayIndexes.map((di) => {
                          const d = plan.days[di];
                          if (!d) return null;
                          return (
                            <div key={di} className="rounded-lg border border-line p-3">
                              <div className="mb-1 flex items-center justify-between gap-2">
                                <span className="text-sm font-medium">Day {di + 1}: {d.title}</span>
                                <span className="flex gap-1.5">
                                  <Badge tone="neutral">{ACTIVITY_LABEL[d.activity] ?? d.activity}</Badge>
                                  <Badge tone="neutral">{d.difficulty}</Badge>
                                </span>
                              </div>
                              {d.detail && <p className="mb-2 text-xs text-muted">{d.detail}</p>}
                              <ul className="space-y-1">
                                {d.tasks.map((t) => (
                                  <li key={t.id} className="flex items-start gap-2 text-sm">
                                    <input type="checkbox" checked={!!t.done} disabled={progress.isPending}
                                      onChange={(e) => toggleTask(t.id, e.target.checked)}
                                      className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--brand))]" aria-label={t.label} />
                                    <span className={t.done ? 'text-muted line-through' : ''}>{t.label}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {/* milestones */}
            {plan.milestones?.length > 0 && (
              <Card>
                <CardHeader title="Milestones" subtitle="Measurable goals + reassessment" />
                <CardBody>
                  <ul className="space-y-2">
                    {plan.milestones.map((m) => (
                      <li key={m.id} className="flex items-start gap-2 text-sm">
                        <input type="checkbox" checked={!!m.done} disabled={progress.isPending}
                          onChange={(e) => toggleMs(m.id, e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--brand))]" aria-label={m.label} />
                        <span className={m.done ? 'text-muted line-through' : ''}>
                          {m.label} <span className="text-xs text-muted">· by day {m.atDay + 1}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            )}

            {plan.nextSteps && (
              <Card>
                <CardHeader title="What's next" subtitle="After you finish" />
                <CardBody><p className="text-sm text-muted">{plan.nextSteps}</p></CardBody>
              </Card>
            )}

            <PlanCustomizeModal
              open={modal === 'customize'} onClose={() => setModal(null)} submitting={customize.isPending}
              onSubmit={(c) => customize.mutate(c, { onSuccess: () => setModal(null) })}
              initial={plan.constraints ?? {}} tags={availableTags} title="Customize your plan"
            />
          </div>
        );
      }}
    </QueryBoundary>
  );
}

function labelGoal(g) {
  return { general: 'General', interview: 'Interview', competitive: 'Competitive', contest: 'Contest' }[g] ?? g;
}
