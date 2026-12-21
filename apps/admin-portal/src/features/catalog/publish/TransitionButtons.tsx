import { Button } from '@car-dealership/ui/components/button';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import type { CatalogStatus } from '../types';
import { actionsFor, type TransitionAction } from './publishRules';

/** Nút chuyển trạng thái theo trạng thái hiện tại. Không có Permission `Catalog.Publish` thì không hiện nút. */
export function TransitionButtons({
  status,
  entityName,
  canPublish,
  pending,
  onTransition,
}: {
  status: CatalogStatus;
  entityName: string;
  canPublish: boolean;
  pending?: boolean;
  onTransition: (to: CatalogStatus) => void;
}) {
  const [confirming, setConfirming] = useState<TransitionAction | null>(null);
  if (!canPublish) return null;
  return (
    <>
      {actionsFor(status).map((a) => (
        <Button
          key={a.to}
          size="sm"
          variant={a.to === 'Published' ? 'default' : 'outline'}
          disabled={pending}
          onClick={() => (a.confirm ? setConfirming(a) : onTransition(a.to))}
        >
          {a.label}
        </Button>
      ))}
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(o) => !o && setConfirming(null)}
        title={`${confirming?.label ?? ''} mục này`}
        entityName={entityName}
        consequence="Mục lưu trữ không thể chuyển sang trạng thái khác nữa."
        confirmLabel={confirming?.label}
        destructive={confirming?.destructive}
        pending={pending}
        onConfirm={() => {
          if (confirming) onTransition(confirming.to);
          setConfirming(null);
        }}
      />
    </>
  );
}