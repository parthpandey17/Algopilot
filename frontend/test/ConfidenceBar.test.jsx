import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ConfidenceBar from '../src/components/ui/ConfidenceBar.jsx';

test('is an accessible meter with the value and label', () => {
  render(<ConfidenceBar label="graphs" value={42} />);
  const meter = screen.getByRole('meter', { name: /graphs: 42/i });
  expect(meter).toHaveAttribute('aria-valuenow', '42');
  expect(screen.getByText('graphs')).toBeInTheDocument();
});
