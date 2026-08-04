import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import WeakAreaCard from '../src/components/analytics/shared/WeakAreaCard.jsx';

test('shows rank, tag, detector chips (as labels) and metric rows', () => {
  render(
    <WeakAreaCard
      item={{ tag: 'graphs', weaknessRank: 1, confidence: 37, detectors: ['CD2', 'CD7'] }}
      metricRows={[{ label: 'Solved', value: 2 }, { label: 'Accuracy', value: '25%' }]}
    />,
  );
  expect(screen.getByText('graphs')).toBeInTheDocument();
  expect(screen.getByText('1')).toBeInTheDocument();
  expect(screen.getByText('Low accuracy')).toBeInTheDocument();    // CD2 -> label
  expect(screen.getByText('Difficulty-stalled')).toBeInTheDocument(); // CD7 -> label
  expect(screen.getByText('25%')).toBeInTheDocument();
});
