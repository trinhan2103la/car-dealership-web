import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { server } from './server';

const ORIGIN = 'http://localhost';
const realFetch = globalThis.fetch;

/**
 * Node `fetch` không nhận URL tương đối (Admin_Portal gọi `/api/...` cùng origin). Gắn origin giả để MSW bắt được.
 * Gọi `installMsw()` ở đầu file test luồng.
 */
export function installMsw() {
  beforeAll(() => {
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      realFetch(typeof input === 'string' && input.startsWith('/') ? `${ORIGIN}${input}` : input, init),
    );
    server.listen({ onUnhandledFrame: 'error' });
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => {
    server.close();
    vi.unstubAllGlobals();
  });
}

export const adminUser = (permissions: string[], email = 'admin@example.com') => ({
  userId: '3a24dae8-7470-e39f-668f-b851ada88e32',
  email,
  roles: [],
  permissions,
});