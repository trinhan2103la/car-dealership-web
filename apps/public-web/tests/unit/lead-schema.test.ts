import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  EMPTY_VALUES,
  isPreferredAtAllowed,
  normalizePhone,
  submitLead,
  toRequestBody,
  toVietnamIso,
  validateLead,
  type LeadFormValues,
} from '@/lib/leads/lead-schema';
const vectors = JSON.parse(
  readFileSync(resolve(__dirname, '../../../../packages/contracts/test-vectors/phone.json'), 'utf8').replace(/^\uFEFF/, ''),
) as { valid: { input: string; normalized: string }[]; invalid: string[] };
// 2026-12-01 10:00 GMT+7 (thứ Ba).
const NOW = new Date('2026-12-01T03:00:00Z');
const HOURS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map((day) => ({ day, closed: false, open: '08:00', close: '17:30' }))
  .concat([{ day: 'sunday', closed: true, open: '', close: '' }]);
const values = (over: Partial<LeadFormValues> = {}): LeadFormValues => ({
  ...EMPTY_VALUES,
  fullName: 'Nguyễn An',
  phone: '0912 345 678',
  consent: true,
  ...over,
});
describe('normalizePhone (packages/contracts/test-vectors/phone.json)', () => {
  it.each(vectors.valid.map((v) => [v.input, v.normalized]))('%j → %s', (input, out) => expect(normalizePhone(input)).toBe(out));
  it.each(vectors.invalid.map((v) => [v]))('%j → null', (input) => expect(normalizePhone(input)).toBeNull());
});
describe('thời điểm lái thử', () => {
  it('datetime-local hiểu là giờ Việt Nam, gửi có +07:00', () => {
    expect(toVietnamIso('2026-12-02T10:00')).toBe('2026-12-02T10:00:00+07:00');
    expect(toVietnamIso('')).toBeNull();
  });
  it('từ 24 giờ đến 60 ngày, gồm biên', () => {
    expect(isPreferredAtAllowed('2026-12-02T10:00:00+07:00', NOW)).toBe(true);
    expect(isPreferredAtAllowed('2026-12-02T09:59:00+07:00', NOW)).toBe(false);
    expect(isPreferredAtAllowed('2027-01-30T10:00:00+07:00', NOW)).toBe(true);
    expect(isPreferredAtAllowed('2027-01-30T10:01:00+07:00', NOW)).toBe(false);
  });
  it('trong giờ mở cửa theo giờ Việt Nam, ngày nghỉ bị từ chối', () => {
    expect(isPreferredAtAllowed('2026-12-02T17:30:00+07:00', NOW, HOURS)).toBe(true);
    expect(isPreferredAtAllowed('2026-12-02T17:31:00+07:00', NOW, HOURS)).toBe(false);
    expect(isPreferredAtAllowed('2026-12-02T07:59:00+07:00', NOW, HOURS)).toBe(false);
    expect(isPreferredAtAllowed('2026-12-06T10:00:00+07:00', NOW, HOURS)).toBe(false); // Chủ nhật
  });
});
describe('validateLead', () => {
  it('liệt kê đủ lỗi trường bằng tiếng Việt', () => {
    const errors = validateLead('test-drive', values({ fullName: 'A', phone: '123', email: 'x', consent: false as never }), { now: NOW });
    expect(Object.keys(errors).sort()).toEqual(['carModelId', 'consent', 'email', 'fullName', 'phone', 'preferredAt', 'showroomId']);
  });
  it('liên hệ showroom cần nội dung 10–1000 ký tự', () => {
    const v = values({ showroomId: 's' });
    expect(validateLead('showroom-contact', { ...v, message: 'a'.repeat(9) }, { now: NOW }).message).toBeDefined();
    expect(validateLead('showroom-contact', { ...v, message: 'a'.repeat(10) }, { now: NOW })).toEqual({});
  });
});
describe('toRequestBody', () => {
  it('chỉ trường của loại đó, honeypot chỉ gửi khi có', () => {
    expect(toRequestBody('consultation', values({ showroomId: 's', preferredAt: '2026-12-02T10:00' }))).toEqual({
      fullName: 'Nguyễn An', phone: '0912 345 678', consent: true,
    });
    expect(toRequestBody('test-drive', values({ carModelId: 'c', showroomId: 's', preferredAt: '2026-12-02T10:00', website: 'x' }))).toEqual({
      fullName: 'Nguyễn An', phone: '0912 345 678', consent: true, website: 'x', carModelId: 'c', showroomId: 's',
      preferredAt: '2026-12-02T10:00:00+07:00',
    });
  });
});
describe('submitLead', () => {
  const reply = (status: number, body: unknown, headers: Record<string, string> = {}) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } }));
  it('201 → mã tham chiếu; gọi đúng endpoint', async () => {
    const f = reply(201, { referenceCode: 'LD-2612-ABC234' });
    expect(await submitLead('test-drive', { a: 1 }, f as never)).toEqual({ kind: 'ok', referenceCode: 'LD-2612-ABC234' });
    expect((f.mock.calls[0] as unknown[])[0]).toBe('/api/public/leads/test-drive');
  });
  it('400 ProblemDetails → lỗi theo trường đã biết', async () => {
    const f = reply(400, { status: 400, errors: { phone: ['Số điện thoại không hợp lệ.'], evil: ['x'] } });
    expect(await submitLead('consultation', {}, f as never)).toEqual({ kind: 'invalid', errors: { phone: 'Số điện thoại không hợp lệ.' } });
  });
  it('429 → rate-limited kèm Retry-After; 5xx và lỗi mạng → error', async () => {
    expect(await submitLead('consultation', {}, reply(429, {}, { 'retry-after': '120' }) as never)).toEqual({ kind: 'rate-limited', retryAfterSeconds: 120 });
    expect(await submitLead('consultation', {}, reply(502, {}) as never)).toEqual({ kind: 'error' });
    expect(await submitLead('consultation', {}, vi.fn(async () => { throw new TypeError('x'); }) as never)).toEqual({ kind: 'error' });
  });
});
