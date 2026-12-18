import { describe, expect, it } from 'vitest';
import { expandCssAtCursor, expandHtmlAtCursor } from '@/lib/emmet';

describe('emmet', () => {
  it('completes unclosed opening tags on Tab for any tag', () => {
    const a = expandHtmlAtCursor('  <a', 4, 10);
    expect(a).toEqual({
      from: 12,
      to: 14,
      text: '<a></a>',
      cursorOffset: 3,
    });

    const nav = expandHtmlAtCursor('<nav', 4, 0);
    expect(nav).toEqual({
      from: 0,
      to: 4,
      text: '<nav></nav>',
      cursorOffset: 5,
    });

    const withAttr = expandHtmlAtCursor('<div class="box"', 16, 0);
    expect(withAttr).toEqual({
      from: 0,
      to: 16,
      text: '<div class="box"></div>',
      cursorOffset: 17,
    });

    const img = expandHtmlAtCursor('<img src="a.png"', 16, 0);
    expect(img).toEqual({
      from: 0,
      to: 16,
      text: '<img src="a.png">',
      cursorOffset: 17,
    });
  });

  it('expands ul>li*4>a with proper indentation and href cursor', () => {
    const res = expandHtmlAtCursor('  ul>li*4>a', 11, 0);
    expect(res).not.toBeNull();
    expect(res?.from).toBe(2);
    expect(res?.to).toBe(11);
    expect(res?.text).toBe(
      [
        '<ul>',
        '    <li><a href=""></a></li>',
        '    <li><a href=""></a></li>',
        '    <li><a href=""></a></li>',
        '    <li><a href=""></a></li>',
        '  </ul>',
      ].join('\n')
    );
    expect(res?.text.slice(0, res.cursorOffset).endsWith('href="')).toBe(true);
  });

  it('expands div.container and sibling expressions', () => {
    const divBox = expandHtmlAtCursor('div.container', 13, 0);
    expect(divBox?.text).toBe('<div class="container"></div>');

    const card = expandHtmlAtCursor('.card>h2{Title}+p', 17, 0);
    expect(card?.text).toBe(
      ['<div class="card">', '  <h2>Title</h2>', '  <p></p>', '</div>'].join('\n')
    );

    const numbered = expandHtmlAtCursor('ul>li.item$*2{Item $}', 21, 0);
    expect(numbered?.text).toBe(
      ['<ul>', '  <li class="item1">Item 1</li>', '  <li class="item2">Item 2</li>', '</ul>'].join(
        '\n'
      )
    );
  });

  it('expands ! to HTML5 boilerplate and ignores non-HTML words', () => {
    const doc = expandHtmlAtCursor('!', 1, 0);
    expect(doc?.text).toContain('<!DOCTYPE html>');
    expect(doc?.text).toContain('<body>');

    expect(expandHtmlAtCursor('Codeman', 7, 0)).toBeNull();
    expect(expandHtmlAtCursor('hello', 5, 0)).toBeNull();
  });

  it('expands CSS Emmet abbreviations', () => {
    expect(expandCssAtCursor('  df', 4, 0)?.text).toBe('display: flex;');
    expect(expandCssAtCursor('  jcc', 5, 0)?.text).toBe('justify-content: center;');
    expect(expandCssAtCursor('  m0', 4, 0)?.text).toBe('margin: 0;');
    expect(expandCssAtCursor('  p16', 5, 0)?.text).toBe('padding: 16px;');
    expect(expandCssAtCursor('  w100%', 7, 0)?.text).toBe('width: 100%;');
    expect(expandCssAtCursor('  color: df', 11, 0)).toBeNull();
  });
});
