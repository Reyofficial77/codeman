import { describe, expect, it } from 'vitest';
import {
  MAX_TITLE_LENGTH,
  MAX_TOTAL_CHARS,
  parseBackendLanguageParam,
  parseEditorsParam,
  parseLayoutParam,
  parsePenTypeParam,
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

  it('validates backend pen payloads and rejects unsupported languages', () => {
    const ok = validatePenPayload({
      kind: 'backend',
      language: 'python',
      code: 'print("hello")',
      title: 'Py Test',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.data).toMatchObject({
        kind: 'backend',
        language: 'python',
        code: 'print("hello")',
        html: '',
        css: '',
        js: '',
      });
    }

    const badLang = validatePenPayload({
      kind: 'backend',
      language: 'cobol',
      code: 'DISPLAY "HI".',
    });
    expect(badLang.ok).toBe(false);
    if (!badLang.ok) {
      expect(badLang.code).toBe('INVALID_LANGUAGE');
    }

    const tooBig = validatePenPayload({
      kind: 'backend',
      language: 'cpp',
      code: 'x'.repeat(MAX_TOTAL_CHARS + 1),
    });
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) {
      expect(tooBig.code).toBe('LIMIT_EXCEEDED');
    }

    expect(parsePenTypeParam('backend')).toBe('backend');
    expect(parsePenTypeParam('frontend')).toBe('frontend');
    expect(parsePenTypeParam('other')).toBeUndefined();
    expect(parseBackendLanguageParam('rust')).toBe('rust');
    expect(parseBackendLanguageParam('unknown')).toBeUndefined();
  });

  it('validates multi-file backend pen payloads and rejects duplicates or empty arrays', () => {
    const ok = validatePenPayload({
      kind: 'backend',
      language: 'python',
      files: [
        { id: 'f1', path: 'main.py', language: 'python', content: 'print(1)' },
        { id: 'f2', path: 'src/Main.java', language: 'java', content: 'class Main {}' },
      ],
      folders: ['src', 'empty-dir'],
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.data.files).toHaveLength(2);
      expect(ok.data.folders).toEqual(['empty-dir', 'src']);
    }

    const dup = validatePenPayload({
      kind: 'backend',
      files: [
        { id: 'f1', path: 'main.py', language: 'python', content: '' },
        { id: 'f2', path: 'MAIN.PY', language: 'python', content: '' },
      ],
    });
    expect(dup.ok).toBe(false);
    if (!dup.ok) {
      expect(dup.code).toBe('INVALID_FILES');
    }

    const empty = validatePenPayload({ kind: 'backend', files: [] });
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.code).toBe('INVALID_FILES');
    }
  });
});
