/**
 * Chỉ đặt ở nhóm (list) chứ không ở (site) hay xe: loading.tsx bọc mọi trang con trong Suspense, mà Suspense làm
 * phản hồi bắt đầu stream với mã 200 trước khi 
otFound() kịp chạy, khiến trang chi tiết xe không tồn tại trả 200 thay vì 404 (Req 3.8).
 */
import { ColdStartGate } from '@/components/layout/cold-start-gate';

export default function Loading() {
  return <ColdStartGate />;
}