import { z } from 'zod';
/**
 * Luật kiểm form Lead ở trình duyệt, cùng luật với BFF `leads-public` (Req 5.14). BFF và Core_API kiểm lại; luật ở đây chỉ để
 * báo lỗi sớm bằng tiếng Việt cạnh trường. Thông điệp theo thiết kế (car-dealership-design/assets/public.js).
 */
export type LeadKind = 'consultation' | 'test-drive' | 'showroom-contact';
export const LEAD_KIND_LABELS: Record<LeadKind, string> = {
  consultation: 'Yêu cầu tư vấn',
  'test-drive': 'Đăng ký lái thử',
  'showroom-contact': 'Liên hệ showroom',
};
export const MESSAGES = {
  fullName: 'Họ tên phải dài 2–100 ký tự.',
  phone: 'Số điện thoại chưa đúng định dạng Việt Nam (vd: 0901 234 567).',
  email: 'Email chưa đúng định dạng.',
  consent: 'Bạn cần đồng ý xử lý dữ liệu cá nhân để gửi yêu cầu.',
  carModelId: 'Chọn mẫu xe muốn lái thử.',
  showroomId: 'Chọn showroom.',
  preferredAt: 'Chọn thời điểm cách hiện tại ít nhất 24 giờ, trong vòng 60 ngày và trong giờ mở cửa.',
  message: 'Nội dung dài 10–1000 ký tự.',
  messageMax: 'Nội dung dài tối đa 1000 ký tự.',
} as const;
/** Chuẩn hóa SĐT VN (Normalized_Phone), cùng luật với Core_API/BFF; test bằng `packages/contracts/test-vectors/phone.json`. */
export function normalizePhone(input: string): string | null {
  const match = /^(?:\+84|84|0)([0-9]{9})$/.exec(input.replace(/[ .-]/g, ''));
  return match ? `+84${match[1]}` : null;
}
/** Giá trị `datetime-local` (`2026-12-02T10:00`) hiểu là giờ Việt Nam → ISO 8601 có `+07:00` (Req 5.17). */
export function toVietnamIso(local: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?$/.exec(local);
  return m ? `${m[1]}T${m[2]}:00+07:00` : null;
}
export interface OpeningDay {
  day: string;
  closed: boolean;
  open?: string;
  close?: string;
}
const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
/**
 * Thời điểm lái thử hợp lệ: từ 24 giờ đến 60 ngày sau `now`, và (nếu biết giờ mở cửa) nằm trong giờ mở cửa của ngày đó
 * theo giờ Việt Nam (UTC+7 cố định), gồm cả hai biên. Core_API kiểm lại.
 */
export function isPreferredAtAllowed(iso: string, now: Date, hours?: readonly OpeningDay[]): boolean {
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return false;
  const diff = at - now.getTime();
  if (diff < 24 * 3600_000 || diff > 60 * 86400_000) return false;
  if (!hours || hours.length === 0) return true;
  const local = new Date(at + 7 * 3600_000);
  const entry = hours.find((h) => h.day.toLowerCase() === DAY_KEYS[local.getUTCDay()]);
  if (!entry || entry.closed || !entry.open || !entry.close) return false;
  const hhmm = `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`;
  return hhmm >= entry.open && hhmm <= entry.close;
}
export interface LeadFormValues {
  fullName: string;
  phone: string;
  email: string;
  consent: boolean;
  website: string;
  carModelId: string;
  showroomId: string;
  preferredAt: string;
  message: string;
}
export const EMPTY_VALUES: LeadFormValues = {
  fullName: '',
  phone: '',
  email: '',
  consent: false,
  website: '',
  carModelId: '',
  showroomId: '',
  preferredAt: '',
  message: '',
};
export type FieldErrors = Partial<Record<keyof LeadFormValues, string>>;
const base = z.object({
  fullName: z.string().trim().min(2, MESSAGES.fullName).max(100, MESSAGES.fullName),
  phone: z.string().refine((v) => normalizePhone(v) !== null, MESSAGES.phone),
  email: z
    .string()
    .trim()
    .max(254, MESSAGES.email)
    .refine((v) => v === '' || z.email().safeParse(v).success, MESSAGES.email),
  consent: z.literal(true, { error: MESSAGES.consent }),
});
/**
 * Kiểm giá trị form theo loại. Trả lỗi theo trường (rỗng = hợp lệ). `context` cho phép kiểm thời điểm lái thử theo đồng hồ
 * và giờ mở cửa của showroom đã chọn.
 */
export function validateLead(
  kind: LeadKind,
  values: LeadFormValues,
  context: { now: Date; openingHours?: readonly OpeningDay[] },
): FieldErrors {
  const errors: FieldErrors = {};
  const result = base.safeParse(values);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof LeadFormValues;
      errors[key] ??= issue.message;
    }
  }
  const message = values.message.trim();
  if (kind === 'showroom-contact') {
    if (message.length < 10 || message.length > 1000) errors.message = MESSAGES.message;
    if (!values.showroomId) errors.showroomId = MESSAGES.showroomId;
  } else if (message.length > 1000) {
    errors.message = MESSAGES.messageMax;
  }
  if (kind === 'test-drive') {
    if (!values.carModelId) errors.carModelId = MESSAGES.carModelId;
    if (!values.showroomId) errors.showroomId = MESSAGES.showroomId;
    const iso = toVietnamIso(values.preferredAt);
    if (!iso || !isPreferredAtAllowed(iso, context.now, context.openingHours)) errors.preferredAt = MESSAGES.preferredAt;
  }
  return errors;
}
/** Body gửi BFF `POST /api/public/leads/{kind}`: chỉ trường của loại đó, chuỗi rỗng bỏ đi. */
export function toRequestBody(kind: LeadKind, values: LeadFormValues): Record<string, unknown> {
  const body: Record<string, unknown> = {
    fullName: values.fullName.trim(),
    phone: values.phone,
    consent: values.consent,
  };
  if (values.email.trim()) body.email = values.email.trim();
  if (values.message.trim()) body.message = values.message.trim();
  if (values.website) body.website = values.website;
  if (kind !== 'showroom-contact' && values.carModelId) body.carModelId = values.carModelId;
  if (kind !== 'consultation' && values.showroomId) body.showroomId = values.showroomId;
  if (kind === 'test-drive') {
    const iso = toVietnamIso(values.preferredAt);
    if (iso) body.preferredAt = iso;
  }
  return body;
}
export type SubmitOutcome =
  | { kind: 'ok'; referenceCode: string }
  | { kind: 'invalid'; errors: FieldErrors }
  | { kind: 'rate-limited'; retryAfterSeconds?: number }
  | { kind: 'error' };
const KNOWN_FIELDS = new Set(Object.keys(EMPTY_VALUES));
/** Gửi Lead tới BFF (cùng origin qua rewrite `/api/*`). Timeout 15 s; ProblemDetails `errors.{field}` → lỗi trường. */
export async function submitLead(
  kind: LeadKind,
  body: Record<string, unknown>,
  fetchImpl: typeof fetch = fetch,
): Promise<SubmitOutcome> {
  let response: Response;
  try {
    response = await fetchImpl(`/api/public/leads/${kind}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { kind: 'error' };
  }
  const json = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (response.ok && typeof json?.referenceCode === 'string') {
    return { kind: 'ok', referenceCode: json.referenceCode };
  }
  if (response.status === 429) {
    const retry = Number(response.headers.get('retry-after'));
    return { kind: 'rate-limited', retryAfterSeconds: Number.isFinite(retry) && retry > 0 ? retry : undefined };
  }
  if (response.status === 400 && json && typeof json.errors === 'object' && json.errors !== null) {
    const errors: FieldErrors = {};
    for (const [field, value] of Object.entries(json.errors as Record<string, unknown>)) {
      if (!KNOWN_FIELDS.has(field)) continue;
      const text = Array.isArray(value) ? value.find((v) => typeof v === 'string') : value;
      if (typeof text === 'string') errors[field as keyof LeadFormValues] = text;
    }
    if (Object.keys(errors).length > 0) return { kind: 'invalid', errors };
  }
  return { kind: 'error' };
}
