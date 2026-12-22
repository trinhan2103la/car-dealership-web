import { Check, X } from 'lucide-react';
import type { PublishRule } from '../types';
import { ruleLabel } from './publishRules';

/** Checklist điều kiện xuất bản theo thiết kế: vòng tròn xanh (đạt) / đỏ (chưa đạt) kèm nhãn tiếng Việt. */
export function PublishChecklist({ rules, title }: { rules: PublishRule[]; title?: string }) {
  if (rules.length === 0) return null;
  return (
    <section aria-label={title ?? 'Điều kiện xuất bản'}>
      {title && <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</h3>}
      <ul className="m-0 grid list-none gap-2 p-0 text-[13.5px]">
        {rules.map((r) => (
          <li key={r.code} className="flex items-start gap-2.5">
            <span
              className={`mt-px grid size-5 flex-none place-items-center rounded-full ${r.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
            >
              {r.passed ? <Check className="size-3.5" strokeWidth={2.5} aria-label="Đạt" /> : <X className="size-3.5" strokeWidth={2.5} aria-label="Chưa đạt" />}
            </span>
            <span className={r.passed ? 'text-muted-foreground' : 'font-semibold'}>{ruleLabel(r)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}