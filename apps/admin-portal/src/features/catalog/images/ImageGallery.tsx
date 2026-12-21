import { Button } from '@car-dealership/ui/components/button';
import { Input } from '@car-dealership/ui/components/input';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { api } from '@/lib/api/client';
import { imageUrl } from '@/lib/image-url';
import { LIMITS } from '@/lib/limits';
import type { VehicleImage } from '../types';
import { altError, moveItem } from './imageRules';

function sorted(images: VehicleImage[]) {
  return [...images].sort((a, b) => a.displayOrder - b.displayOrder);
}

/**
 * Sắp xếp ảnh bằng kéo thả HOẶC nút Lên/Xuống (dùng được bằng bàn phím), chọn đúng một ảnh cover, sửa alt, xóa có xác
 * nhận. Thứ tự và cover chỉ gửi khi bấm "Lưu thứ tự" (PUT .../images/order).
 */
export function ImageGallery({ carModelId, images }: { carModelId: string; images: VehicleImage[] }) {
  const queryClient = useQueryClient();
  const serverOrder = useMemo(() => sorted(images), [images]);
  const [order, setOrder] = useState(serverOrder.map((i) => i.id));
  const [cover, setCover] = useState(serverOrder.find((i) => i.isCover)?.id);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<VehicleImage | null>(null);

  useEffect(() => {
    setOrder(serverOrder.map((i) => i.id));
    setCover(serverOrder.find((i) => i.isCover)?.id);
  }, [serverOrder]);

  const byId = useMemo(() => new Map(images.map((i) => [i.id, i])), [images]);
  const dirty =
    order.join() !== serverOrder.map((i) => i.id).join() || cover !== serverOrder.find((i) => i.isCover)?.id;
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['car-models', carModelId] });

  const save = useMutation({
    mutationFn: () => api.put(`/api/admin/car-models/${carModelId}/images/order`, { imageIds: order, coverImageId: cover ?? null }),
    onSuccess: () => { notifySuccess('Đã lưu thứ tự ảnh.'); refresh(); },
    onError: (e) => { notifyError(e); refresh(); },
  });
  const remove = useMutation({
    mutationFn: (img: VehicleImage) => api.delete(`/api/admin/car-models/${carModelId}/images/${img.id}`),
    onSuccess: () => { notifySuccess('Đã xóa ảnh.'); refresh(); },
    onError: (e) => { notifyError(e); refresh(); },
    onSettled: () => setDeleting(null),
  });

  if (images.length === 0) return <p className="text-sm text-muted-foreground">Chưa có ảnh.</p>;

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2" aria-label="Danh sách ảnh">
        {order.map((id, index) => {
          const img = byId.get(id);
          if (!img) return null;
          return (
            <li
              key={id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (dragIndex !== null) setOrder((o) => moveItem(o, dragIndex, index)); setDragIndex(null); }}
              className="flex flex-wrap items-center gap-3 rounded-md border p-2"
            >
              <div className="size-16 shrink-0 overflow-hidden rounded bg-muted">
                {imageUrl(carModelId, img.storageKey) && <img src={imageUrl(carModelId, img.storageKey)} alt={img.alt} className="size-full object-cover" />}
              </div>
              <AltEditor carModelId={carModelId} image={img} onSaved={refresh} />
              <label className="flex items-center gap-1 text-sm">
                <input type="radio" name="cover" checked={cover === id} onChange={() => setCover(id)} />
                Ảnh bìa
              </label>
              <div className="ml-auto flex gap-1">
                <Button type="button" size="sm" variant="outline" disabled={index === 0} onClick={() => setOrder((o) => moveItem(o, index, index - 1))} aria-label={`Chuyển ảnh ${index + 1} lên`}>
                  Lên
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={index === order.length - 1} onClick={() => setOrder((o) => moveItem(o, index, index + 1))} aria-label={`Chuyển ảnh ${index + 1} xuống`}>
                  Xuống
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setDeleting(img)} aria-label={`Xóa ảnh ${index + 1}`}>
                  Xóa
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        <Button onClick={() => save.mutate()} disabled={!dirty || save.isPending}>
          {save.isPending ? 'Đang lưu…' : 'Lưu thứ tự'}
        </Button>
        <Button variant="outline" disabled={!dirty} onClick={() => { setOrder(serverOrder.map((i) => i.id)); setCover(serverOrder.find((i) => i.isCover)?.id); }}>
          Hoàn tác
        </Button>
      </div>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Xóa ảnh"
        entityName={deleting?.alt || 'Ảnh đã chọn'}
        consequence="Ảnh sẽ bị xóa khỏi mẫu xe và không khôi phục được."
        confirmLabel="Xóa ảnh"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

function AltEditor({ carModelId, image, onSaved }: { carModelId: string; image: VehicleImage; onSaved: () => void }) {
  const [alt, setAlt] = useState(image.alt ?? '');
  useEffect(() => setAlt(image.alt ?? ''), [image.alt]);
  const error = altError(alt);
  const save = useMutation({
    mutationFn: () => api.put(`/api/admin/car-models/${carModelId}/images/${image.id}`, { alt: alt.trim() }),
    onSuccess: () => { notifySuccess('Đã lưu mô tả ảnh.'); onSaved(); },
    onError: (e) => notifyError(e),
  });
  return (
    <div className="flex min-w-60 flex-1 flex-col gap-1">
      <div className="flex gap-2">
        <Input value={alt} maxLength={LIMITS.imageAltMax} aria-label={`Mô tả ảnh (alt) ${image.id}`} aria-invalid={!!error} onChange={(e) => setAlt(e.target.value)} />
        <Button type="button" size="sm" variant="outline" disabled={!!error || alt.trim() === (image.alt ?? '') || save.isPending} onClick={() => save.mutate()}>
          Lưu mô tả
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}