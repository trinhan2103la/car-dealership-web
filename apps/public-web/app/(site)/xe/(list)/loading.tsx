/**
 * Chỉ đặt ở nhóm (list): ở trang chi tiết, Suspense làm phản hồi stream 200 trước khi `notFound()` chạy,
 * nên xe không tồn tại trả 200 thay vì 404 (Req 3.8).
 */
import { ColdStartGate } from '@/components/layout/cold-start-gate';

export default function Loading() {
  return <ColdStartGate />;
}