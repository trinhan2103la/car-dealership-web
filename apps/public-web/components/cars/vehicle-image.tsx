'use client';

import { useState } from 'react';
import { Car } from 'lucide-react';
import type { CarImage } from '@/lib/car-image';

/**
 * Ảnh xe trong khung tỉ lệ cố định (không CLS); không có ảnh hoặc lỗi tải thì hiện ảnh giữ chỗ (Req 2.3, 6.13).
 * Dùng `<img>` + `srcSet` vì Core đã tạo sẵn 3 kích thước webp.
 */
export function VehicleImage({
  image,
  alt,
  sizes,
  eager = false,
  className = '',
}: {
  image: CarImage | undefined;
  alt: string;
  sizes: string;
  /** Ảnh đầu trang (LCP) tải ngay; còn lại lazy. */
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) {
    return (
      <div className="grid size-full place-items-center bg-muted text-muted-foreground" role="img" aria-label={alt}>
        <Car aria-hidden="true" className="size-12" />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.src}
      srcSet={image.srcSet}
      sizes={sizes}
      alt={alt}
      width={960}
      height={600}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      onError={() => setFailed(true)}
      className={`size-full object-cover ${className}`}
    />
  );
}