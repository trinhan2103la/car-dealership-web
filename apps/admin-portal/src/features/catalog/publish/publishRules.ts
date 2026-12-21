import type { ApiError } from '@/lib/api-error';
import type { CatalogStatus, PublishRule } from '../types';

/** Nhãn tiếng Việt theo mã quy tắc Publish_Validation (khớp `PublishRuleMessages` ở Core_API). */
export const RULE_LABELS: Record<string, string> = {
  BrandActive: 'Hãng xe phải đang hoạt động',
  DescriptionLength: 'Mô tả cần từ 50 đến 5000 ký tự',
  SingleCoverImage: 'Cần đúng một ảnh bìa',
  ImageAlt: 'Mọi ảnh cần mô tả (alt) từ 5 đến 150 ký tự',
  HasPublishedVariant: 'Cần ít nhất một phiên bản đã xuất bản',
  KeySpecComplete: 'Cần đủ 6 thông số chính',
  PriceValid: 'Cần giá tham khảo hợp lệ hoặc chọn giá liên hệ',
};

export const ruleLabel = (r: Pick<PublishRule, 'code' | 'message'>) =>
  RULE_LABELS[r.code] ?? r.message ?? 'Chưa đạt điều kiện xuất bản';

export interface TransitionAction {
  to: CatalogStatus;
  label: string;
  /** Cần xác nhận trước khi gửi. */
  confirm?: boolean;
  destructive?: boolean;
}

/** Đúng 5 chuyển hợp lệ (khớp `CatalogStatusMachine`): Draft→Published|Archived, Published→Hidden, Hidden→Published|Archived. */
export function actionsFor(status: CatalogStatus): TransitionAction[] {
  switch (status) {
    case 'Draft':
      return [
        { to: 'Published', label: 'Xuất bản' },
        { to: 'Archived', label: 'Lưu trữ', confirm: true, destructive: true },
      ];
    case 'Published':
      return [{ to: 'Hidden', label: 'Ẩn' }];
    case 'Hidden':
      return [
        { to: 'Published', label: 'Xuất bản lại' },
        { to: 'Archived', label: 'Lưu trữ', confirm: true, destructive: true },
      ];
    default:
      return [];
  }
}

/** Mọi quy tắc KHÔNG đạt trong lỗi 422 (không dừng ở quy tắc đầu tiên). */
export function violatedRules(error: ApiError): PublishRule[] {
  return (error.problem.rules ?? []).filter((r) => !r.passed);
}