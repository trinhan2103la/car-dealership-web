/** Lỗi gọi BFF, mang ProblemDetails (RFC 9457). Tách riêng để api.ts và auth-client.ts không import lẫn nhau. */
export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  code?: string;
  correlationId?: string;
  detail?: string;
  errors?: Record<string, string[]>;
  /** 422 quy tắc nghiệp vụ: danh sách mọi quy tắc đã kiểm (cả đạt lẫn không đạt). */
  rules?: ProblemRule[];
  /** 409 trùng: tên trường bị trùng. */
  field?: string;
  currentState?: string;
  allowedTargets?: string[];
  items?: { name: string; slug: string }[];
  upcomingTestDriveCount?: number;
}

export interface ProblemRule {
  code: string;
  passed: boolean;
  message: string;
}

export type ApiErrorKind =
  | 'validation'
  | 'conflict'
  | 'rules'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'rateLimited'
  | 'network'
  | 'server'
  | 'unknown';

/** 400 → validation; 409 → conflict; 422 → rules; 0 → network; 5xx → server. */
export function classifyStatus(status: number, _rules?: unknown): ApiErrorKind {
  if (status === 0) return 'network';
  if (status === 400) return 'validation';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 409) return 'conflict';
  if (status === 422) return 'rules';
  if (status === 429) return 'rateLimited';
  if (status >= 500) return 'server';
  return 'unknown';
}

export class ApiError extends Error {
  readonly problem: ProblemDetails;
  readonly retryAfterSeconds?: number;

  constructor(problem: ProblemDetails, retryAfterSeconds?: number) {
    super(problem.title);
    this.name = 'ApiError';
    this.problem = problem;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  /** Loại lỗi đã phân loại để UI chọn cách hiển thị (xem lib/api/problem.ts). */
  get kind(): ApiErrorKind {
    return classifyStatus(this.problem.status, this.problem.rules);
  }
  get status(): number {
    return this.problem.status;
  }
}

export const NETWORK_ERROR_TITLE = 'Không kết nối được tới máy chủ, vui lòng thử lại.';

export const networkError = () => new ApiError({ title: NETWORK_ERROR_TITLE, status: 0, code: 'NetworkError' });

export async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : undefined;
  } catch {
    return undefined;
  }
}

export async function toApiError(response: Response): Promise<ApiError> {
  const body = await readJson(response);
  const problem =
    body && typeof body === 'object' && 'title' in body
      ? (body as ProblemDetails)
      : { title: NETWORK_ERROR_TITLE, status: response.status };
  const retry = Number(response.headers.get('Retry-After'));
  return new ApiError(problem, Number.isFinite(retry) && retry > 0 ? retry : undefined);
}
