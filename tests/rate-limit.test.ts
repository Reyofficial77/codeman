import { describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimit } from '@/lib/rate-limit';

describe('rate-limit', () => {
  it('allows 30 requests per hour and blocks the 31st', () => {
    resetRateLimit('test-ip');
    const now = 1_700_000_000_000;
    for (let i = 0; i < 30; i++) {
      const res = checkRateLimit('test-ip', 30, 3_600_000, now + i * 1000);
      expect(res.allowed).toBe(true);
    }

    const blocked = checkRateLimit('test-ip', 30, 3_600_000, now + 40_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});
