'use client';
import { LeadForm, type LeadFormProps } from './lead-form';
type Props = Omit<LeadFormProps, 'kind'>;
/** Form tư vấn (CarModel tùy chọn, Req 5.5). */
export function ConsultationForm(props: Props) {
  return <LeadForm kind="consultation" {...props} />;
}
/** Form lái thử: CarModel, Showroom Active, thời điểm gửi ISO có `+07:00`, gợi ý giờ mở cửa (Req 5.6, 5.17). */
export function TestDriveForm(props: Props) {
  return <LeadForm kind="test-drive" {...props} />;
}
/** Form liên hệ showroom: nội dung 10–1000 ký tự (Req 5.7). */
export function ShowroomContactForm(props: Props) {
  return <LeadForm kind="showroom-contact" {...props} />;
}
