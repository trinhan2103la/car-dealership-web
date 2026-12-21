import { Badge } from '@car-dealership/ui/components/badge';
import type { BrandStatus, CatalogStatus } from './types';

const LABEL: Record<string, string> = {
  Draft: 'Nháp',
  Published: 'Đã xuất bản',
  Hidden: 'Đã ẩn',
  Archived: 'Lưu trữ',
  Active: 'Hoạt động',
  Inactive: 'Ngừng hoạt động',
};

const VARIANT: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  Published: 'default',
  Active: 'default',
  Draft: 'secondary',
  Hidden: 'outline',
  Inactive: 'outline',
  Archived: 'outline',
};

export function StatusBadge({ status }: { status: CatalogStatus | BrandStatus | string }) {
  return <Badge variant={VARIANT[status] ?? 'outline'}>{LABEL[status] ?? status}</Badge>;
}