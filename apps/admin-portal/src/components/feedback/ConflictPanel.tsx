import { Button } from '@car-dealership/ui/components/button';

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
    <div role="alert" className="flex flex-col gap-3 rounded-md border border-destructive/50 bg-destructive/5 p-4">
      <h2 className="font-semibold text-destructive">Có người vừa sửa {entity} này</h2>
      <p className="text-sm">
        Nội dung bạn đang nhập vẫn được giữ trên màn hình nhưng chưa lưu. Tải bản mới nhất sẽ bỏ thay đổi của bạn; hoặc
        sao chép thay đổi của bạn trước rồi áp lại.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onCopy}>
          Sao chép thay đổi
        </Button>
        <Button onClick={onReload} disabled={reloading}>
          {reloading ? 'Đang tải…' : 'Tải bản mới nhất'}
        </Button>
      </div>
    </div>
  );
}