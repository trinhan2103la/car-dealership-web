import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { revalidateSecret } from '@/lib/server-env';

/**
 * BFF gọi route này sau mỗi mutation thành công (ADR-010). Chỉ các tag nội bộ được phép; secret so sánh hằng thời gian.
 * Rewrite `/api/*` → BFF trong `next.config.ts` là `afterFiles` nên không che route này (có test).
 */
export const ALLOWED_TAGS = ['settings', 'showrooms', 'catalog'] as const;

function secretMatches(provided: string | null, expected: string): boolean {
  if (provided === null) {
    return false;
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const expected = revalidateSecret();
  if (!expected || !secretMatches(request.headers.get('x-revalidate-secret'), expected)) {
    return NextResponse.json({ code: 'Unauthenticated' }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ code: 'Validation' }, { status: 400 });
  }
  const tags = (body as { tags?: unknown } | null)?.tags;
  if (
    !Array.isArray(tags) ||
    tags.length === 0 ||
    tags.length > ALLOWED_TAGS.length ||
    !tags.every((t): t is (typeof ALLOWED_TAGS)[number] => (ALLOWED_TAGS as readonly unknown[]).includes(t))
  ) {
    return NextResponse.json({ code: 'Validation' }, { status: 400 });
  }
  for (const tag of new Set(tags)) {
    // 'max': người xem vẫn nhận bản cũ trong lúc làm mới nền (stale-while-revalidate), không bị chặn.
    revalidateTag(tag, 'max');
  }
  return NextResponse.json({ revalidated: true, tags });
}