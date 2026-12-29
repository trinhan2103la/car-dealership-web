/** Tên chỉ số (tiếng Việt) và công thức hiện trong tooltip (Req 20.3). */
export interface MetricDefinition {
  key: 'visits' | 'uniqueVisitors' | 'pageViews' | 'carDetailViews' | 'leads' | 'testDrives' | 'conversionRate';
  /** Thuật ngữ trong glossary của requirements. */
  code: string;
  name: string;
  formula: string;
}

export const METRICS: readonly MetricDefinition[] = [
  { key: 'visits', code: 'Visit', name: 'Lượt truy cập', formula: 'Một lượt truy cập là chuỗi lần xem trang liên tiếp của cùng một khách, hai lần xem cách nhau không quá 30 phút. Tính theo ngày bắt đầu lượt.' },
  { key: 'uniqueVisitors', code: 'Unique_Visitor', name: 'Khách truy cập', formula: 'Số khách khác nhau có xem trang trong khoảng đã chọn (đếm trực tiếp từ dữ liệu gốc, không cộng dồn từng ngày).' },
  { key: 'pageViews', code: 'Page_View', name: 'Lượt xem trang', formula: 'Tổng số lần xem trang trong khoảng đã chọn.' },
  { key: 'carDetailViews', code: 'Car_Detail_View', name: 'Lượt xem chi tiết xe', formula: 'Số lần xem trang chi tiết mẫu xe. Cùng một khách xem lại cùng mẫu xe trong 30 phút chỉ tính một lần.' },
  { key: 'leads', code: 'Lead', name: 'Khách hàng tiềm năng', formula: 'Tổng yêu cầu mới = Yêu cầu tư vấn + Đăng ký lái thử + Liên hệ showroom.' },
  { key: 'testDrives', code: 'Test_Drive', name: 'Lịch lái thử', formula: 'Số lịch lái thử theo trạng thái: Đã đăng ký, Đã xác nhận, Hoàn thành, Đã hủy.' },
  { key: 'conversionRate', code: 'Conversion_Rate', name: 'Tỷ lệ chuyển đổi', formula: 'Khách hàng tiềm năng ÷ Lượt truy cập × 100, làm tròn 2 chữ số thập phân. Không có lượt truy cập thì "Không xác định".' },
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
