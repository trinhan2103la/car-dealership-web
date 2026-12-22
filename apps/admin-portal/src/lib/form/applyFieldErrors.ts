import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/api-error';

/** Server trả khóa dạng `Name`, `name`, hoặc `Variants[0].Price`; form dùng camelCase và `variants.0.price`. */
export function normalizeFieldKey(key: string): string {
  return key
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .map((part) => part.charAt(0).toLowerCase() + part.slice(1))
    .join('.');
}

/**
 * Đổ lỗi theo trường của ProblemDetails (400, 409 trùng có `field`) vào react-hook-form.
 * Trả về thông báo chung cho phần không gán được vào trường nào (để hiện ở đầu form), hoặc `undefined`.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields?: readonly string[],
): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  const { problem } = error;
  const known = (k: string) => !knownFields || knownFields.includes(k.split(/[.[]/)[0]!);
  let applied = 0;

  for (const [key, messages] of Object.entries(problem.errors ?? {})) {
    const name = normalizeFieldKey(key);
    if (known(name) && messages.length) {
      setError(name as Path<T>, { type: 'server', message: messages.join(' ') });
      applied++;
    }
  }
  if (error.status === 409 && problem.field && known(problem.field)) {
    setError(problem.field as Path<T>, { type: 'server', message: problem.detail ?? problem.title });
    applied++;
  }
  return applied > 0 ? undefined : (problem.detail ?? problem.title);
}