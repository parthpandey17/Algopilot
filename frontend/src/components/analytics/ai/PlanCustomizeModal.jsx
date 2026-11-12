import { useState } from 'react';
import Modal from '../../ui/Modal.jsx';
import Button from '../../ui/Button.jsx';
import Field, { Input } from '../../ui/Field.jsx';

// Constraints form for generating / customizing a plan. Every field has a sensible
// default, so a user can generate an initial plan without touching anything. Prioritize
// and exclude are per-tag toggles drawn from the user's own analyzed tags.
const DURATIONS = [7, 15, 30, 60];
const GOALS = [
  ['general', 'General improvement'],
  ['interview', 'Coding interviews'],
  ['competitive', 'Competitive (rating)'],
  ['contest', 'Contest prep'],
];
const STYLES = [
  ['balanced', 'Balanced'],
  ['theory-first', 'Theory first'],
  ['practice-first', 'Practice first'],
];

const selectCls = 'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-brand';

export default function PlanCustomizeModal({ open, onClose, onSubmit, submitting, initial = {}, tags = [], title = 'Create your plan' }) {
  const [goal, setGoal] = useState(initial.goal ?? 'general');
  const [durationDays, setDurationDays] = useState(initial.durationDays ?? 30);
  const [dailyMinutes, setDailyMinutes] = useState(initial.dailyMinutes ?? 60);
  const [learningStyle, setLearningStyle] = useState(initial.learningStyle ?? 'balanced');
  const [language, setLanguage] = useState(initial.language ?? '');
  const [prioritize, setPrioritize] = useState(new Set(initial.prioritizeTags ?? []));
  const [exclude, setExclude] = useState(new Set(initial.excludeTags ?? []));

  const toggle = (setter, other, tag) => {
    setter((prev) => {
      const next = new Set(prev);
      next.has(tag) ? next.delete(tag) : next.add(tag);
      return next;
    });
    other((prev) => { if (!prev.has(tag)) return prev; const n = new Set(prev); n.delete(tag); return n; });
  };

  const submit = (e) => {
    e.preventDefault();
    onSubmit({
      goal,
      durationDays: Number(durationDays),
      dailyMinutes: Number(dailyMinutes),
      learningStyle,
      language: language.trim() || null,
      prioritizeTags: [...prioritize],
      excludeTags: [...exclude],
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Goal" id="goal">
          <select id="goal" className={selectCls} value={goal} onChange={(e) => setGoal(e.target.value)}>
            {GOALS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Duration" id="duration">
            <select id="duration" className={selectCls} value={durationDays} onChange={(e) => setDurationDays(e.target.value)}>
              {DURATIONS.map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </Field>
          <Field label="Minutes / day" id="daily" hint="15–600">
            <Input id="daily" type="number" min={15} max={600} step={5} value={dailyMinutes} onChange={(e) => setDailyMinutes(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Learning style" id="style">
            <select id="style" className={selectCls} value={learningStyle} onChange={(e) => setLearningStyle(e.target.value)}>
              {STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Language (optional)" id="lang">
            <Input id="lang" placeholder="e.g. C++" value={language} onChange={(e) => setLanguage(e.target.value)} />
          </Field>
        </div>

        {tags.length > 0 && (
          <div>
            <p className="mb-1.5 text-sm font-medium">Fine-tune topics (optional)</p>
            <p className="mb-2 text-xs text-muted">Tap once to prioritise, again under “exclude”. Weak areas are detected automatically.</p>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => {
                const p = prioritize.has(t); const x = exclude.has(t);
                return (
                  <span key={t} className="inline-flex overflow-hidden rounded-md border border-line text-[11px]">
                    <button type="button" onClick={() => toggle(setPrioritize, setExclude, t)}
                      className={`px-2 py-1 ${p ? 'bg-brand text-white' : 'bg-panel text-muted hover:bg-subtle'}`} aria-pressed={p}>
                      {t}
                    </button>
                    <button type="button" onClick={() => toggle(setExclude, setPrioritize, t)}
                      className={`border-l border-line px-1.5 py-1 ${x ? 'bg-weak text-white' : 'bg-panel text-muted hover:bg-subtle'}`} aria-label={`exclude ${t}`} title="Exclude">
                      ✕
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={submitting}>{title.startsWith('Create') ? 'Generate plan' : 'Update plan'}</Button>
        </div>
      </form>
    </Modal>
  );
}
