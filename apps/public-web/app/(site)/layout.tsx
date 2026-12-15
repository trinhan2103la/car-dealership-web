import { SiteChrome } from '@/components/layout/site-chrome';

/** Mọi trang công khai dùng chung header/footer. Route group `(site)` không thêm đoạn nào vào URL. */
export default function SiteLayout({ children }: LayoutProps<'/'>) {
  return <SiteChrome>{children}</SiteChrome>;
}
