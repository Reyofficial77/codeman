import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  getAuthSecret,
  hashPassword,
  safeEqual,
  sanitizeAvatarUrl,
  verifyPassword,
  verifyPasswordConstantTime,
  verifySessionToken,
} from '@/lib/auth';

describe('auth', () => {
  it('hashes and verifies passwords with scrypt and constant-time checks', () => {
    const hash = hashPassword('correct-horse-battery');
    expect(verifyPassword('correct-horse-battery', hash)).toBe(true);
    expect(verifyPassword('wrong-password', hash)).toBe(false);
    expect(verifyPassword('anything', null)).toBe(false);
    expect(verifyPasswordConstantTime('correct-horse-battery', hash)).toBe(true);
    expect(verifyPasswordConstantTime('wrong-password', null)).toBe(false);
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

  it('compares strings in constant time and sanitizes avatar URLs', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'ab')).toBe(false);

    expect(sanitizeAvatarUrl('https://avatars.githubusercontent.com/u/1')).toBe(
      'https://avatars.githubusercontent.com/u/1'
    );
    expect(sanitizeAvatarUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeAvatarUrl('http://insecure.example.org/a.png')).toBeNull();
  });

  it('fails closed in production when AUTH_SECRET is missing or short', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.AUTH_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      process.env.AUTH_SECRET = 'short';
      expect(() => getAuthSecret()).toThrow(/AUTH_SECRET/);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevSecret === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = prevSecret;
    }
  });
});
