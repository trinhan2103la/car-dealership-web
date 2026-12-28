import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site-url';

export const metadata: Metadata = {
  title: 'Chính sách quyền riêng tư',
  description: 'Cookie đo lường, dữ liệu chúng tôi thu thập và không lưu, thời gian lưu giữ và quyền của bạn.',
  alternates: { canonical: absoluteUrl('/chinh-sach-quyen-rieng-tu') },
};

/**
 * Nội dung minh hoạ theo mock thiết kế. Văn bản pháp lý chính thức do doanh nghiệp cung cấp; khi có thì thay nội dung và
 * cập nhật ngày, phiên bản (phiên bản này lưu cùng Lead, Req 5.8). Mô tả đo lường phải khớp hành vi thật (Req 18, 19.10).
 */
export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight">Chính sách quyền riêng tư</h1>
      <p className="mt-2 text-sm text-muted-foreground">Cập nhật: 28/12/2026 · Phiên bản văn bản đồng ý: v1</p>
      <article className="mt-6 grid max-w-[68ch] gap-4 text-muted-foreground">
        <h2 className="text-xl font-semibold text-foreground">1. Dữ liệu chúng tôi thu thập</h2>
        <p>
          Họ tên, số điện thoại, email (nếu bạn cung cấp) và nội dung yêu cầu khi bạn gửi biểu mẫu tư vấn, lái thử hoặc liên hệ
          showroom.
        </p>
        <h2 className="text-xl font-semibold text-foreground">2. Cookie đo lường</h2>
        <p>
          Website đặt một cookie của chính website tên <strong className="text-foreground">cdp_vid</strong>, chứa một mã ngẫu nhiên
          không gắn với danh tính, có hiệu lực 365 ngày. Mã này giúp đếm số lượt truy cập, số khách khác nhau và số lượt xem từng
          mẫu xe. Mỗi lượt xem trang gửi về máy chủ: mã ngẫu nhiên, đường dẫn trang (bỏ phần sau dấu <code>?</code> và <code>#</code>),
          tên miền nguồn truy cập, loại thiết bị (điện thoại, máy tính bảng hoặc máy tính) và thời điểm xem. Bạn có thể xóa cookie
          trong cài đặt trình duyệt bất cứ lúc nào.
        </p>
        <h2 className="text-xl font-semibold text-foreground">3. Dữ liệu chúng tôi không lưu</h2>
        <p>
          Dữ liệu đo lường không chứa địa chỉ IP, chuỗi User-Agent của trình duyệt, họ tên, số điện thoại hay email. Chúng tôi
          không dùng cookie quảng cáo hay công cụ theo dõi của bên thứ ba.
        </p>
        <h2 className="text-xl font-semibold text-foreground">4. Thời gian lưu giữ</h2>
        <p>
          Dữ liệu đo lường chi tiết được giữ 90 ngày rồi xóa. Sau đó chỉ còn số liệu tổng hợp theo ngày, không thể truy ngược về
          một khách cụ thể.
        </p>
        <h2 className="text-xl font-semibold text-foreground">5. Mục đích sử dụng</h2>
        <p>Liên hệ tư vấn, sắp xếp lịch lái thử và cải thiện website.</p>
        <h2 className="text-xl font-semibold text-foreground">6. Quyền của bạn</h2>
        <p>Bạn có quyền yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu bằng cách liên hệ với chúng tôi qua hotline hoặc showroom.</p>
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Nội dung pháp lý chính thức do doanh nghiệp cung cấp; đoạn trên chỉ minh hoạ bố cục.
        </p>
      </article>
    </div>
  );
}