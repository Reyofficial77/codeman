import { describe, expect, it } from 'vitest';
import {
  MAX_TITLE_LENGTH,
  MAX_TOTAL_CHARS,
  parseEditorsParam,
  parseLayoutParam,
  validateEmail,
  validateEmbedHeight,
  validatePassword,
  validatePenPayload,
} from '@/lib/validation';

describe('validation', () => {
  it('accepts valid pen payload and normalizes empty title', () => {
    const res = validatePenPayload({ html: '<p>Hi</p>', css: '', js: '', title: '   ' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.title).toBe('Untitled');
    }
  });

  it('rejects total code exceeding 1,000,000 characters', () => {
    const huge = 'a'.repeat(MAX_TOTAL_CHARS + 1);
    const res = validatePenPayload({ html: huge, css: '', js: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('LIMIT_EXCEEDED');
    }
  });

  it('rejects title longer than 100 characters', () => {
    const res = validatePenPayload({ title: 'x'.repeat(MAX_TITLE_LENGTH + 1) });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('TITLE_TOO_LONG');
    }
  });

  it('parses layout and editors query params', () => {
    expect(parseLayoutParam('right')).toBe('right');
    expect(parseLayoutParam('top')).toBe('top');
    expect(parseLayoutParam('unknown')).toBe('left');
    expect(parseEditorsParam('1010')).toEqual({ html: true, css: false, js: true });
    expect(parseEditorsParam('invalid')).toEqual({ html: true, css: true, js: true });
  });

  it('validates embed height, email, and password', () => {
    expect(validateEmbedHeight(300)).toEqual({ ok: true, height: 300 });
    expect(validateEmbedHeight(100).ok).toBe(false);
    expect(validateEmbedHeight(2000).ok).toBe(false);
    expect(validateEmail('user@codeman.web.id')).toBe(true);
    expect(validateEmail('not-an-email')).toBe(false);
    expect(validatePassword('secret12')).toBe(true);
    expect(validatePassword('short')).toBe(false);
  });
});
