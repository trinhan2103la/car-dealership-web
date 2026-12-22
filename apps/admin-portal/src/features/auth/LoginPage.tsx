import { Button } from '@car-dealership/ui/components/button';
import { Input } from '@car-dealership/ui/components/input';
import { Label } from '@car-dealership/ui/components/label';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Car, Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CarIllustration } from '@/components/CarIllustration';
import { ApiError } from '@/lib/api';
import { login, meQueryOptions } from '@/lib/auth';

type Field = 'email' | 'password';

function describe(error: unknown): {
  message: string;
  fields: Partial<Record<Field, string>>;
  tone: 'red' | 'amber';
} {
  if (!(error instanceof ApiError))
    return { message: 'Đăng nhập thất bại, vui lòng thử lại.', fields: {}, tone: 'red' };
  const { problem } = error;
  const fields: Partial<Record<Field, string>> = {};
  for (const key of ['email', 'password'] as const) {
    const msgs = problem.errors?.[key];
    if (msgs?.length) fields[key] = msgs.join(' ');
  }
  if (error.status === 429 && error.retryAfterSeconds) {
    return {
      message: `${problem.title} (thử lại sau ${error.retryAfterSeconds} giây)`,
      fields,
      tone: 'amber',
    };
  }
  return { message: problem.title, fields, tone: error.status === 429 ? 'amber' : 'red' };
}

const ALERT_TONE = {
  red: 'border-red-200 bg-red-50 text-red-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
} as const;

export function LoginPage({
  onSuccess,
  expired,
}: {
  onSuccess: () => void;
  expired?: boolean;
}) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const mutation = useMutation({
    mutationFn: () => login(email, password),
    onSuccess: async () => {
      // login() đã lưu access token trong bộ nhớ; nạp sẵn /me để trang chủ hiện ngay.
      await queryClient.fetchQuery(meQueryOptions);
      onSuccess();
    },
  });

  const { message, fields, tone } = mutation.isError
    ? describe(mutation.error)
    : { message: '', fields: {}, tone: 'red' as const };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <main className="grid min-h-svh grid-cols-1 bg-card lg:grid-cols-[1.1fr_1fr]">
      <section
        aria-hidden="true"
        className="hidden flex-col justify-between bg-[radial-gradient(900px_500px_at_20%_0%,#1d4ed8,transparent_60%)] bg-[var(--navy)] p-12 text-white lg:flex"
      >
        <div className="flex items-center gap-2.5 text-lg font-extrabold">
          <span className="grid size-[34px] place-items-center rounded-[10px] bg-primary">
            <Car className="size-5" />
          </span>
          Dealer Admin
        </div>
        <div>
          <div className="w-[min(440px,100%)] overflow-hidden rounded-[20px] shadow-[0_30px_60px_rgba(0,0,0,.4)]">
            <div className="aspect-[16/10]">
              <CarIllustration className="size-full" />
            </div>
          </div>
          <h2 className="mt-7 max-w-[420px] text-3xl font-extrabold leading-tight">
            Quản lý danh mục xe, lead và lịch lái thử trong một nơi.
          </h2>
          <p className="mt-2.5 text-slate-400">Phân quyền theo vai trò · Audit log đầy đủ · Số liệu có công thức rõ ràng.</p>
        </div>
        <small className="text-slate-500">© 2026 Car Dealership</small>
      </section>

      <section className="grid place-items-center bg-card px-5 py-8">
        <form noValidate onSubmit={submit} className="grid w-full max-w-[380px] gap-[18px]">
          <div>
            <h1 className="text-[26px] font-extrabold tracking-tight">Đăng nhập quản trị</h1>
            <p className="mt-1 text-sm text-muted-foreground">Dùng tài khoản được cấp để vào Admin Portal.</p>
          </div>

          {expired && (
            <div role="status" className="flex gap-3 rounded-[10px] border border-blue-200 bg-blue-50 px-3.5 py-3 text-sm text-blue-800">
              <Info className="mt-0.5 size-4 flex-none" aria-hidden />
              <div>Phiên đã hết hạn, vui lòng đăng nhập lại.</div>
            </div>
          )}

          <div
            role="alert"
            aria-live="polite"
            className={message ? `flex gap-3 rounded-[10px] border px-3.5 py-3 text-sm ${ALERT_TONE[tone]}` : 'min-h-0'}
          >
            {message && <AlertTriangle className="mt-0.5 size-4 flex-none" aria-hidden />}
            {message && <div>{message}</div>}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="ten@congty.vn"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={fields.email ? true : undefined}
              aria-describedby={fields.email ? 'email-error' : undefined}
              className="h-[42px] rounded-lg text-[15px]"
            />
            {fields.email && (
              <p id="email-error" className="text-[13px] font-medium text-destructive">
                {fields.email}
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="password" className="text-sm font-semibold">Mật khẩu</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={fields.password ? true : undefined}
                aria-describedby={fields.password ? 'password-error' : 'password-hint'}
                className="h-[42px] rounded-lg pr-11 text-[15px]"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1.5 top-1 size-8"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </Button>
            </div>
            {fields.password ? (
              <p id="password-error" className="text-[13px] font-medium text-destructive">
                {fields.password}
              </p>
            ) : (
              <span id="password-hint" className="text-[13px] text-muted-foreground">Tối thiểu 12 ký tự.</span>
            )}
          </div>

          <Button type="submit" disabled={mutation.isPending} className="h-12 rounded-[10px] text-[15px] font-semibold">
            {mutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Đang đăng nhập…
              </>
            ) : (
              'Đăng nhập'
            )}
          </Button>
        </form>
      </section>
    </main>
  );
}