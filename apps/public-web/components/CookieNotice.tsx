'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

export const COOKIE_NOTICE_STORAGE_KEY = 'cdp_cookie_notice_dismissed';
export const PRIVACY_PATH = '/chinh-sach-quyen-rieng-tu';

const listeners = new Set<() => void>();
// Khi trình duyệt chặn storage: nhớ việc đã đóng trong phiên này.
let dismissedInSession = false;

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function shouldShow(): boolean {
  if (dismissedInSession) {
    return false;
  }
  try {
    return window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY) !== '1';
  } catch {
    return true;
  }
}

/**
 * Thông báo cookie đo lường lần đầu truy cập (Req 18.10). Đã đóng thì lưu `localStorage` và không hiện lại.
 * Dùng `useSyncExternalStore` với snapshot server = ẩn: HTML server và lần render hydrate đầu giống nhau (không
 * hydration mismatch), `localStorage` chỉ được đọc ở client; thông báo hiện ngay sau hydrate.
 */
export function CookieNotice() {
  const visible = useSyncExternalStore(subscribe, shouldShow, () => false);

  if (!visible) {
    return null;
  }

  const dismiss = () => {
    try {
      window.localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, '1');
    } catch {
      dismissedInSession = true;
    }
    listeners.forEach((l) => l());
  };
  return (
    <section
      aria-label="Thông báo cookie đo lường"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-3xl flex-col gap-3 rounded-xl border bg-card p-4 text-sm shadow-lg sm:flex-row sm:items-center"
    >
      <p className="flex-1 text-muted-foreground">
        Website dùng một cookie đo lường ẩn danh để thống kê lượt truy cập, không ghi IP hay thông tin cá nhân.{' '}
        <Link href={PRIVACY_PATH} className="rounded-sm font-medium text-primary underline outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Chính sách quyền riêng tư
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        Đã hiểu
      </button>
    </section>
  );
}