import type { NextConfig } from 'next';

/** URL nội bộ BFF: chỉ đọc ở server lúc build/khởi động, không có tiền tố NEXT_PUBLIC_ nên không vào bundle. */
const bffInternalUrl = process.env.BFF_INTERNAL_URL?.trim().replace(/\/+$/, '');

const nextConfig: NextConfig = {
  // @car-dealership/ui chỉ có source TSX (không build sẵn): Next phải tự biên dịch.
  transpilePackages: ['@car-dealership/ui'],
  // Không lộ "X-Powered-By: Next.js".
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // Header bảo mật (Req 21.1): chỉ cho chính site nhúng trang (frame-ancestors 'self'), chặn đoán MIME,
  // Referrer không lộ đường dẫn khi sang origin khác. HSTS do Vercel đặt sẵn trên domain HTTPS.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },  // Trang riêng tư đổi tên (P7): giữ đường cũ chuyển vĩnh viễn để liên kết đã chia sẻ không chết.
  async redirects() {
    return [{ source: '/chinh-sach-bao-mat', destination: '/chinh-sach-quyen-rieng-tu', permanent: true }];
  },
  // Trình duyệt gọi `/api/*` cùng origin (form liên hệ...), Next chuyển tiếp sang BFF: không CORS, không lộ URL BFF.
  async rewrites() {
    if (!bffInternalUrl) {
      return [];
    }
    return [
      { source: '/api/:path*', destination: `${bffInternalUrl}/api/:path*` },
    ];
  },
};

export default nextConfig;
