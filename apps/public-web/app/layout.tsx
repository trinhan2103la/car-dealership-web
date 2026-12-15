import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Car Dealership',
  description: 'Đại lý ô tô: danh mục mẫu xe, giá tham khảo và showroom.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
