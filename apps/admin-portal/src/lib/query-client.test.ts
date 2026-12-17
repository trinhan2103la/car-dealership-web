import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error';
import { makeQueryClient, retryDelay, shouldRetry } from './query-client';

const err = (status: number, retryAfterSeconds?: number) => new ApiError({ title: 't', status }, retryAfterSeconds);

describe('shouldRetry', () => {
  it('thử lại lỗi mạng, 5xx, 408, 429 tối đa 2 lần', () => {
    expect(shouldRetry(0, err(0))).toBe(true);
    expect(shouldRetry(0, err(503))).toBe(true);
    expect(shouldRetry(1, err(408))).toBe(true);
    expect(shouldRetry(0, err(429))).toBe(true);
    expect(shouldRetry(2, err(503))).toBe(false);
  });

  it('không thử lại 400, 401, 403, 404, 409', () => {
    for (const status of [400, 401, 403, 404, 409]) {
      expect(shouldRetry(0, err(status))).toBe(false);
    }
  });
});

describe('retryDelay', () => {
  it('429 dùng Retry-After (tối đa 30 s); còn lại backoff 1 s, 2 s', () => {
    expect(retryDelay(0, err(429, 5))).toBe(5000);
    expect(retryDelay(0, err(429, 120))).toBe(30_000);
    expect(retryDelay(0, err(503))).toBe(1000);
    expect(retryDelay(1, err(503))).toBe(2000);
  });
});

describe('makeQueryClient', () => {
  it('mutation không tự thử lại', () => {
    expect(makeQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});