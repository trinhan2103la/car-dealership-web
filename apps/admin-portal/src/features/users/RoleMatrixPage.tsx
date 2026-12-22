import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@car-dealership/ui/components/table';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { api } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/problem';

interface Matrix {
  permissions: string[];
  rows: {
    role: string;
    cells: { permission: string; granted: boolean; scope?: string | null }[];
  }[];
}

const HEAD =
  'h-10 bg-muted px-3.5 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground';

/** Ma trận Role × Permission (4 × 9) chỉ đọc, theo thiết kế: mỗi dòng một Permission, mỗi cột một Role (Req 15.12). */
export function RoleMatrixPage() {
  const query = useQuery({
    queryKey: ['roles', 'matrix'],
    queryFn: ({ signal }) => api.get<Matrix>('/api/admin/roles/matrix', signal),
  });
  if (query.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {errorMessage(query.error)}
      </p>
    );
  const matrix = query.data;
  const cell = (role: string, permission: string) =>
    matrix?.rows
      .find((r) => r.role === role)
      ?.cells.find((c) => c.permission === permission);

  return (
    <section className="overflow-hidden rounded-[14px] border bg-card shadow-sm">
      <div className="p-5 pb-2.5">
        <h2 className="text-[15px] font-bold">Ma trận Role × Permission</h2>
        <p className="text-[12.5px] text-muted-foreground">
          Ma trận được seed cố định; chỉ đọc trong MVP. "Trong showroom được
          gán" nghĩa là chỉ áp dụng cho dữ liệu của các showroom trong phạm vi
          của người dùng.
        </p>
      </div>
      <div className="min-w-0 overflow-x-auto">
        <Table>
          <caption className="sr-only">Ma trận Role và Permission</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead scope="col" className={`${HEAD} text-left`}>
                Permission
              </TableHead>
              {(matrix?.rows ?? []).map((r) => (
                <TableHead key={r.role} scope="col" className={HEAD}>
                  {r.role}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!matrix ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="h-20 text-center text-muted-foreground"
                >
                  Đang tải…
                </TableCell>
              </TableRow>
            ) : (
              matrix.permissions.map((p) => (
                <TableRow key={p} className="hover:bg-slate-50">
                  <TableHead
                    scope="row"
                    className="px-3.5 py-3 text-left font-mono text-[12.5px] font-normal"
                  >
                    {p}
                  </TableHead>
                  {matrix.rows.map((r) => {
                    const c = cell(r.role, p);
                    return (
                      <TableCell
                        key={r.role}
                        className="px-3.5 py-3 text-center"
                      >
                        {c?.granted ? (
                          <span className="inline-flex flex-col items-center gap-0.5">
                            <span className="inline-grid size-[22px] place-items-center rounded-md bg-green-100 text-green-700">
                              <Check className="size-4" aria-label="Có quyền" />
                            </span>
                            {c.scope && (
                              <span className="text-[11px] text-muted-foreground">
                                Trong showroom được gán
                              </span>
                            )}
                          </span>
                        ) : (
                          <span
                            className="text-slate-300"
                            aria-label="Không có quyền"
                          >
                            —
                          </span>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
