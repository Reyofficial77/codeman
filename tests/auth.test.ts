import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from '@/lib/auth';

describe('auth', () => {
  it('hashes and verifies passwords with scrypt', () => {
    const hash = hashPassword('correct-horse-battery');
    expect(verifyPassword('correct-horse-battery', hash)).toBe(true);
    expect(verifyPassword('wrong-password', hash)).toBe(false);
    expect(verifyPassword('anything', null)).toBe(false);
  });

  it('signs, verifies, and rejects tampered or expired tokens', () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken(
      { id: 'user-1', email: 'dev@codeman.web.id', name: 'Dev', avatarUrl: null },
      now
    );

    const verified = verifySessionToken(token, now + 10_000);
    expect(verified?.sub).toBe('user-1');
    expect(verified?.email).toBe('dev@codeman.web.id');

    const tampered = `${token.slice(0, -1)}X`;
    expect(verifySessionToken(tampered, now + 10_000)).toBeNull();

    const expired = verifySessionToken(token, now + 31 * 24 * 60 * 60 * 1000);
    expect(expired).toBeNull();
  });
});
