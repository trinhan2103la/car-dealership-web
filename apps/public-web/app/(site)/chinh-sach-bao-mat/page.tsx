import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Chính sách bảo mật',
  description: 'Dữ liệu chúng tôi thu thập, mục đích sử dụng và quyền của bạn.',
  alternates: { canonical: absoluteUrl('/chinh-sach-bao-mat') },
};

/**
 * Nội dung minh hoạ theo mock thiết kế. Văn bản pháp lý chính thức do doanh nghiệp cung cấp; khi có thì thay nội dung và
 * cập nhật ngày, phiên bản (phiên bản này lưu cùng Lead, Req 5.8).
 */
export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight">Chính sách bảo mật</h1>
      <p className="mt-2 text-sm text-muted-foreground">Cập nhật: 01/11/2026 · Phiên bản văn bản đồng ý: v1</p>
      <article className="mt-6 grid max-w-[68ch] gap-4 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">1. Dữ liệu chúng tôi thu thập</h2>
        <p>
          Họ tên, số điện thoại, email (nếu bạn cung cấp) và nội dung yêu cầu khi bạn gửi biểu mẫu tư vấn, lái thử hoặc liên hệ
          showroom. Chúng tôi cũng đo lường lượt truy cập ẩn danh (mã ngẫu nhiên trong cookie, không gắn với danh tính).
        </p>
        <h2 className="text-xl font-semibold text-foreground">2. Mục đích sử dụng</h2>
        <p>Liên hệ tư vấn, sắp xếp lịch lái thử và cải thiện website.</p>
        <h2 className="text-xl font-semibold text-foreground">3. Quyền của bạn</h2>
        <p>Bạn có quyền yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu bằng cách liên hệ với chúng tôi qua hotline hoặc showroom.</p>
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Nội dung pháp lý chính thức do doanh nghiệp cung cấp; đoạn trên chỉ minh hoạ bố cục.
        </p>
      </article>
    </div>
  );
}