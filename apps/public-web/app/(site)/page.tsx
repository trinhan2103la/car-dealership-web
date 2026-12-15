import Link from 'next/link';
import { Button } from '@car-dealership/ui/components/button';

/** Trang chủ tạm (task 5.2): chỉ để xem khung header/footer. Trang chủ thật ở task 5.5. */
export default function Home() {
  return (
    <section className="mx-auto flex max-w-7xl flex-col items-start gap-4 px-4 py-24 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Car Dealership</h1>
      <p className="max-w-xl text-muted-foreground">Public website đang được xây dựng.</p>
      <Button asChild size="lg">
        <Link href="/xe">Xem danh sách xe</Link>
      </Button>
    </section>
  );
}
