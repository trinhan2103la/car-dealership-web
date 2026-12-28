import { getOrCreateVisitorId } from './visitor';

/** Điểm nhận sự kiện: cùng origin, Next rewrite `/api/*` sang BFF (BFF task 8.4: batch ≤ 10, luôn 202). */
export const EVENTS_ENDPOINT = '/api/public/events';
export const SEND_TIMEOUT_MS = 5000;

export type AnalyticsEventType = 'page_view' | 'car_detail_view';
export type DeviceType = 'mobile' | 'tablet' | 'desktop';

/**
 * Hợp đồng gửi lên BFF: `{ events: AnalyticsEventInput[] }`. Không có IP, User-Agent hay dữ liệu cá nhân (Req 18.6):
 * chỉ id ẩn danh, đường dẫn đã bỏ query/fragment, domain nguồn, loại thiết bị, giờ phía client (ISO 8601 UTC).
 */
export interface AnalyticsEventInput {
  type: AnalyticsEventType;
  visitorId: string;
  path: string;
  /** Chỉ có với `car_detail_view`. */
  carModelId?: string;
  /** Rỗng khi không có referrer hoặc cùng site. */
  referrerDomain: string;
  device: DeviceType;
  clientAt: string;
}

export function deviceFromWidth(width: number): DeviceType {
  if (width < 768) {
    return 'mobile';
  }
  return width < 1024 ? 'tablet' : 'desktop';
}

/** Bỏ query string và fragment; luôn bắt đầu bằng `/`. */
export function stripPath(pathname: string): string {
  const cut = pathname.split(/[?#]/, 1)[0] ?? '';
  return cut.startsWith('/') ? cut : `/${cut}`;
}

/** Domain của referrer; rỗng khi không có, không hợp lệ hoặc cùng host với trang hiện tại. */
export function referrerDomainOf(referrer: string, currentHost: string): string {
  if (!referrer) {
    return '';
  }
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return host === currentHost.toLowerCase() ? '' : host;
  } catch {
    return '';
  }
}

// Chỉ lần xem đầu của một lần tải trang mới có thể có referrer bên ngoài; điều hướng client sau đó luôn là nội bộ.
let firstViewOfDocument = true;

/** Chỉ dùng trong test: coi như tải trang mới. */
export function resetDocumentState(): void {
  firstViewOfDocument = true;
}

/**
 * Gửi một lô sự kiện, không chờ: không retry, nuốt mọi lỗi, tự hủy sau 5 giây (Req 18.9).
 * `keepalive` để request không bị hủy khi người dùng rời trang.
 */
export function sendEvents(events: AnalyticsEventInput[]): void {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    fetch(EVENTS_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ events }),
      keepalive: true,
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .catch(() => undefined)
      .finally(() => clearTimeout(timer));
  } catch {
    // Không bao giờ để lỗi đo lường chặn điều hướng, form hay Lead.
  }
}

function baseEvent(type: AnalyticsEventType, pathname: string, referrer: string): AnalyticsEventInput | undefined {
  const visitorId = getOrCreateVisitorId();
  if (!visitorId) {
    return undefined;
  }
  return {
    type,
    visitorId,
    path: stripPath(pathname),
    referrerDomain: referrerDomainOf(referrer, window.location.hostname),
    device: deviceFromWidth(window.innerWidth),
    clientAt: new Date().toISOString(),
  };
}

export function trackPageView(pathname: string): void {
  const referrer = firstViewOfDocument ? document.referrer : '';
  firstViewOfDocument = false;
  const event = baseEvent('page_view', pathname, referrer);
  if (event) {
    sendEvents([event]);
  }
}

export function trackCarDetailView(pathname: string, carModelId: string): void {
  const event = baseEvent('car_detail_view', pathname, '');
  if (event) {
    sendEvents([{ ...event, carModelId }]);
  }
}