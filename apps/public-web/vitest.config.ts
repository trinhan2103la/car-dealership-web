import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Unit + component test. Vitest KHÔNG render được async Server Component: tách phần hiển thị thành component
// đồng bộ nhận props để test ở đây; luồng fetch thật kiểm bằng Playwright (tests/e2e).
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      // `server-only` ném lỗi khi bị import ngoài Server Component; trong test thì thay bằng module rỗng.
      'server-only': fileURLToPath(new URL('./tests/server-only-stub.ts', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/{unit,component}/**/*.test.{ts,tsx}'],
    css: false,
  },
});
