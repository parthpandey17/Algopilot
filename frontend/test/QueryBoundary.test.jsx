import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import QueryBoundary from '../src/components/states/QueryBoundary.jsx';

const q = (over) => ({ isLoading: false, isPending: false, isError: false, data: undefined, refetch: () => {}, ...over });

test('renders loading skeletons while pending', () => {
  const { container } = render(<QueryBoundary query={q({ isLoading: true })}>{() => <div>data</div>}</QueryBoundary>);
  expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
});

test('renders the error state with a retry on error', () => {
  render(<QueryBoundary query={q({ isError: true, error: { message: 'boom' } })}>{() => <div>data</div>}</QueryBoundary>);
  expect(screen.getByText(/didn.t load/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
});

test('renders the empty state when isEmpty matches', () => {
  render(<QueryBoundary query={q({ data: [] })} isEmpty={(d) => d.length === 0}>{() => <div>data</div>}</QueryBoundary>);
  expect(screen.getByText(/nothing here yet/i)).toBeInTheDocument();
});

test('renders insufficient-data state when isInsufficient matches', () => {
  render(<QueryBoundary query={q({ data: { series: [1] } })} isInsufficient={(d) => d.series.length < 2}>{() => <div>data</div>}</QueryBoundary>);
  expect(screen.getByText(/not enough data/i)).toBeInTheDocument();
});

test('renders children with data on success', () => {
  render(<QueryBoundary query={q({ data: { ok: true } })}>{(d) => <div>loaded:{String(d.ok)}</div>}</QueryBoundary>);
  expect(screen.getByText(/loaded:true/)).toBeInTheDocument();
});
