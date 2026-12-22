import { CheckCircle2, XCircle } from 'lucide-react';
import type { PublishRule } from '../types';
import { ruleLabel } from './publishRules';

/** Checklist điều kiện xuất bản: đạt ✓ / chưa đạt ✗. Chỉ cần liệt kê tất cả quy tắc server trả về. */
export function PublishChecklist({ rules, title }: { rules: PublishRule[]; title?: string }) {
  if (rules.length === 0) return null;
  return (
    <section aria-label={title ?? 'Điều kiện xuất bản'}>
      {title && <h3 className="mb-2 text-sm font-medium">{title}</h3>}
      <ul className="flex flex-col gap-1 text-sm">
        {rules.map((r) => (
          <li key={r.code} className="flex items-center gap-2">
            {r.passed ? (
              <CheckCircle2 className="size-4 text-green-600" aria-label="Đạt" />
            ) : (
              <XCircle className="size-4 text-destructive" aria-label="Chưa đạt" />
            )}
            <span className={r.passed ? 'text-muted-foreground' : 'text-destructive'}>{ruleLabel(r)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}