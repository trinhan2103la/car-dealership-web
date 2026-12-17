'use client';

import { useSyncExternalStore } from 'react';

const TICK_MS = 60_000;

/** Một đồng hồ dùng chung cho mọi component: chỉ chạy `setInterval` khi có ít nhất một component đang dùng. */
let current: Date | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) {
    current = new Date();
    timer = setInterval(() => {
      current = new Date();
      listeners.forEach((l) => l());
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const getSnapshot = (): Date => (current ??= new Date());
/** Server và lần render hydrate dùng giá trị này: HTML tĩnh (ISR) không chứa giờ của lúc build, không lệch hydrate. */
const getServerSnapshot = (): undefined => undefined;

/**
 * Thời điểm hiện tại cho phần giao diện phụ thuộc giờ (trạng thái mở cửa), cập nhật mỗi phút. `undefined` ở server và
 * lúc hydrate. `fixed` dùng cho test (giờ cố định).
 */
export function useNow(fixed?: Date): Date | undefined {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return fixed ?? now;
}