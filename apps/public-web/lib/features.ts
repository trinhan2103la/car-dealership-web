/**
 * Cờ tính năng build-time. `FEATURE_LEADS=false` (mặc định) ẩn mọi nút tư vấn/lái thử/liên hệ showroom (Req 3.7, 4.7)
 * cho tới khi P6 có form Lead. Chỉ đọc ở server: giá trị được nhúng vào HTML lúc build/render.
 */
export function leadsEnabled(): boolean {
  return process.env.FEATURE_LEADS === 'true';
}