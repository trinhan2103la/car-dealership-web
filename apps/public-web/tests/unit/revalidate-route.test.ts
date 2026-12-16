// @vitest-environment node
import { vi } from 'vitest';

const revalidateTag = vi.fn();
vi.mock('next/cache', () => ({ revalidateTag }));

const SECRET = 'e2e-revalidate-secret-0123456789abcdef0123456789';

async function call(body: unknown, secret: string | null = SECRET) {
  const { POST } = await import('@/app/api/revalidate/route');
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (secret !== null) headers['x-revalidate-secret'] = secret;
  return POST(new Request('http://localhost/api/revalidate', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }));
}

describe('POST /api/revalidate', () => {
  beforeEach(() => {
    revalidateTag.mockClear();
    process.env.REVALIDATE_SECRET = SECRET;
  });

  it('sai hoặc thiếu secret → 401, không revalidate', async () => {
    expect((await call({ tags: ['catalog'] }, 'sai')).status).toBe(401);
    expect((await call({ tags: ['catalog'] }, null)).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('chưa cấu hình secret ở server → 401 kể cả khi gửi chuỗi rỗng', async () => {
    delete process.env.REVALIDATE_SECRET;
    expect((await call({ tags: ['catalog'] }, '')).status).toBe(401);
  });

  it('đúng secret → 200, gọi revalidateTag(tag, "max") cho từng tag', async () => {
    const res = await call({ tags: ['catalog', 'showrooms', 'catalog'] });
    expect(res.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledTimes(2);
    expect(revalidateTag).toHaveBeenCalledWith('catalog', 'max');
    expect(revalidateTag).toHaveBeenCalledWith('showrooms', 'max');
  });

  it('tag lạ, body sai hoặc không phải JSON → 400', async () => {
    expect((await call({ tags: ['evil'] })).status).toBe(400);
    expect((await call({ tags: [] })).status).toBe(400);
    expect((await call({})).status).toBe(400);
    expect((await call('không phải json')).status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});