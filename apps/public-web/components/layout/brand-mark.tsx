import Image from 'next/image';
import Link from 'next/link';
import { CarFront } from 'lucide-react';
import { cn } from '@car-dealership/ui/lib/utils';
import { SITE_NAME } from '@/lib/site';

interface BrandMarkProps {
  /** URL logo (https) từ Website_Setting; không có thì hiện tên đại lý dạng chữ (Req 1.9). */
  logoUrl?: string;
  /** `inverted` cho nền tối (footer). */
  tone?: 'default' | 'inverted';
  className?: string;
}

export function BrandMark({ logoUrl, tone = 'default', className }: BrandMarkProps) {
  return (
    <Link
      href="/"
      aria-label={`${SITE_NAME} - Trang chủ`}
      className={cn(
        'inline-flex min-h-11 items-center gap-2.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60',
        className,
      )}
    >
      {logoUrl ? (
        // Ảnh đã nằm trên CDN của Supabase: `unoptimized` để không tốn quota Image Optimization của Vercel (design).
        <Image src={logoUrl} alt="" width={160} height={40} unoptimized priority className="h-9 w-auto" />
      ) : (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'grid size-9 place-items-center rounded-lg',
              tone === 'inverted' ? 'bg-white text-slate-950' : 'bg-primary text-primary-foreground',
            )}
          >
            <CarFront className="size-5" />
          </span>
          <span
            className={cn(
              'text-lg font-bold tracking-tight',
              tone === 'inverted' ? 'text-white' : 'text-foreground',
            )}
          >
            {SITE_NAME}
          </span>
        </>
      )}
    </Link>
  );
}
