import { toApiError } from '../api-error';
import { ensureAccessToken } from '../auth-client';
import { networkError } from '../api-error';
import { tokenStore } from '../token-store';

/**
 * POST multipart có tiến trình (fetch chưa có upload progress). Dùng Bearer như `apiFetch`; làm mới token trước khi gửi.
 * Lỗi → `ApiError` (ProblemDetails của BFF).
 */
export async function uploadForm<T>(
  path: string,
  form: FormData,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<T> {
  await ensureAccessToken();
  const token = tokenStore.get();
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', path);
    xhr.setRequestHeader('Accept', 'application/json, application/problem+json');
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token.accessToken}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onerror = () => reject(networkError());
    xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'));
    xhr.onload = () => {
      const res = new Response(xhr.responseText, { status: xhr.status });
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve((xhr.responseText ? JSON.parse(xhr.responseText) : undefined) as T);
        } catch {
          resolve(undefined as T);
        }
      } else {
        void toApiError(res).then(reject);
      }
    };
    signal?.addEventListener('abort', () => xhr.abort());
    xhr.send(form);
  });
}