import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@car-dealership/ui/components/table';
import { useQuery } from '@tanstack/react-query';
import { Check, Minus } from 'lucide-react';
import { api } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/problem';
import { ROLE_LABELS, type RoleName } from './types';

interface Matrix {
  permissions: string[];
  rows: { role: string; cells: { permission: string; granted: boolean; scope?: string | null }[] }[];
}

/** Ma trận Role × Permission (4 × 9) chỉ đọc: không có control sửa (Req 15.12). */
export function RoleMatrixPage() {
  const query = useQuery({ queryKey: ['roles', 'matrix'], queryFn: ({ signal }) => api.get<Matrix>('/api/admin/roles/matrix', signal) });
  if (query.error) return <p role="alert" className="text-sm text-destructive">{errorMessage(query.error)}</p>;
  const matrix = query.data;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Ma trận quyền</h1>
      <p className="text-sm text-muted-foreground">Chỉ để xem. "Trong showroom được gán" nghĩa là chỉ áp dụng cho dữ liệu của các showroom trong phạm vi của người dùng.</p>
      <div className="min-w-0 overflow-x-auto rounded-md border">
        <Table>
          <caption className="sr-only">Ma trận Role và Permission</caption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Role</TableHead>
              {(matrix?.permissions ?? []).map((p) => <TableHead key={p} scope="col" className="whitespace-nowrap">{p}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!matrix ? (
              <TableRow><TableCell colSpan={10} className="h-20 text-center text-muted-foreground">Đang tải…</TableCell></TableRow>
            ) : matrix.rows.map((row) => (
              <TableRow key={row.role}>
                <TableHead scope="row" className="whitespace-nowrap">{ROLE_LABELS[row.role as RoleName] ?? row.role}</TableHead>
                {row.cells.map((c) => (
                  <TableCell key={c.permission}>
                    {c.granted ? (
                      <span className="inline-flex flex-col items-start text-sm">
                        <Check className="size-4 text-green-600" aria-label="Có quyền" />
                        {c.scope && <span className="text-xs text-muted-foreground">Trong showroom được gán</span>}
                      </span>
                    ) : (
                      <Minus className="size-4 text-muted-foreground" aria-label="Không có quyền" />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}