import { Button } from '@car-dealership/ui/components/button';

/** Trang tạm của skeleton (task 5.1): kiểm Tailwind v4 + shadcn dùng chung render đúng style. Trang chủ thật ở task 5.5. */
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-start justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Car Dealership</h1>
      <p className="text-muted-foreground">
        Public website đang được xây dựng.
      </p>
      <Button>Xem danh sách xe</Button>
    </main>
  );
}
