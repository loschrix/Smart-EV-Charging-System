import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '@/App';
import { createQueryClient } from '@/lib/queries';
// Loaded up front, so the time of a lazy import never counts against a test's timeout.
import '@/pages/charging-page';
import '@/pages/energy-page';
import '@/pages/reservations-page';

export interface Reply {
  status?: number;
  body: unknown;
}

type Handler = (request: { body: unknown; url: string }) => Reply | Promise<Reply>;

/** Keys look like "GET /api/chargers". The query string is ignored when matching. */
export type Handlers = Record<string, Handler>;

export const ok = (data: unknown, status = 200): Reply => ({ status, body: { data } });
export const fail = (status: number, code: string): Reply => ({
  status,
  body: { error: { code, message: code } },
});
export const never = () => new Promise<Reply>(() => undefined);

/** Renders the real app and replaces only the network. */
export function renderApp(path: string, handlers: Handlers) {
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const { pathname } = new URL(url, 'http://localhost');
    const handler = handlers[`${init.method ?? 'GET'} ${pathname}`];
    if (!handler) throw new TypeError('Failed to fetch');
    const reply = await handler({
      url,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 });
  });
  vi.stubGlobal('fetch', fetchMock);

  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return fetchMock;
}
