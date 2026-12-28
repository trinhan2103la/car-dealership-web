/** Ten chi so va cong thuc hien trong tooltip (Req 20.3). Thuat ngu giu nguyen theo glossary cua requirements. */
export interface MetricDefinition {
  key: 'visits' | 'uniqueVisitors' | 'pageViews' | 'carDetailViews' | 'leads' | 'testDrives' | 'conversionRate';
  name: string;
  formula: string;
}

export const METRICS: readonly MetricDefinition[] = [
  { key: 'visits', name: 'Visit', formula: 'Số chuỗi Page_View liên tiếp của cùng một visitor, hai lần xem liền kề cách nhau không quá 30 phút, tính theo ngày bắt đầu chuỗi trong khoảng đã chọn.' },
  { key: 'uniqueVisitors', name: 'Unique_Visitor', formula: 'Số Anonymous_Visitor_Id khác nhau có Page_View trong khoảng đã chọn (đếm trực tiếp từ dữ liệu gốc, không cộng số liệu từng ngày).' },
  { key: 'pageViews', name: 'Page_View', formula: 'Tổng số lần xem trang (Page_View) trong khoảng đã chọn.' },
  { key: 'carDetailViews', name: 'Car_Detail_View', formula: 'Số lần xem trang chi tiết mẫu xe trong khoảng đã chọn; cùng một visitor xem lại cùng mẫu xe trong 30 phút chỉ tính một lần.' },
  { key: 'leads', name: 'Lead', formula: 'Tổng Lead mới tạo trong khoảng = Yêu cầu tư vấn + Đăng ký lái thử + Liên hệ showroom.' },
  { key: 'testDrives', name: 'Test_Drive', formula: 'Số đăng ký lái thử theo trạng thái (Đã đăng ký, Đã xác nhận, Hoàn thành, Đã hủy) trong khoảng.' },
  { key: 'conversionRate', name: 'Conversion_Rate', formula: 'Tổng Lead ÷ Visit × 100, làm tròn 2 chữ số thập phân; Visit bằng 0 thì "Không xác định".' },
];

export const METRIC = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<MetricDefinition['key'], MetricDefinition>;

const NUMBER = new Intl.NumberFormat('vi-VN');
const PERCENT = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatCount(n: number | null | undefined): string {
  return NUMBER.format(n ?? 0);
}

export function formatPercent(n: number): string {
  return `${PERCENT.format(n)}%`;
}
