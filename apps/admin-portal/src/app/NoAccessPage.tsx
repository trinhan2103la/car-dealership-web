import { Link } from '@tanstack/react-router';

export function NoAccessPage() {
  return (
    <div role="alert" className="flex max-w-lg flex-col gap-3">
      <h1 className="text-2xl font-semibold">Không có quyền truy cập</h1>
      <p className="text-muted-foreground">
        Tài khoản của bạn chưa được cấp quyền cho màn hình này. Liên hệ quản trị viên nếu bạn cần dùng.
      </p>
      <Link to="/" className="text-sm font-medium text-primary underline">
        Về trang chủ
      </Link>
    </div>
  );
}