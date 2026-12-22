import { useSuspenseQuery } from '@tanstack/react-query';
import { meQueryOptions } from '@/lib/auth';

export function HomePage() {
  const { data } = useSuspenseQuery(meQueryOptions);
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Xin chào {data.user.email}</h1>
      <section
        aria-labelledby="perm-heading"
        className="text-sm text-muted-foreground"
      >
        <h2 id="perm-heading" className="mb-2 font-medium text-foreground">
          Quyền của bạn
        </h2>
        {data.user.permissions.length === 0 ? (
          <p>Chưa có quyền nào.</p>
        ) : (
          <ul className="list-inside list-disc">
            {data.user.permissions.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}