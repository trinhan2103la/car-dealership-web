import { ApiError, type ProblemRule } from '../api-error';

export type { ApiErrorKind, ProblemRule } from '../api-error';

/** Lỗi theo trường (400) dạng `{ field: 'a b' }`, nối nhiều thông báo của một trường bằng khoảng trắng. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  const out: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.problem.errors ?? {})) {
    if (messages.length) out[key] = messages.join(' ');
  }
  return out;
}

/** Quy tắc không đạt của lỗi 422 (checklist xuất bản). Rỗng khi không phải 422 hoặc không có `rules`. */
export function failedRules(error: unknown): ProblemRule[] {
  if (!(error instanceof ApiError) || error.kind !== 'rules') return [];
  return (error.problem.rules ?? []).filter((r) => !r.passed);
}

/** Thông báo chung cho toast/alert: ưu tiên `detail`, nếu không thì `title`. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.problem.detail ?? error.problem.title;
  return 'Có lỗi xảy ra, vui lòng thử lại.';
}