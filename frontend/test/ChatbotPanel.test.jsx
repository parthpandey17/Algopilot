import { test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ChatbotPanel from '../src/components/analytics/ai/ChatbotPanel.jsx';

const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

beforeEach(() => { vi.restoreAllMocks(); });

function renderWithQuery(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

test('empty conversation shows the mentor intro + suggested starters + input', async () => {
  global.fetch = vi.fn(async () => res(200, { data: { messages: [] } }));
  renderWithQuery(<ChatbotPanel platform="codeforces" />);

  expect(await screen.findByText('What are my weakest topics?')).toBeInTheDocument();
  expect(screen.getByText(/Your AlgoPilot mentor/)).toBeInTheDocument();
  expect(screen.getByPlaceholderText(/Ask your mentor/)).toBeInTheDocument();
});
