'use client';

import './globals.css';

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

/** Lỗi ở chính root layout: thay cả <html>, nên không dùng được font/next/font hay component phụ thuộc layout. */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  console.error(error);
  return (
    <html lang="vi">
      <body className="grid min-h-dvh place-items-center p-6 text-center font-sans">
        <main className="flex max-w-md flex-col items-center gap-4">
          <h1 className="text-2xl font-bold">Đã có lỗi xảy ra</h1>
          <p className="text-muted-foreground">Website tạm thời gặp sự cố. Bạn thử lại sau ít giây nhé.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="min-h-11 rounded-md bg-primary px-6 font-medium text-primary-foreground"
          >
            Thử lại
          </button>
        </main>
      </body>
    </html>
  );
}
