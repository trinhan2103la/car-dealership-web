import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { createUnauthorizedHandler } from './session';

describe('createUnauthorizedHandler', () => {
  it('chuyển về login với returnTo và expired=1, chỉ một lần', () => {
    const go = vi.fn();
    const h = createUnauthorizedHandler(
      new QueryClient(),
      () => ({ pathname: '/catalog/models', href: '/catalog/models?page=2' }),
      go,
    );
    h();
    h();
    expect(go).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenCalledWith('/login?returnTo=%2Fcatalog%2Fmodels%3Fpage%3D2&expired=1');
  });
  it('không làm gì khi đang ở /login', () => {
    const go = vi.fn();
    createUnauthorizedHandler(new QueryClient(), () => ({ pathname: '/login', href: '/login' }), go)();
    expect(go).not.toHaveBeenCalled();
  });
});