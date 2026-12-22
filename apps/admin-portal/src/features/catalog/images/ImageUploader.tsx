import { Input } from '@car-dealership/ui/components/input';
import { Label } from '@car-dealership/ui/components/label';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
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

/** Chọn nhiều ảnh, kiểm sớm, gửi lần lượt từng ảnh qua BFF (BFF xử lý sang WebP 3 kích thước) với thanh tiến trình. */
export function ImageUploader({ carModelId, currentCount }: { carModelId: string; currentCount: number }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const remaining = LIMITS.imageMaxCount - currentCount;
  const busy = items.some((i) => i.status === 'uploading');
  const altProblem = alt.trim() ? altError(alt) : undefined;

  const update = (index: number, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));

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
      bad.push(`Chỉ còn chỗ cho ${Math.max(remaining, 0)} ảnh (tối đa ${LIMITS.imageMaxCount} ảnh mỗi mẫu xe).`);
      ok.length = Math.max(remaining, 0);
    }
    setRejected(bad);
    setItems(ok.map((f) => ({ name: f.name, progress: 0, status: 'uploading' as const })));
    let success = 0;
    for (const [i, file] of ok.entries()) {
      const form = new FormData();
      form.append('file', file);
      if (alt.trim()) form.append('alt', alt.trim());
      try {
        await uploadForm(`/api/admin/car-models/${carModelId}/images`, form, (p) => update(i, { progress: p }));
        update(i, { status: 'done', progress: 1 });
        success++;
      } catch (error) {
        update(i, { status: 'error', error: errorMessage(error) });
        notifyError(error, `${file.name}: ${errorMessage(error)}`);
      }
    }
    if (success) {
      notifySuccess(`Đã tải lên ${success} ảnh.`);
      void queryClient.invalidateQueries({ queryKey: ['car-models', carModelId] });
    }
    if (input.current) input.current.value = '';
  }

  return (
    <div className="flex flex-col gap-3 rounded-md border p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor="upload-alt">Mô tả ảnh (alt, tùy chọn)</Label>
          <Input id="upload-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={LIMITS.imageAltMax} className="w-72" aria-invalid={!!altProblem} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="upload-file">Chọn ảnh (JPEG, PNG, WebP, tối đa 5 MB)</Label>
          <input
            ref={input}
            id="upload-file"
            type="file"
            multiple
            accept={ACCEPTED_TYPES.join(',')}
            disabled={busy || remaining <= 0 || !!altProblem}
            onChange={(e) => void onFiles(e.target.files)}
            className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5"
          />
        </div>
      </div>
      {altProblem && <p className="text-sm text-destructive">{altProblem}</p>}
      <p className="text-sm text-muted-foreground">Đã có {currentCount}/{LIMITS.imageMaxCount} ảnh.</p>
      {rejected.length > 0 && (
        <ul role="alert" className="list-inside list-disc text-sm text-destructive">
          {rejected.map((r) => <li key={r}>{r}</li>)}
        </ul>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col gap-2" aria-live="polite">
          {items.map((it, i) => (
            <li key={`${it.name}-${i}`} className="flex items-center gap-3 text-sm">
              <span className="w-56 truncate">{it.name}</span>
              <progress value={it.progress} max={1} className="h-2 w-40" aria-label={`Tiến trình ${it.name}`} />
              <span>{it.status === 'done' ? 'Xong' : it.status === 'error' ? `Lỗi: ${it.error}` : `${Math.round(it.progress * 100)}%`}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}