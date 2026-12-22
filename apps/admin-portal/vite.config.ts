import { tanstackRouter } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

// tanstackRouter PHẢI đứng trước react() (sinh routeTree.gen.ts trước khi React transform chạy).
export default defineConfig(({ mode }) => {
  // Đọc BFF_URL từ .env / .env.local (tiền tố '' vì BFF_URL chỉ dùng ở dev server, không đưa vào bundle).
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      proxy: {
        // Cùng origin với BFF khi dev để cookie session hoạt động như production.
        '/api': { target: env.BFF_URL || process.env.BFF_URL || 'http://localhost:3000', changeOrigin: true },
      },
    },
  };
});