import { test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PlanCustomizeModal from '../src/components/analytics/ai/PlanCustomizeModal.jsx';

test('submits sensible defaults with no edits, and reflects tag prioritisation', () => {
  const onSubmit = vi.fn();
  render(<PlanCustomizeModal open onClose={() => {}} onSubmit={onSubmit} submitting={false} tags={['graphs', 'dp']} title="Create your plan" />);

  // prioritise one tag, then generate with everything else default
  fireEvent.click(screen.getByRole('button', { name: 'graphs' }));
  fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }));

  expect(onSubmit).toHaveBeenCalledTimes(1);
  const payload = onSubmit.mock.calls[0][0];
  expect(payload).toMatchObject({ goal: 'general', durationDays: 30, dailyMinutes: 60, learningStyle: 'balanced', language: null });
  expect(payload.prioritizeTags).toEqual(['graphs']);
  expect(payload.excludeTags).toEqual([]);
});
