import { Car, Phone, ShieldCheck } from 'lucide-react';

const PROPS = [
  { icon: ShieldCheck, title: 'Giá tham khảo minh bạch', text: 'Niêm yết giá từng phiên bản ngay trên website, dễ so sánh giữa các mẫu xe.' },
  { icon: Car, title: 'Trải nghiệm xe trực tiếp', text: 'Ghé showroom gần bạn để xem xe, lái thử và được chuyên viên giải đáp.' },
  { icon: Phone, title: 'Tư vấn nhanh', text: 'Gọi hotline hoặc liên hệ showroom để được hỗ trợ trong giờ làm việc.' },
] as const;

export function WhyUs() {
  return (
    <section aria-labelledby="home-why" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h2 id="home-why" className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
        Vì sao chọn chúng tôi
      </h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {PROPS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-2xl border bg-card p-6">
            <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}