// @vitest-environment node
import { NextRequest } from 'next/server';
import { vi } from 'vitest';
import { proxy } from '@/proxy';

const ORIGINAL_FETCH = globalThis.fetch;

function mockBff(body: unknown, ok = true) {
  globalThis.fetch = vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 404 })) as typeof fetch;
}

describe('proxy: Slug cũ → 301 một bước', () => {
  beforeEach(() => {
    process.env.BFF_INTERNAL_URL = 'http://bff.test';
  });
  afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
  });

  it('có redirect → 301 tới Slug hiện tại, giữ nguyên query string', async () => {
    mockBff({ redirect: '/xe/toyota/vios-moi' });
    const res = await proxy(new NextRequest('http://localhost:3001/xe/toyota/vios-cu?utm=a&x=1'));
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('http://localhost:3001/xe/toyota/vios-moi?utm=a&x=1');
  });

  it('Slug hiện tại (có carModel) hoặc không tồn tại → cho đi tiếp, không redirect', async () => {
    mockBff({ carModel: {} });
    expect((await proxy(new NextRequest('http://localhost:3001/xe/toyota/vios'))).headers.get('location')).toBeNull();
    mockBff({}, false);
    expect((await proxy(new NextRequest('http://localhost:3001/xe/toyota/khong-co'))).headers.get('location')).toBeNull();
  });

  it('đường redirect không hợp lệ (ra ngoài) bị bỏ qua', async () => {
    mockBff({ redirect: 'https://evil.example/' });
    expect((await proxy(new NextRequest('http://localhost:3001/xe/toyota/vios-cu'))).headers.get('location')).toBeNull();
  });

  it('BFF lỗi mạng → cho đi tiếp', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new Error('network');
    }) as typeof fetch;
    expect((await proxy(new NextRequest('http://localhost:3001/xe/toyota/vios-cu'))).headers.get('location')).toBeNull();
  });
});