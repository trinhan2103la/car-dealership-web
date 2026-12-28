'use client';
import Link from 'next/link';
import { useId, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@car-dealership/ui/components/button';
import {
  EMPTY_VALUES,
  submitLead,
  toRequestBody,
  validateLead,
  type FieldErrors,
  type LeadFormValues,
  type LeadKind,
  type OpeningDay,
} from '@/lib/leads/lead-schema';
export interface LeadCarOption {
  id: string;
  name: string;
}
export interface LeadShowroomOption {
  id: string;
  name: string;
  openingHours: OpeningDay[];
}
export interface LeadFormProps {
  kind: LeadKind;
  cars?: readonly LeadCarOption[];
  showrooms?: readonly LeadShowroomOption[];
  initial?: Partial<LeadFormValues>;
  /** Cho test: đồng hồ và fetch. */
  now?: () => Date;
  fetchImpl?: typeof fetch;
  onCancel?: () => void;
}
const inputClass =
  'h-10 w-full rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive';
/**
 * Form Lead dùng chung cho 3 loại (Req 5.3, 5.9, 5.11, 5.14–5.16): lỗi tiếng Việt cạnh trường qua `aria-describedby`, ô đồng ý
 * mặc định chưa tích, honeypot `website` ẩn khỏi người dùng và trình đọc màn hình, nút gửi khóa khi đang chờ, giữ nguyên dữ
 * liệu khi lỗi, thành công hiện mã tham chiếu. Gửi từ trình duyệt qua rewrite `/api/*` để BFF giới hạn theo IP của khách.
 */
export function LeadForm({
  kind,
  cars = [],
  showrooms = [],
  initial,
  now = () => new Date(),
  fetchImpl,
  onCancel,
}: LeadFormProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<LeadFormValues>({
    ...EMPTY_VALUES,
    ...initial,
    consent: false,
    website: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [referenceCode, setReferenceCode] = useState<string | null>(null);
  const set = <K extends keyof LeadFormValues>(
    key: K,
    value: LeadFormValues[K],
  ) => setValues((v) => ({ ...v, [key]: value }));
  const showroom = showrooms.find((s) => s.id === values.showroomId);
  const focusFirstError = (found: FieldErrors) => {
    const first = Object.keys(found)[0];
    if (first)
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const found = validateLead(kind, values, {
      now: now(),
      openingHours: showroom?.openingHours,
    });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setAlert(
        `Vui lòng kiểm tra lại ${Object.keys(found).length} trường. Dữ liệu bạn đã nhập vẫn được giữ nguyên.`,
      );
      focusFirstError(found);
      return;
    }
    setAlert(null);
    setPending(true);
    const outcome = await submitLead(
      kind,
      toRequestBody(kind, values),
      fetchImpl,
    );
    setPending(false);
    switch (outcome.kind) {
      case 'ok':
        setReferenceCode(outcome.referenceCode);
        return;
      case 'invalid':
        setErrors(outcome.errors);
        setAlert(
          'Vui lòng kiểm tra lại các trường được đánh dấu. Dữ liệu bạn đã nhập vẫn được giữ nguyên.',
        );
        focusFirstError(outcome.errors);
        return;
      case 'rate-limited':
        setAlert(
          `Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau${outcome.retryAfterSeconds ? ` ${Math.ceil(outcome.retryAfterSeconds / 60)} phút` : ''}.`,
        );
        return;
      default:
        setAlert(
          'Chưa gửi được yêu cầu do lỗi kết nối. Dữ liệu vẫn được giữ nguyên, vui lòng thử lại.',
        );
    }
  }
  if (referenceCode) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 py-6 text-center"
      >
        <CheckCircle2 aria-hidden="true" className="size-12 text-primary" />
        <h3 className="text-xl font-semibold">Đã ghi nhận yêu cầu</h3>
        <p className="max-w-sm text-sm text-muted-foreground">
          Nhân viên sẽ liên hệ với bạn sớm nhất. Vui lòng giữ mã tham chiếu bên
          dưới.
        </p>
        <p className="rounded-md border border-dashed px-4 py-2 font-mono text-lg font-bold tabular-nums">
          {referenceCode}
        </p>
        {onCancel ? (
          <Button type="button" onClick={onCancel}>
            Đóng
          </Button>
        ) : null}
      </div>
    );
  }
  const field = (
    name: keyof LeadFormValues,
    label: ReactNode,
    control: (props: ControlProps) => ReactNode,
    hint?: string,
  ) => {
    const controlId = `${id}-${name}`;
    const errorId = `${controlId}-error`;
    const hintId = `${controlId}-hint`;
    const describedBy =
      [errors[name] ? errorId : null, hint ? hintId : null]
        .filter(Boolean)
        .join(' ') || undefined;
    return (
      <div className="grid gap-1.5">
        <label htmlFor={controlId} className="text-sm font-medium">
          {label}
        </label>
        {control({
          id: controlId,
          name,
          'aria-invalid': errors[name] ? true : undefined,
          'aria-describedby': describedBy,
        })}
        {hint ? (
          <span id={hintId} className="text-xs text-muted-foreground">
            {hint}
          </span>
        ) : null}
        {errors[name] ? (
          <span id={errorId} className="text-sm text-destructive">
            {errors[name]}
          </span>
        ) : null}
      </div>
    );
  };
  const required = (text: string) => (
    <>
      {text}
      <span aria-hidden="true" className="text-destructive">
        {' '}
        *
      </span>
    </>
  );
  const text = (
    key: 'fullName' | 'phone' | 'email',
    extra: React.InputHTMLAttributes<HTMLInputElement>,
  ) =>
    function TextControl(p: ControlProps) {
      return (
        <input
          {...p}
          {...extra}
          className={inputClass}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
        />
      );
    };
  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      className="grid gap-4"
      aria-busy={pending}
    >
      {alert ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {alert}
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {field(
          'fullName',
          required('Họ tên'),
          text('fullName', {
            autoComplete: 'name',
            placeholder: 'Nguyễn Văn A',
            required: true,
          }),
        )}
        {field(
          'phone',
          required('Số điện thoại'),
          text('phone', {
            autoComplete: 'tel',
            inputMode: 'tel',
            placeholder: '0901 234 567',
            required: true,
          }),
        )}
      </div>
      {field(
        'email',
        <>
          Email{' '}
          <span className="text-xs text-muted-foreground">
            (không bắt buộc)
          </span>
        </>,
        text('email', {
          type: 'email',
          autoComplete: 'email',
          placeholder: 'ban@example.com',
        }),
      )}
      {kind !== 'showroom-contact'
        ? field(
            'carModelId',
            kind === 'test-drive' ? required('Mẫu xe') : 'Mẫu xe quan tâm',
            (p) => (
              <select
                {...p}
                className={inputClass}
                value={values.carModelId}
                onChange={(e) => set('carModelId', e.target.value)}
              >
                <option value="">
                  {kind === 'test-drive'
                    ? 'Chọn mẫu xe'
                    : 'Chưa xác định (tư vấn chung)'}
                </option>
                {cars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ),
          )
        : null}
      {kind !== 'consultation'
        ? field('showroomId', required('Showroom'), (p) => (
            <select
              {...p}
              className={inputClass}
              value={values.showroomId}
              onChange={(e) => set('showroomId', e.target.value)}
            >
              <option value="">Chọn showroom</option>
              {showrooms.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ))
        : null}
      {kind === 'test-drive'
        ? field(
            'preferredAt',
            required('Thời điểm mong muốn'),
            (p) => (
              <input
                {...p}
                type="datetime-local"
                className={inputClass}
                value={values.preferredAt}
                onChange={(e) => set('preferredAt', e.target.value)}
              />
            ),
            `Giờ Việt Nam, từ 24 giờ đến 60 ngày tới.${showroom ? ` Giờ mở cửa: ${hoursSummary(showroom.openingHours)}.` : ''}`,
          )
        : null}
      {field(
        'message',
        kind === 'showroom-contact' ? required('Nội dung') : 'Lời nhắn',
        (p) => (
          <textarea
            {...p}
            rows={4}
            className={`${inputClass} h-auto py-2`}
            placeholder={
              kind === 'showroom-contact'
                ? 'Bạn muốn hỏi điều gì? (10–1000 ký tự)'
                : 'Không bắt buộc'
            }
            value={values.message}
            onChange={(e) => set('message', e.target.value)}
          />
        ),
      )}
      {/* Honeypot: người dùng và trình đọc màn hình không thấy, không tab tới được; bot điền vào thì BFF ghi Spam. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
        data-testid="honeypot"
      >
        <label>
          Website
          <input
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(e) => set('website', e.target.value)}
          />
        </label>
      </div>
      <div className="grid gap-1.5">
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="consent"
            className="mt-1 size-4"
            checked={values.consent}
            onChange={(e) => set('consent', e.target.checked)}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={
              errors.consent ? `${id}-consent-error` : undefined
            }
          />
          <span>
            Tôi đồng ý để Car Dealership xử lý dữ liệu cá nhân nhằm liên hệ tư
            vấn.{' '}
            <Link href="/chinh-sach-quyen-rieng-tu" className="text-primary underline">
              Chính sách bảo mật
            </Link>
          </span>
        </label>
        {errors.consent ? (
          <span id={`${id}-consent-error`} className="text-sm text-destructive">
            {errors.consent}
          </span>
        ) : null}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Hủy
          </Button>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? 'Đang gửi…' : 'Gửi yêu cầu'}
        </Button>
      </div>
    </form>
  );
}
interface ControlProps {
  id: string;
  name: string;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}
const DAY_LABELS: Record<string, string> = {
  monday: 'T2',
  tuesday: 'T3',
  wednesday: 'T4',
  thursday: 'T5',
  friday: 'T6',
  saturday: 'T7',
  sunday: 'CN',
};
/** "T2 08:00–17:30, ..., CN nghỉ" để gợi ý giờ mở cửa. */
function hoursSummary(hours: readonly OpeningDay[]): string {
  return hours
    .map(
      (h) =>
        `${DAY_LABELS[h.day.toLowerCase()] ?? h.day} ${h.closed || !h.open ? 'nghỉ' : `${h.open}–${h.close}`}`,
    )
    .join(', ');
}
