import { test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Mock the data hook so we can render the tab with fixed analytics (no network/query).
vi.mock('../src/lib/hooks/usePlatformData.js', () => ({
  usePlatformTopics: () => ({
    isLoading: false, isPending: false, isError: false, refetch: () => {},
    data: {
      topics: [
        { tag: 'array', problemsSolved: 120, confidence: 94 },
        { tag: 'dp', problemsSolved: 4, confidence: 33 },
      ],
      classification: { strong: ['array'], weak: ['dp'], untouched: ['segment-tree'] },
    },
  }),
}));

import TopicsTab from '../src/components/analytics/leetcode/TopicsTab.jsx';

test('renders topic confidence rows and classification groups', () => {
  render(<TopicsTab platform="leetcode" />);
  expect(screen.getAllByRole('meter').length).toBe(2);        // one bar per solved topic
  expect(screen.getAllByText('array').length).toBeGreaterThanOrEqual(1); // bar + strong group
  expect(screen.getByText('Strong')).toBeInTheDocument();
  expect(screen.getByText('Untouched')).toBeInTheDocument();
});
