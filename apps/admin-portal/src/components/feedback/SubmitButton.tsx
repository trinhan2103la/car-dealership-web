import { Button } from '@car-dealership/ui/components/button';
import { Loader2 } from 'lucide-react';
import type { ComponentProps } from 'react';

/** Nút gửi form: disabled + spinner khi đang gọi để không gửi hai lần. */
export function SubmitButton({
  pending,
  children,
  pendingLabel = 'Đang lưu…',
  ...props
}: ComponentProps<typeof Button> & { pending?: boolean; pendingLabel?: string }) {
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending || undefined} {...props}>
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending ? pendingLabel : children}
    </Button>
  );
}