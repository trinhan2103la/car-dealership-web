import * as fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { dayNumber, fromDayNumber } from './dates';
import { fetchIfValid, MAX_RANGE_DAYS, validateRange } from './validate-range';

/**
 * Feature: car-dealership-platform, Property 30: Kiem tra khoang thoi gian tuy chon
 * Validates: Requirements 20.4, 20.13
 */

// Ngay tu 2019-01-01 den 2032-12-31 (qua nhieu ranh gioi nam va nam nhuan, gom 29/02/2024 va 29/02/2028).
const MIN_DAY = dayNumber('2019-01-01') as number;
const MAX_DAY = dayNumber('2032-12-31') as number;
const day = fc.integer({ min: MIN_DAY, max: MAX_DAY });
// Lech nho quanh bien (0, 1, 365, 366, 367) de cac nhanh bien duoc cham thuong xuyen.
const edgeOffset = fc.constantFrom(-2, -1, 0, 1, 2, 364, 365, 366, 367, 368);

const triple = fc.oneof(
  // ngau nhien hoan toan
  fc.record({ s: day, e: day, t: day }),
  // quanh bien start/end/today
  fc
    .record({ t: day, a: edgeOffset, b: edgeOffset })
    .map(({ t, a, b }) => ({ t, e: t + a - 1, s: t + a - 1 - b })),
  // end = today, do dai quanh 366
  fc
    .record({ t: day, len: fc.integer({ min: 360, max: 372 }) })
    .map(({ t, len }) => ({ t, e: t, s: t - len + 1 })),
);

// Cac gia tri ngoai [MIN_DAY, MAX_DAY] van la ngay hop le o dang chuoi, nen khong lam sai oracle.
const inDomain = ({ s, e, t }: { s: number; e: number; t: number }) =>
  [s, e, t].every((n) => n >= 0 && n <= 2_932_896);

/** Oracle doc lap: start <= end <= today va end - start + 1 <= 366. */
const expectedValid = (s: number, e: number, t: number) =>
  s <= e && e <= t && e - s + 1 <= MAX_RANGE_DAYS;

describe('Property 30: validateRange', () => {
  it('hop le khi va chi khi start <= end <= today va khong qua 366 ngay (tinh ca hai bien)', () => {
    fc.assert(
      fc.property(triple.filter(inDomain), ({ s, e, t }) => {
        const result = validateRange({
          start: fromDayNumber(s),
          end: fromDayNumber(e),
          today: fromDayNumber(t),
        });
        expect(result.valid).toBe(expectedValid(s, e, t));
      }),
      { numRuns: 2000 },
    );
  });

  it('khoang sai tra ve dung quy tac dau tien bi pha: start > end, roi end > today, roi qua 366 ngay', () => {
    fc.assert(
      fc.property(triple.filter(inDomain), ({ s, e, t }) => {
        const result = validateRange({
          start: fromDayNumber(s),
          end: fromDayNumber(e),
          today: fromDayNumber(t),
        });
        if (result.valid) return;
        const rule =
          s > e ? 'start_after_end' : e > t ? 'end_after_today' : 'too_long';
        expect(result).toMatchObject({ valid: false, rule });
        expect(result.message.length).toBeGreaterThan(0);
      }),
      { numRuns: 2000 },
    );
  });

  it('khoang sai KHONG goi fetcher; khoang hop le goi dung mot lan voi dung from/to', () => {
    fc.assert(
      fc.property(triple.filter(inDomain), ({ s, e, t }) => {
        const fetcher = vi.fn();
        const start = fromDayNumber(s);
        const end = fromDayNumber(e);
        const check = fetchIfValid(
          { start, end, today: fromDayNumber(t) },
          fetcher,
        );
        if (expectedValid(s, e, t)) {
          expect(check.valid).toBe(true);
          expect(fetcher).toHaveBeenCalledTimes(1);
          expect(fetcher).toHaveBeenCalledWith({ from: start, to: end });
        } else {
          expect(check.valid).toBe(false);
          expect(fetcher).not.toHaveBeenCalled();
        }
      }),
      { numRuns: 2000 },
    );
  });

  it('chuoi khong phai ngay hop le luon bi tu choi va khong goi fetcher', () => {
    const bad = fc.oneof(
      fc.string().filter((v) => dayNumber(v) === null),
      fc.constantFrom(
        '',
        '2026-13-01',
        '2026-02-30',
        '2026-2-3',
        '26-01-01',
        '2026/01/01',
        '2026-01-01T00:00',
      ),
    );
    fc.assert(
      fc.property(bad, day, (value, d) => {
        const fetcher = vi.fn();
        const good = fromDayNumber(d);
        for (const [start, end] of [
          [value, good],
          [good, value],
        ]) {
          expect(
            fetchIfValid({ start, end, today: good }, fetcher),
          ).toMatchObject({ valid: false, rule: 'invalid' });
        }
        expect(fetcher).not.toHaveBeenCalled();
      }),
      { numRuns: 500 },
    );
  });
});
