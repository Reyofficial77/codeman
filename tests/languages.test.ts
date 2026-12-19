import { describe, expect, it } from 'vitest';
import {
  BACKEND_LANGUAGES,
  getBackendLanguage,
  getBackendLanguageByExtension,
  isBackendLanguage,
} from '@/lib/languages';

describe('backend languages registry', () => {
  it('defines all 9 backend languages with unique ids, filenames, and extensions', () => {
    expect(BACKEND_LANGUAGES).toHaveLength(9);

    const ids = new Set(BACKEND_LANGUAGES.map((l) => l.id));
    const filenames = new Set(BACKEND_LANGUAGES.map((l) => l.filename));
    const extensions = new Set(BACKEND_LANGUAGES.map((l) => l.extension));
    const judge0Ids = new Set(BACKEND_LANGUAGES.map((l) => l.judge0Id));

    expect(ids.size).toBe(9);
    expect(filenames.size).toBe(9);
    expect(extensions.size).toBe(9);
    expect(judge0Ids.size).toBe(9);

    for (const lang of BACKEND_LANGUAGES) {
      expect(isBackendLanguage(lang.id)).toBe(true);
      expect(lang.starterCode.trim().length).toBeGreaterThan(0);
      expect(getBackendLanguage(lang.id)).toEqual(lang);
      expect(getBackendLanguageByExtension(lang.extension)?.id).toBe(lang.id);
    }
  });

  it('rejects unknown languages and extensions', () => {
    expect(isBackendLanguage('brainfuck')).toBe(false);
    expect(isBackendLanguage(null)).toBe(false);
    expect(getBackendLanguageByExtension('xyz')).toBeNull();
  });
});
