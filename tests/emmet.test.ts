import { describe, expect, it } from 'vitest';
import {
  expandCssAtCursor,
  expandHtmlAtCursor,
  generateLoremIpsum,
  getCssCompletions,
  getDocumentWordCompletions,
  getHtmlCompletions,
} from '@/lib/emmet';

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

  it('expands bare HTML tag names like nav and a into complete tags', () => {
    const bareNav = expandHtmlAtCursor('  nav', 5, 0);
    expect(bareNav).toEqual({
      from: 2,
      to: 5,
      text: '<nav></nav>',
      cursorOffset: 5,
    });

    const bareA = expandHtmlAtCursor('a', 1, 0);
    expect(bareA).toEqual({
      from: 0,
      to: 1,
      text: '<a></a>',
      cursorOffset: 3,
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

  it('provides autocomplete suggestions for bare tag prefixes, <tag prefixes, and Emmet', () => {
    const bareNa = getHtmlCompletions('  na', 4, 10);
    expect(bareNa?.from).toBe(12);
    expect(bareNa?.filter).toBe(true);
    expect(bareNa?.options.find((o) => o.label === 'nav')).toMatchObject({
      label: 'nav',
      insertText: '<nav></nav>',
      cursorOffset: 5,
    });

    const angleNa = getHtmlCompletions('<na', 3, 0);
    expect(angleNa?.from).toBe(0);
    expect(angleNa?.options.find((o) => o.label === '<nav>')).toMatchObject({
      label: '<nav>',
      insertText: '<nav></nav>',
      cursorOffset: 5,
    });

    const emmet = getHtmlCompletions('ul>li*4>a', 9, 0);
    expect(emmet?.filter).toBe(false);
    expect(emmet?.options[0]?.isEmmetSnippet).toBe(true);

    expect(getHtmlCompletions('<div cl', 7, 0)).toBeNull();
    expect(getHtmlCompletions('</n', 3, 0)).toBeNull();
    expect(getHtmlCompletions('Codeman', 7, 0)).toBeNull();
  });

  it('expands ! to HTML5 boilerplate and ignores non-HTML words', () => {
    const doc = expandHtmlAtCursor('!', 1, 0);
    expect(doc?.text).toContain('<!DOCTYPE html>');
    expect(doc?.text).toContain('<body>');

    expect(expandHtmlAtCursor('Codeman', 7, 0)).toBeNull();
    expect(expandHtmlAtCursor('hello', 5, 0)).toBeNull();
  });

  it('expands and suggests CSS Emmet abbreviations', () => {
    expect(expandCssAtCursor('  df', 4, 0)?.text).toBe('display: flex;');
    expect(expandCssAtCursor('  jcc', 5, 0)?.text).toBe('justify-content: center;');
    expect(expandCssAtCursor('  m0', 4, 0)?.text).toBe('margin: 0;');
    expect(expandCssAtCursor('  p16', 5, 0)?.text).toBe('padding: 16px;');
    expect(expandCssAtCursor('  w100%', 7, 0)?.text).toBe('width: 100%;');
    expect(expandCssAtCursor('  color: df', 11, 0)).toBeNull();

    const cssSug = getCssCompletions('  df', 4, 0);
    expect(cssSug?.options[0]).toMatchObject({
      label: 'df',
      insertText: 'display: flex;',
    });
  });

  it('suggests previously typed words in the document such as Hello', () => {
    const doc = '<h1>Hello</h1>\n<p>Hel';
    const res = getDocumentWordCompletions(doc, doc.length);
    expect(res?.from).toBe(doc.length - 3);
    expect(res?.options[0]).toMatchObject({
      label: 'Hello',
      insertText: 'Hello',
      type: 'text',
    });

    const caseInsensitive = '<h1>Hello</h1>\n<p>hel';
    expect(
      getDocumentWordCompletions(caseInsensitive, caseInsensitive.length)?.options[0]?.label
    ).toBe('Hello');

    const alreadyComplete = '<h1>Hello</h1>\n<p>Hello';
    expect(getDocumentWordCompletions(alreadyComplete, alreadyComplete.length)).toBeNull();
  });

  it('expands and suggests lorem ipsum Emmet abbreviations', () => {
    const lorem30 = expandHtmlAtCursor('lorem', 5, 0);
    expect(lorem30).not.toBeNull();
    expect(lorem30?.text.startsWith('Lorem ipsum')).toBe(true);
    expect(lorem30?.text.split(/\s+/)).toHaveLength(30);
    expect(lorem30?.text.endsWith('.')).toBe(true);

    const lorem5 = expandHtmlAtCursor('lorem5', 6, 0);
    expect(lorem5?.text).toBe('Lorem ipsum dolor sit amet.');

    const pLorem = expandHtmlAtCursor('p>lorem10', 9, 0);
    expect(pLorem?.text).toBe(`<p>${generateLoremIpsum(10)}</p>`);

    const listLorem = expandHtmlAtCursor('ul>li*3>lorem4', 14, 0);
    expect(listLorem?.text).toBe(
      [
        '<ul>',
        `  <li>${generateLoremIpsum(4)}</li>`,
        `  <li>${generateLoremIpsum(4)}</li>`,
        `  <li>${generateLoremIpsum(4)}</li>`,
        '</ul>',
      ].join('\n')
    );

    const lorSug = getHtmlCompletions('lor', 3, 0);
    expect(lorSug?.options.find((o) => o.label === 'lorem')).toMatchObject({
      label: 'lorem',
      type: 'snippet',
      isEmmetSnippet: true,
    });

    const lorem12Sug = getHtmlCompletions('lorem12', 7, 0);
    expect(lorem12Sug?.filter).toBe(false);
    expect(lorem12Sug?.options[0]?.label).toBe('lorem12');
    expect(lorem12Sug?.options[0]?.insertText.split(/\s+/)).toHaveLength(12);
  });
});
