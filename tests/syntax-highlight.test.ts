import { describe, expect, it } from 'vitest';
import { STARTER_CSS, STARTER_HTML, STARTER_JS } from '@/lib/defaults';
import { getBackendLanguage } from '@/lib/languages';
import { tokenizeCode, type HighlightedSegment } from '@/lib/syntax-highlight';

function findToken(segments: HighlightedSegment[], text: string): HighlightedSegment | undefined {
  return segments.find((s) => s.text === text);
}

describe('syntax-highlight', () => {
  it('returns empty array for empty input', () => {
    expect(tokenizeCode('html', '')).toEqual([]);
    expect(tokenizeCode('css', '')).toEqual([]);
    expect(tokenizeCode('js', '')).toEqual([]);
  });

  it('reconstructs starter HTML, CSS, and JS losslessly', () => {
    for (const [panel, code] of [
      ['html', STARTER_HTML],
      ['css', STARTER_CSS],
      ['js', STARTER_JS],
    ] as const) {
      const segments = tokenizeCode(panel, code);
      expect(segments.map((s) => s.text).join('')).toBe(code);
    }
  });

  it('highlights HTML markup while leaving plain user text uncolored', () => {
    const sample = `${STARTER_HTML}\nHello`;
    const segments = tokenizeCode('html', sample);

    expect(findToken(segments, 'main')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'h1')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'button')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'class')?.className).toBe('cm-tok-attr');
    expect(findToken(segments, 'id')?.className).toBe('cm-tok-attr');
    expect(findToken(segments, 'aria-label')?.className).toBe('cm-tok-attr');
    expect(findToken(segments, '"card"')?.className).toBe('cm-tok-string');
    expect(findToken(segments, '<')?.className).toBe('cm-tok-punctuation');
    expect(findToken(segments, '>')?.className).toBe('cm-tok-punctuation');
    expect(findToken(segments, '=')?.className).toBe('cm-tok-operator');

    const headingText = segments.find((s) => s.text.includes('Interactive Counter'));
    expect(headingText?.className).toBeUndefined();

    const bareHello = segments.find((s) => s.text.includes('Hello'));
    expect(bareHello?.className).toBeUndefined();
  });

  it('highlights CSS selectors, properties, colors, numbers, units, and callees', () => {
    const segments = tokenizeCode('css', STARTER_CSS);

    expect(findToken(segments, 'body')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'h1')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'card')?.className).toBe('cm-tok-attr');
    expect(findToken(segments, 'root')?.className).toBe('cm-tok-color');
    expect(findToken(segments, 'hover')?.className).toBe('cm-tok-color');
    expect(findToken(segments, 'background')?.className).toBe('cm-tok-property');
    expect(findToken(segments, 'padding')?.className).toBe('cm-tok-property');
    expect(findToken(segments, '#ffffff')?.className).toBe('cm-tok-color');
    expect(findToken(segments, '#1b78c8')?.className).toBe('cm-tok-color');
    expect(findToken(segments, '24')?.className).toBe('cm-tok-number');
    expect(findToken(segments, 'px')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'vh')?.className).toBe('cm-tok-tag');
    expect(findToken(segments, 'min')?.className).toBe('cm-tok-keyword');
  });

  it('highlights JS syntax while keeping local variables and bare user words neutral', () => {
    const sample = `${STARTER_JS}\nHello`;
    const segments = tokenizeCode('js', sample);

    expect(findToken(segments, 'let')?.className).toBe('cm-tok-keyword');
    expect(findToken(segments, 'const')?.className).toBe('cm-tok-keyword');
    expect(findToken(segments, 'function')?.className).toBe('cm-tok-keyword');
    expect(findToken(segments, 'if')?.className).toBe('cm-tok-keyword');
    expect(findToken(segments, 'render')?.className).toBe('cm-tok-function');
    expect(findToken(segments, 'getElementById')?.className).toBe('cm-tok-function');
    expect(findToken(segments, 'addEventListener')?.className).toBe('cm-tok-function');
    expect(findToken(segments, 'String')?.className).toBe('cm-tok-function');
    expect(findToken(segments, 'textContent')?.className).toBe('cm-tok-property');
    expect(findToken(segments, "'value'")?.className).toBe('cm-tok-string');
    expect(findToken(segments, "'click'")?.className).toBe('cm-tok-string');
    expect(findToken(segments, '0')?.className).toBe('cm-tok-number');
    expect(findToken(segments, '1')?.className).toBe('cm-tok-number');
    expect(findToken(segments, '=')?.className).toBe('cm-tok-operator');
    expect(findToken(segments, '+=')?.className).toBe('cm-tok-operator');
    expect(findToken(segments, '=>')?.className).toBe('cm-tok-operator');

    expect(findToken(segments, 'Hello')?.className).toBe('cm-tok-variable');
    expect(findToken(segments, 'count')?.className).toBe('cm-tok-variable');
    expect(findToken(segments, 'valueEl')?.className).toBe('cm-tok-variable');
  });

  it('losslessly highlights backend languages while keeping local variables neutral', () => {
    const backendLanguages = [
      'python',
      'java',
      'cpp',
      'c',
      'go',
      'rust',
      'php',
      'nodejs',
      'typescript',
    ] as const;

    for (const lang of backendLanguages) {
      const code = getBackendLanguage(lang).starterCode;
      const segments = tokenizeCode(lang, code);
      expect(segments.map((s) => s.text).join('')).toBe(code);
      expect(segments.some((s) => s.className === 'cm-tok-keyword')).toBe(true);
    }

    const pySegments = tokenizeCode('python', 'name = "CodeMan"\nprint(name)');
    expect(findToken(pySegments, '"CodeMan"')?.className).toBe('cm-tok-string');
    expect(findToken(pySegments, 'name')?.className).toBe('cm-tok-variable');
  });
});
