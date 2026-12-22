import { Button } from '@car-dealership/ui/components/button';
import { Alert } from '@/components/ui/alert';

/**
 * Màn hình xung đột 409: người khác đã sửa bản ghi trong lúc bạn nhập. Giữ nguyên những gì đang nhập; người dùng chọn
 * tải bản mới nhất (bỏ thay đổi của mình) hoặc sao chép thay đổi của mình ra clipboard để dán lại sau khi tải.
 */
export function ConflictPanel({
  onReload,
  onCopy,
  reloading,
  entity = 'bản ghi',
}: {
  onReload: () => void;
  onCopy: () => void;
  reloading?: boolean;
  entity?: string;
}) {
  return (
    <Alert tone="amber" role="alert" className="items-start">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-60 flex-1">
          <b>Có người vừa sửa {entity} này.</b> Dữ liệu đã được người khác thay đổi. Các giá trị bạn đang nhập được giữ
          nguyên nhưng chưa lưu: tải bản mới nhất sẽ bỏ thay đổi của bạn, hoặc sao chép thay đổi trước rồi áp lại.
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={onCopy}>
            Sao chép thay đổi
          </Button>
          <Button size="sm" onClick={onReload} disabled={reloading}>
            {reloading ? 'Đang tải…' : 'Tải bản mới nhất'}
          </Button>
        </div>
      </div>
    </Alert>
  );
}