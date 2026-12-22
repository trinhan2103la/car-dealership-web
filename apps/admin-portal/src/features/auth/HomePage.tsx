import { useSuspenseQuery } from '@tanstack/react-query';
import { PageHeader } from '@/components/PageHeader';
import { SectionTitle } from '@/components/ui/section-title';
import { meQueryOptions } from '@/lib/auth';

export function HomePage() {
  const { data } = useSuspenseQuery(meQueryOptions);
  return (
    <>
      <PageHeader
        title={`Xin chào ${data.user.email}`}
        description="Chọn một mục ở thanh bên để bắt đầu. Menu chỉ hiện các mục bạn có quyền."
      />
      <section aria-labelledby="perm-heading" className="grid max-w-2xl gap-3 rounded-[14px] border bg-card p-5 shadow-sm">
        <SectionTitle id="perm-heading">Quyền của bạn</SectionTitle>
        {data.user.permissions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có quyền nào.</p>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {data.user.permissions.map((p) => (
              <li key={p} className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-[12.5px] text-slate-700">
                {p}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}