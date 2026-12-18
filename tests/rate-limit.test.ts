import { describe, expect, it } from 'vitest';
import {
  checkRateLimit,
  getRateLimitBucketCount,
  resetRateLimit,
} from '@/lib/rate-limit';

describe('rate-limit', () => {
  it('allows 30 requests per hour and blocks the 31st', () => {
    resetRateLimit();
    const now = 1_700_000_000_000;
    for (let i = 0; i < 30; i++) {
      const res = checkRateLimit('test-ip', 30, 3_600_000, now + i * 1000);
      expect(res.allowed).toBe(true);
    }

    const blocked = checkRateLimit('test-ip', 30, 3_600_000, now + 40_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it('caps tracked buckets to prevent memory exhaustion', () => {
    resetRateLimit();
    const now = 1_700_000_000_000;
    for (let i = 0; i < 10_050; i++) {
      checkRateLimit(`ip-${i}`, 5, 60_000, now + i);
    }
    expect(getRateLimitBucketCount()).toBeLessThanOrEqual(10_000);
  });
});
