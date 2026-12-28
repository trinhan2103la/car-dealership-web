import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import { CookieNotice } from '@/components/CookieNotice';
import { Tracker } from '@/components/analytics/Tracker';
import { SITE_NAME } from '@/lib/site';
import './globals.css';

/** Tự host lúc build (không gọi Google lúc chạy); subset `vietnamese` để dấu tiếng Việt không rơi về font dự phòng. */
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-be-vietnam-pro',
});

/** URL công khai của site cho canonical/OG. Biến NEXT_PUBLIC_ vì là địa chỉ công khai, không phải URL nội bộ BFF. */
function siteUrl(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3001');
  } catch {
    return new URL('http://localhost:3001');
  }
}

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: 'Đại lý ô tô: danh mục mẫu xe, giá tham khảo và showroom.',
};

export const viewport: Viewport = {
  themeColor: '#2563eb',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="font-sans antialiased">
        {children}
        <Tracker />
        <CookieNotice />
      </body>
    </html>
  );
}
