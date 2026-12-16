import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BrandRow } from '@/components/home/brand-row';
import { CtaBand } from '@/components/home/cta-band';
import { FeaturedCars } from '@/components/home/featured-cars';
import { Hero } from '@/components/home/hero';
import { SectionSkeleton } from '@/components/home/section-head';
import { ShowroomPreview } from '@/components/home/showroom-preview';
import { WhyUs } from '@/components/home/why-us';

export const metadata: Metadata = {
  title: { absolute: 'Car Dealership | Mẫu xe, giá tham khảo và showroom' },
  description: 'Danh mục mẫu xe từ nhiều thương hiệu, giá tham khảo minh bạch và hệ thống showroom gần bạn.',
};

/**
 * Trang chủ (Req 1). Mỗi khu là một Server Component tự lấy dữ liệu (cache theo tag, dedupe bằng React `cache`),
 * bọc Suspense để khu nào về trước hiện trước khi BFF còn cold start. Khu không có dữ liệu thì tự ẩn.
 */
export default function Home() {
  return (
    <>
      <Suspense fallback={<div className="h-[32rem] bg-slate-950" aria-hidden="true" />}>
        <Hero />
      </Suspense>
      <Suspense fallback={null}>
        <BrandRow />
      </Suspense>
      <Suspense fallback={<SectionSkeleton className="h-72" />}>
        <FeaturedCars />
      </Suspense>
      <WhyUs />
      <Suspense fallback={null}>
        <ShowroomPreview />
      </Suspense>
      <Suspense fallback={null}>
        <CtaBand />
      </Suspense>
    </>
  );
}