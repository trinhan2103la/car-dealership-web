import { Input } from '@car-dealership/ui/components/input';
import { Label } from '@car-dealership/ui/components/label';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Upload } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { notifyError, notifySuccess } from '@/components/feedback/toast';
import { errorMessage } from '@/lib/api/problem';
import { uploadForm } from '@/lib/api/upload';
import { LIMITS } from '@/lib/limits';
import { ACCEPTED_TYPES, altError, validateImageFile } from './imageRules';

interface Item {
  name: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

/**
 * Khu thả ảnh theo thiết kế (viền nét đứt, kéo thả hoặc bấm chọn). Kiểm sớm loại/kích thước ở client rồi gửi lần lượt
 * từng ảnh qua BFF (BFF xử lý sang WebP 3 kích thước); file lỗi bị từ chối riêng kèm lý do, file hợp lệ vẫn được nhận.
 */
export function ImageUploader({
  carModelId,
  currentCount,
}: {
  carModelId: string;
  currentCount: number;
}) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const remaining = LIMITS.imageMaxCount - currentCount;
  const busy = items.some((i) => i.status === 'uploading');
  const altProblem = alt.trim() ? altError(alt) : undefined;
  const disabled = busy || remaining <= 0 || !!altProblem;

  const update = (index: number, patch: Partial<Item>) =>
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, ...patch } : it)),
    );

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const bad: string[] = [];
    const ok: File[] = [];
    for (const f of Array.from(files)) {
      const err = validateImageFile(f);
      if (err) bad.push(err);
      else ok.push(f);
    }
    if (ok.length > remaining) {
      bad.push(
        `Chỉ còn chỗ cho ${Math.max(remaining, 0)} ảnh (tối đa ${LIMITS.imageMaxCount} ảnh mỗi mẫu xe).`,
      );
      ok.length = Math.max(remaining, 0);
    }
    setRejected(bad);
    setItems(
      ok.map((f) => ({
        name: f.name,
        progress: 0,
        status: 'uploading' as const,
      })),
    );
    let success = 0;
    for (const [i, file] of ok.entries()) {
      const form = new FormData();
      form.append('file', file);
      if (alt.trim()) form.append('alt', alt.trim());
      try {
        await uploadForm(
          `/api/admin/car-models/${carModelId}/images`,
          form,
          (p) => update(i, { progress: p }),
        );
        update(i, { status: 'done', progress: 1 });
        success++;
      } catch (error) {
        update(i, { status: 'error', error: errorMessage(error) });
        notifyError(error, `${file.name}: ${errorMessage(error)}`);
      }
    }
    if (success) {
      notifySuccess(`Đã tải lên ${success} ảnh.`);
      void queryClient.invalidateQueries({
        queryKey: ['car-models', carModelId],
      });
    }
    if (input.current) input.current.value = '';
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!disabled) void onFiles(e.dataTransfer.files);
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h2 className="text-[15px] font-bold">Thư viện ảnh</h2>
          <p className="text-[13px] text-muted-foreground">
            Tối đa {LIMITS.imageMaxCount} ảnh · JPEG/PNG/WebP ≤ 5 MB · kéo để
            đổi thứ tự. Mỗi ảnh cần alt 5–150 ký tự để xuất bản.
          </p>
        </div>
        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
          {currentCount} / {LIMITS.imageMaxCount}
        </span>
      </div>

      <div className="grid max-w-sm gap-1.5">
        <Label htmlFor="upload-alt">Mô tả ảnh (alt, tùy chọn)</Label>
        <Input
          id="upload-alt"
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          maxLength={LIMITS.imageAltMax}
          aria-invalid={!!altProblem}
        />
        {altProblem && <p className="text-sm text-destructive">{altProblem}</p>}
      </div>

      <label
        htmlFor="upload-file"
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`grid cursor-pointer justify-items-center gap-1 rounded-[14px] border-2 border-dashed px-6 py-[26px] text-center text-muted-foreground transition ${
          over
            ? 'border-primary bg-blue-50 text-primary'
            : 'border-input bg-[#fbfcfe] hover:border-primary hover:bg-blue-50 hover:text-primary'
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      >
        <Upload className="size-6 text-primary" aria-hidden />
        <b className="text-foreground">Kéo thả ảnh vào đây hoặc bấm để chọn</b>
        <span className="text-[13px]">
          Chọn ảnh (JPEG, PNG, WebP, tối đa 5 MB). Có thể chọn nhiều file cùng
          lúc.
        </span>
        <input
          ref={input}
          id="upload-file"
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(',')}
          disabled={disabled}
          onChange={(e) => void onFiles(e.target.files)}
          className="sr-only"
        />
      </label>

      {rejected.length > 0 && (
        <ul role="alert" className="grid gap-1.5">
          {rejected.map((r) => (
            <li
              key={r}
              className="flex items-start gap-2 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800"
            >
              <AlertTriangle className="mt-0.5 size-4 flex-none" aria-hidden />{' '}
              {r}
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <ul className="grid gap-2" aria-live="polite">
          {items.map((it, i) => (
            <li
              key={`${it.name}-${i}`}
              className="grid gap-1.5 rounded-[14px] border bg-card px-3 py-2.5 text-sm"
            >
              <div className="flex justify-between gap-2">
                <span className="truncate font-mono text-[12.5px]">
                  {it.name}
                </span>
                <span className="text-[13px] tabular-nums text-muted-foreground">
                  {it.status === 'done'
                    ? 'Xong'
                    : it.status === 'error'
                      ? `Lỗi: ${it.error}`
                      : `Đang tải ${Math.round(it.progress * 100)}%`}
                </span>
              </div>
              <progress
                value={it.progress}
                max={1}
                className="h-1.5 w-full"
                aria-label={`Tiến trình ${it.name}`}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
