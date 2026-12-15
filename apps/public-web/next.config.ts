import type { NextConfig } from 'next';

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
};

export default nextConfig;
