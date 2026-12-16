/**
 * Showroom công khai như BFF `GET /api/public/showrooms` trả về (Core: Showroom Active, sắp theo tên; Req 1.7, 4.1).
 * Hàm parse thuần (không fetch) để dùng chung cho server và test. Dữ liệu ngoài là `unknown`: bỏ mọi thứ sai kiểu.
 */
export interface DayHours {
  day: string;
  closed: boolean;
  open?: string;
  close?: string;
}

export interface PublicShowroom {
  id: string;
  name: string;
  address: string;
  province?: string;
  /** Normalized_Phone (+84...), dùng với `formatPhoneDisplay` / `telHref`. */
  phone?: string;
  email?: string;
  latitude?: number;
  longitude?: number;
  openingHours: DayHours[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const coord = (value: unknown, limit: number): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit ? value : undefined;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

function parseDayHours(value: unknown): DayHours[] {
  if (!isRecord(value)) {
    return [];
  }
  const day = text(value.day);
  return day
    ? [{ day, closed: value.closed === true, open: text(value.open), close: text(value.close) }]
    : [];
}

/** Bỏ showroom thiếu id, tên hoặc địa chỉ (không đủ để hiển thị). Không bao giờ ném lỗi. */
export function parsePublicShowrooms(body: unknown): PublicShowroom[] {
  if (!Array.isArray(body)) {
    return [];
  }
  return body.filter(isRecord).flatMap((item): PublicShowroom[] => {
    const id = text(item.id);
    const name = text(item.name);
    const address = text(item.address);
    if (!id || !name || !address) {
      return [];
    }
    return [
      {
        id,
        name,
        address,
        province: text(item.province),
        phone: text(item.phone),
        email: text(item.email),
        latitude: coord(item.latitude, 90),
        longitude: coord(item.longitude, 180),
        openingHours: Array.isArray(item.openingHours) ? item.openingHours.flatMap(parseDayHours) : [],
      },
    ];
  });
}
