/** Cờ tính năng build-time: `FEATURE_LEADS=false` (mặc định) ẩn mọi nút tư vấn/lái thử/liên hệ (Req 3.7, 4.7); chỉ đọc ở server. */
export function leadsEnabled(): boolean {
  return process.env.FEATURE_LEADS === 'true';
}