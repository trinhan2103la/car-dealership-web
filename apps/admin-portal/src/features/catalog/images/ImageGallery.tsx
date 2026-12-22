import { Button } from '@car-dealership/ui/components/button';
import { Input } from '@car-dealership/ui/components/input';
import { cn } from '@car-dealership/ui/lib/utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, GripVertical, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CarIllustration } from '@/components/CarIllustration';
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

const TOOL =
  'size-7 rounded-md border bg-white/90 p-0 shadow-xs hover:bg-white';

/**
 * Lưới ảnh theo thiết kế: kéo thả HOẶC nút Lên/Xuống (dùng được bằng bàn phím), chọn đúng một ảnh cover, sửa alt, xóa có
 * xác nhận. Thứ tự và cover chỉ gửi khi bấm "Lưu thứ tự" (PUT .../images/order).
 */
export function ImageGallery({
  carModelId,
  images,
}: {
  carModelId: string;
  images: VehicleImage[];
}) {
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
    order.join() !== serverOrder.map((i) => i.id).join() ||
    cover !== serverOrder.find((i) => i.isCover)?.id;
  const refresh = () =>
    void queryClient.invalidateQueries({
      queryKey: ['car-models', carModelId],
    });

  const save = useMutation({
    mutationFn: () =>
      api.put(`/api/admin/car-models/${carModelId}/images/order`, {
        imageIds: order,
        coverImageId: cover ?? null,
      }),
    onSuccess: () => {
      notifySuccess('Đã lưu thứ tự ảnh.');
      refresh();
    },
    onError: (e) => {
      notifyError(e);
      refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (img: VehicleImage) =>
      api.delete(`/api/admin/car-models/${carModelId}/images/${img.id}`),
    onSuccess: () => {
      notifySuccess('Đã xóa ảnh.');
      refresh();
    },
    onError: (e) => {
      notifyError(e);
      refresh();
    },
    onSettled: () => setDeleting(null),
  });

  if (images.length === 0)
    return <p className="text-sm text-muted-foreground">Chưa có ảnh.</p>;

  return (
    <div className="grid gap-3">
      <ul
        className="m-0 grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fill,minmax(210px,1fr))]"
        aria-label="Danh sách ảnh"
      >
        {order.map((id, index) => {
          const img = byId.get(id);
          if (!img) return null;
          const url = imageUrl(carModelId, img.storageKey, 'sm');
          return (
            <li
              key={id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null)
                  setOrder((o) => moveItem(o, dragIndex, index));
                setDragIndex(null);
              }}
              className={cn(
                'relative overflow-hidden rounded-xl border bg-card',
                cover === id &&
                  'border-primary shadow-[0_0_0_2px_rgba(37,99,235,.35)]',
              )}
            >
              <div className="absolute inset-x-1.5 top-1.5 z-10 flex justify-between gap-1">
                <span
                  className={cn(TOOL, 'grid cursor-grab place-items-center')}
                  aria-hidden
                  title="Kéo để sắp xếp"
                >
                  <GripVertical className="size-4" />
                </span>
                <span className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    className={TOOL}
                    disabled={index === 0}
                    onClick={() =>
                      setOrder((o) => moveItem(o, index, index - 1))
                    }
                    aria-label={`Chuyển ảnh ${index + 1} lên`}
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={TOOL}
                    disabled={index === order.length - 1}
                    onClick={() =>
                      setOrder((o) => moveItem(o, index, index + 1))
                    }
                    aria-label={`Chuyển ảnh ${index + 1} xuống`}
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={TOOL}
                    onClick={() => setDeleting(img)}
                    aria-label={`Xóa ảnh ${index + 1}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </span>
              </div>
              <div className="aspect-[16/10] bg-muted">
                {url ? (
                  <img
                    src={url}
                    alt={img.alt}
                    className="size-full object-cover"
                  />
                ) : (
                  <CarIllustration className="size-full" />
                )}
              </div>
              <div className="grid gap-1.5 p-2.5 text-[12.5px]">
                <AltEditor
                  carModelId={carModelId}
                  image={img}
                  onSaved={refresh}
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name="cover"
                      checked={cover === id}
                      onChange={() => setCover(id)}
                    />
                    {cover === id ? (
                      <span className="rounded-full bg-blue-100 px-2 py-px font-semibold text-blue-700">
                        Cover
                      </span>
                    ) : (
                      'Đặt làm cover'
                    )}
                  </label>
                  <span className="text-muted-foreground">#{index + 1}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        <Button
          onClick={() => save.mutate()}
          disabled={!dirty || save.isPending}
        >
          {save.isPending ? 'Đang lưu…' : 'Lưu thứ tự'}
        </Button>
        <Button
          variant="outline"
          disabled={!dirty}
          onClick={() => {
            setOrder(serverOrder.map((i) => i.id));
            setCover(serverOrder.find((i) => i.isCover)?.id);
          }}
        >
          Hoàn tác
        </Button>
      </div>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Xóa ảnh"
        entityName={deleting?.alt || 'Ảnh đã chọn'}
        consequence="Ảnh bị gỡ khỏi website ngay và file được xóa khỏi lưu trữ."
        confirmLabel="Xóa ảnh"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

function AltEditor({
  carModelId,
  image,
  onSaved,
}: {
  carModelId: string;
  image: VehicleImage;
  onSaved: () => void;
}) {
  const [alt, setAlt] = useState(image.alt ?? '');
  useEffect(() => setAlt(image.alt ?? ''), [image.alt]);
  const error = altError(alt);
  const save = useMutation({
    mutationFn: () =>
      api.put(`/api/admin/car-models/${carModelId}/images/${image.id}`, {
        alt: alt.trim(),
      }),
    onSuccess: () => {
      notifySuccess('Đã lưu mô tả ảnh.');
      onSaved();
    },
    onError: (e) => notifyError(e),
  });
  const changed = !error && alt.trim() !== (image.alt ?? '');
  return (
    <div className="grid gap-1">
      <div className="flex gap-1.5">
        <Input
          value={alt}
          maxLength={LIMITS.imageAltMax}
          placeholder="Alt text (5–150 ký tự)"
          aria-label={`Mô tả ảnh (alt) ${image.id}`}
          aria-invalid={!!error}
          onChange={(e) => setAlt(e.target.value)}
          className={cn('h-8 text-[12.5px]', error && 'border-destructive')}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-2"
          disabled={!changed || save.isPending}
          onClick={() => save.mutate()}
        >
          Lưu mô tả
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
