import { dayNumber } from './dates';

/** Toi da 366 ngay tinh ca hai bien (Req 20.4). */
export const MAX_RANGE_DAYS = 366;

export type RangeRule =
  | 'invalid'
  | 'start_after_end'
  | 'end_after_today'
  | 'too_long';

export type RangeCheck =
  | { valid: true }
  | { valid: false; rule: RangeRule; message: string };

export const RANGE_MESSAGE: Record<RangeRule, string> = {
  invalid: 'Hãy chọn ngày bắt đầu và ngày kết thúc hợp lệ.',
  start_after_end: 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.',
  end_after_today: 'Ngày kết thúc không được sau hôm nay.',
  too_long: `Khoảng thời gian tối đa ${MAX_RANGE_DAYS} ngày (tính cả hai ngày biên).`,
};

/**
 * Kiểm tra khoảng tùy chọn (Req 20.4, 20.13): hợp lệ khi `start <= end <= today` và không quá 366 ngày tính cả hai biên.
 * Ngày dạng `YYYY-MM-DD`, `today` theo giờ Việt Nam; vi phạm thì trả quy tắc đầu tiên bị phá.
 */
export function validateRange(input: {
  start: string;
  end: string;
  today: string;
}): RangeCheck {
  const s = dayNumber(input.start);
  const e = dayNumber(input.end);
  const t = dayNumber(input.today);
  const fail = (rule: RangeRule): RangeCheck => ({
    valid: false,
    rule,
    message: RANGE_MESSAGE[rule],
  });
  if (s === null || e === null || t === null) return fail('invalid');
  if (s > e) return fail('start_after_end');
  if (e > t) return fail('end_after_today');
  if (e - s + 1 > MAX_RANGE_DAYS) return fail('too_long');
  return { valid: true };
}

/** Chi goi `fetcher` khi khoang hop le (Req 20.13); sai thi khong goi gi va tra ve quy tac bi vi pham. */
export function fetchIfValid(
  input: { start: string; end: string; today: string },
  fetcher: (range: { from: string; to: string }) => void,
): RangeCheck {
  const check = validateRange(input);
  if (check.valid) fetcher({ from: input.start, to: input.end });
  return check;
}
