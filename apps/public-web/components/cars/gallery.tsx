'use client';

import { useState } from 'react';
import { carImage } from '@/lib/car-image';
import { imageAlt } from '@/lib/car-detail-view';
import type { PublicImage } from '@/lib/public-catalog';
import { VehicleImage } from './vehicle-image';

/**
 * Thư viện ảnh (Req 3.2): cover đứng đầu và tải ngay (LCP), các ảnh còn lại lazy. Thumbnail là nút bấm thật nên dùng được
 * bằng bàn phím. Không có ảnh thì hiện khung giữ chỗ cùng tỉ lệ.
 */
export function Gallery({
  carId,
  brandName,
  modelName,
  images,
  imageBase,
}: {
  carId: string;
  brandName: string;
  modelName: string;
  images: readonly PublicImage[];
  imageBase: string | null;
}) {
  const [index, setIndex] = useState(0);
  const current = images[index];
  const toImage = (img: PublicImage | undefined) => carImage(imageBase, carId, img?.storageKey);

  return (
    <div aria-label="Thư viện ảnh">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border bg-muted">
        <VehicleImage
          // Khóa theo ảnh để đổi ảnh thì dựng lại, tránh giữ trạng thái "lỗi" của ảnh trước.
          key={current?.storageKey ?? 'none'}
          image={toImage(current)}
          alt={imageAlt(brandName, modelName, current?.alt)}
          sizes="(min-width: 1024px) 60vw, 100vw"
          eager={index === 0}
        />
        {images.length > 1 ? (
          <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white tabular-nums">
            {index + 1} / {images.length}
          </span>
        ) : null}
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <li key={img.storageKey} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Xem ảnh ${i + 1}: ${imageAlt(brandName, modelName, img.alt)}`}
                aria-current={i === index}
                className={`block aspect-[16/10] w-24 overflow-hidden rounded-lg border-2 bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                  i === index ? 'border-primary' : 'border-transparent'
                }`}
              >
                <VehicleImage image={toImage(img)} alt="" sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}