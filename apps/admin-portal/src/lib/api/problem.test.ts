import { describe, expect, it } from 'vitest';
import { ApiError, toApiError } from '../api-error';
import { errorMessage, failedRules, fieldErrors } from './problem';
import { withQuery } from './client';

const res = (status: number, body?: unknown, raw?: string) =>
  new Response(raw ?? (body === undefined ? '' : JSON.stringify(body)), { status });

describe('toApiError + kind', () => {
  const cases: [number, string][] = [
    [400, 'validation'], [401, 'unauthorized'], [403, 'forbidden'], [404, 'notFound'],
    [409, 'conflict'], [422, 'rules'], [429, 'rateLimited'], [500, 'server'], [503, 'server'],
  ];
  it.each(cases)('status %i → %s', async (status, kind) => {
    const err = await toApiError(res(status, { title: 'x', status }));
    expect(err.kind).toBe(kind);
  });
  it('lỗi mạng (status 0) → network', () => {
    expect(new ApiError({ title: 'x', status: 0 }).kind).toBe('network');
  });
  it('body rỗng và body không phải JSON vẫn ra ApiError có status', async () => {
    expect((await toApiError(res(500))).status).toBe(500);
    expect((await toApiError(res(502, undefined, '<html>'))).kind).toBe('server');
  });
});

describe('helpers', () => {
  it('fieldErrors nối thông báo theo trường', async () => {
    const err = await toApiError(res(400, { title: 't', status: 400, errors: { name: ['a', 'b'], slug: [] } }));
    expect(fieldErrors(err)).toEqual({ name: 'a b' });
    expect(fieldErrors(new Error('x'))).toEqual({});
  });
  it('failedRules chỉ giữ quy tắc không đạt của 422', async () => {
    const rules = [
      { code: 'A', passed: true, message: 'ok' },
      { code: 'B', passed: false, message: 'thiếu ảnh' },
    ];
    const err = await toApiError(res(422, { title: 't', status: 422, rules }));
    expect(failedRules(err)).toEqual([rules[1]]);
    expect(failedRules(await toApiError(res(409, { title: 't', status: 409, rules })))).toEqual([]);
  });
  it('errorMessage ưu tiên detail', async () => {
    expect(errorMessage(await toApiError(res(409, { title: 'T', status: 409, detail: 'D' })))).toBe('D');
    expect(errorMessage(await toApiError(res(409, { title: 'T', status: 409 })))).toBe('T');
    expect(errorMessage('lạ')).toMatch(/lỗi/i);
  });
  it('withQuery bỏ giá trị rỗng', () => {
    expect(withQuery('/a', { q: '', page: 2, x: undefined, ok: false })).toBe('/a?page=2&ok=false');
    expect(withQuery('/a', {})).toBe('/a');
  });
});