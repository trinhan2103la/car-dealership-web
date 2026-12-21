import { describe, expect, it } from 'vitest';
import vectors from '../../../../packages/contracts/test-vectors/phone.json';
import { normalizePhone } from './phone';

describe('normalizePhone (test vector dùng chung với Core_API)', () => {
  it.each(vectors.valid)('chấp nhận %j', ({ input, normalized }) => {
    expect(normalizePhone(input)).toBe(normalized);
  });
  it.each(vectors.invalid as string[])('từ chối %j', (input) => {
    expect(normalizePhone(input)).toBeUndefined();
  });
});