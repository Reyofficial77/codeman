export interface EmmetExpansion {
  from: number;
  to: number;
  text: string;
  cursorOffset: number;
}

export interface MarkupSuggestion {
  label: string;
  detail: string;
  from: number;
  to: number;
  insertText: string;
  cursorOffset: number;
  boost: number;
  type: 'keyword' | 'snippet' | 'text';
  isEmmetSnippet?: boolean;
}

export interface MarkupCompletionList {
  from: number;
  filter: boolean;
  options: MarkupSuggestion[];
}

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const POPULAR_HTML_TAGS = new Set([
  'a',
  'article',
  'aside',
  'button',
  'div',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'header',
  'img',
  'input',
  'label',
  'li',
  'link',
  'main',
  'meta',
  'nav',
  'ol',
  'p',
  'script',
  'section',
  'select',
  'span',
  'style',
  'table',
  'textarea',
  'ul',
]);

const KNOWN_HTML_TAGS = new Set([
  'a',
  'abbr',
  'address',
  'area',
  'article',
  'aside',
  'audio',
  'b',
  'base',
  'bdi',
  'bdo',
  'blockquote',
  'body',
  'br',
  'button',
  'canvas',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'data',
  'datalist',
  'dd',
  'del',
  'details',
  'dfn',
  'dialog',
  'div',
  'dl',
  'dt',
  'em',
  'embed',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'head',
  'header',
  'hgroup',
  'hr',
  'html',
  'i',
  'iframe',
  'img',
  'input',
  'ins',
  'kbd',
  'label',
  'legend',
  'li',
  'link',
  'main',
  'map',
  'mark',
  'menu',
  'meta',
  'meter',
  'nav',
  'noscript',
  'object',
  'ol',
  'optgroup',
  'option',
  'output',
  'p',
  'param',
  'picture',
  'pre',
  'progress',
  'q',
  'rp',
  'rt',
  'ruby',
  's',
  'samp',
  'script',
  'search',
  'section',
  'select',
  'slot',
  'small',
  'source',
  'span',
  'strong',
  'style',
  'sub',
  'summary',
  'sup',
  'svg',
  'table',
  'tbody',
  'td',
  'template',
  'textarea',
  'tfoot',
  'th',
  'thead',
  'time',
  'title',
  'tr',
  'track',
  'u',
  'ul',
  'var',
  'video',
  'wbr',
]);

const INLINE_TAGS = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'button',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'i',
  'ins',
  'kbd',
  'label',
  'legend',
  'li',
  'mark',
  'option',
  'p',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'summary',
  'sup',
  'td',
  'th',
  'time',
  'title',
  'u',
]);

interface EmmetAttr {
  name: string;
  value: string | null;
}

interface EmmetNode {
  tag: string;
  id: string | null;
  classes: string[];
  attrs: EmmetAttr[];
  text: string | null;
  count: number;
  children: EmmetNode[];
  isGroup: boolean;
}

const CURSOR_MARKER = '__CM_EMMET_CURSOR__';

const LOREM_WORDS: readonly string[] = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
  'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum',
];

export function generateLoremIpsum(wordCount = 30): string {
  const count = Math.min(500, Math.max(1, Math.floor(wordCount)));
  const out: string[] = [];
  let capitalizeNext = true;

  for (let i = 0; i < count; i++) {
    let word = LOREM_WORDS[i % LOREM_WORDS.length];
    if (capitalizeNext) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
      capitalizeNext = false;
    }

    const isLast = i === count - 1;
    if (!isLast && i > 4) {
      if ((i + 1) % 12 === 0) {
        word += '.';
        capitalizeNext = true;
      } else if ((i + 1) % 6 === 0 && count - i > 2) {
        word += ',';
      }
    }

    out.push(word);
  }

  let result = out.join(' ');
  result = result.replace(/,$/, '');
  if (!result.endsWith('.')) {
    result += '.';
  }
  return result;
}

function parseLoremToken(token: string): number | null {
  const match = /^lorem(\d*)$/i.exec(token);
  if (!match) return null;
  if (!match[1]) return 30;
  const parsed = parseInt(match[1], 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.min(500, parsed);
}

function isLoremNode(node: EmmetNode): boolean {
  return (
    !node.isGroup &&
    node.id === null &&
    node.classes.length === 0 &&
    node.attrs.length === 0 &&
    node.children.length === 0 &&
    parseLoremToken(node.tag) !== null
  );
}

function extractEmmetToken(before: string): { start: number; token: string } | null {
  let i = before.length - 1;
  let braceDepth = 0;
  let bracketDepth = 0;
  let parenDepth = 0;

  while (i >= 0) {
    const ch = before[i];
    if (ch === '}' && braceDepth >= 0) {
      braceDepth++;
      i--;
      continue;
    }
    if (ch === '{') {
      if (braceDepth > 0) {
        braceDepth--;
        i--;
        continue;
      }
      break;
    }
    if (ch === ']') {
      bracketDepth++;
      i--;
      continue;
    }
    if (ch === '[') {
      if (bracketDepth > 0) {
        bracketDepth--;
        i--;
        continue;
      }
      break;
    }
    if (ch === ')') {
      parenDepth++;
      i--;
      continue;
    }
    if (ch === '(') {
      if (parenDepth > 0) {
        parenDepth--;
        i--;
        continue;
      }
      break;
    }

    if (braceDepth === 0 && bracketDepth === 0 && parenDepth === 0) {
      if (/\s/.test(ch) || ch === '<' || ch === '"' || ch === '\'' || ch === '`') {
        break;
      }
      if (ch === '>') {
        // If '>' closes an HTML opening/closing tag like <div>, stop after '>'.
        let k = i - 1;
        let isHtmlTagClose = false;
        while (k >= 0 && !/\s/.test(before[k])) {
          if (before[k] === '<') {
            isHtmlTagClose = true;
            break;
          }
          k--;
        }
        if (isHtmlTagClose) {
          break;
        }
      }
    }
    i--;
  }

  if (braceDepth !== 0 || bracketDepth !== 0 || parenDepth !== 0) {
    return null;
  }

  const start = i + 1;
  const token = before.slice(start);
  if (!token) return null;
  return { start, token };
}

function parseAttributesBlock(block: string): EmmetAttr[] {
  const attrs: EmmetAttr[] = [];
  let i = 0;
  while (i < block.length) {
    while (i < block.length && /\s/.test(block[i])) i++;
    if (i >= block.length) break;

    let name = '';
    while (i < block.length && !/[\s=]/.test(block[i])) {
      name += block[i];
      i++;
    }
    if (!name) break;

    while (i < block.length && /\s/.test(block[i])) i++;
    if (block[i] !== '=') {
      attrs.push({ name, value: null });
      continue;
    }
    i++; // skip '='
    while (i < block.length && /\s/.test(block[i])) i++;

    let value = '';
    const quote = block[i];
    if (quote === '"' || quote === '\'') {
      i++;
      while (i < block.length && block[i] !== quote) {
        value += block[i];
        i++;
      }
      if (block[i] === quote) i++;
    } else {
      while (i < block.length && !/\s/.test(block[i])) {
        value += block[i];
        i++;
      }
    }
    attrs.push({ name, value });
  }
  return attrs;
}

class EmmetParser {
  private pos = 0;
  private readonly src: string;

  constructor(src: string) {
    this.src = src;
  }

  parseRoot(): EmmetNode[] | null {
    const nodes = this.parseSequence();
    if (!nodes || this.pos !== this.src.length) return null;
    return nodes;
  }

  private parseSequence(): EmmetNode[] | null {
    const siblings: EmmetNode[] = [];

    while (this.pos < this.src.length) {
      if (this.src[this.pos] === ')' || this.src[this.pos] === '^') {
        break;
      }

      const item = this.parseItem();
      if (!item) return null;
      siblings.push(item);

      if (this.src[this.pos] === '+') {
        this.pos++;
        if (this.pos >= this.src.length) return null;
        continue;
      }
      if (this.src[this.pos] === '^') {
        break;
      }
      break;
    }

    return siblings.length > 0 ? siblings : null;
  }

  private parseItem(): EmmetNode | null {
    let node: EmmetNode | null = null;

    if (this.src[this.pos] === '(') {
      this.pos++;
      const inner = this.parseSequence();
      if (!inner || this.src[this.pos] !== ')') return null;
      this.pos++;

      let count = 1;
      if (this.src[this.pos] === '*') {
        count = this.parseCount();
        if (count < 1) return null;
      }

      node = {
        tag: '',
        id: null,
        classes: [],
        attrs: [],
        text: null,
        count,
        children: inner,
        isGroup: true,
      };
    } else {
      node = this.parseSingleElement();
      if (!node) return null;
    }

    if (this.src[this.pos] === '>') {
      this.pos++;
      const childSeq = this.parseSequence();
      if (!childSeq) return null;
      node.children.push(...childSeq);

      // Handle climb-up '^'
      while (this.src[this.pos] === '^') {
        this.pos++;
        // At current level, remaining siblings after '^' attach to parent sequence
        break;
      }
    }

    return node;
  }

  private parseSingleElement(): EmmetNode | null {
    let tag = '';
    while (this.pos < this.src.length && /[a-zA-Z0-9:-]/.test(this.src[this.pos])) {
      tag += this.src[this.pos];
      this.pos++;
    }

    let id: string | null = null;
    const classes: string[] = [];
    const attrs: EmmetAttr[] = [];
    let text: string | null = null;
    let count = 1;

    while (this.pos < this.src.length) {
      const ch = this.src[this.pos];
      if (ch === '#') {
        this.pos++;
        let val = '';
        while (this.pos < this.src.length && /[a-zA-Z0-9_$-]/.test(this.src[this.pos])) {
          val += this.src[this.pos];
          this.pos++;
        }
        if (!val) return null;
        id = val;
      } else if (ch === '.') {
        this.pos++;
        let val = '';
        while (this.pos < this.src.length && /[a-zA-Z0-9_$-]/.test(this.src[this.pos])) {
          val += this.src[this.pos];
          this.pos++;
        }
        if (!val) return null;
        classes.push(val);
      } else if (ch === '[') {
        this.pos++;
        const start = this.pos;
        while (this.pos < this.src.length && this.src[this.pos] !== ']') {
          this.pos++;
        }
        if (this.src[this.pos] !== ']') return null;
        const block = this.src.slice(start, this.pos);
        this.pos++;
        attrs.push(...parseAttributesBlock(block));
      } else if (ch === '{') {
        this.pos++;
        const start = this.pos;
        while (this.pos < this.src.length && this.src[this.pos] !== '}') {
          this.pos++;
        }
        if (this.src[this.pos] !== '}') return null;
        text = this.src.slice(start, this.pos);
        this.pos++;
      } else if (ch === '*') {
        count = this.parseCount();
        if (count < 1) return null;
      } else {
        break;
      }
    }

    if (!tag && !id && classes.length === 0 && attrs.length === 0) {
      return null;
    }

    return {
      tag: tag || 'div',
      id,
      classes,
      attrs,
      text,
      count,
      children: [],
      isGroup: false,
    };
  }

  private parseCount(): number {
    this.pos++; // skip '*'
    let numStr = '';
    while (this.pos < this.src.length && /[0-9]/.test(this.src[this.pos])) {
      numStr += this.src[this.pos];
      this.pos++;
    }
    if (!numStr) return 0;
    return Math.min(100, Math.max(1, parseInt(numStr, 10)));
  }
}

function replaceNumbering(str: string, index1: number): string {
  return str.replace(/\$+/g, (match) => String(index1).padStart(match.length, '0'));
}

function buildAttributesString(
  node: EmmetNode,
  index1: number,
  cursorPlaced: { done: boolean }
): string {
  const parts: string[] = [];
  if (node.id) {
    parts.push(`id="${replaceNumbering(node.id, index1)}"`);
  }
  if (node.classes.length > 0) {
    parts.push(`class="${node.classes.map((c) => replaceNumbering(c, index1)).join(' ')}"`);
  }

  const hasAttr = (name: string) => node.attrs.some((a) => a.name.toLowerCase() === name);

  if (node.tag === 'a' && !hasAttr('href')) {
    const marker = !cursorPlaced.done ? ((cursorPlaced.done = true), CURSOR_MARKER) : '';
    parts.push(`href="${marker}"`);
  } else if (node.tag === 'img') {
    if (!hasAttr('src')) {
      const marker = !cursorPlaced.done ? ((cursorPlaced.done = true), CURSOR_MARKER) : '';
      parts.push(`src="${marker}"`);
    }
    if (!hasAttr('alt')) {
      parts.push('alt=""');
    }
  } else if (node.tag === 'input' && !hasAttr('type')) {
    parts.push('type="text"');
  } else if (node.tag === 'form' && !hasAttr('action')) {
    const marker = !cursorPlaced.done ? ((cursorPlaced.done = true), CURSOR_MARKER) : '';
    parts.push(`action="${marker}"`);
  } else if (node.tag === 'link' && !hasAttr('rel')) {
    parts.push('rel="stylesheet"');
    if (!hasAttr('href')) {
      const marker = !cursorPlaced.done ? ((cursorPlaced.done = true), CURSOR_MARKER) : '';
      parts.push(`href="${marker}"`);
    }
  }

  for (const attr of node.attrs) {
    if (attr.value === null) {
      parts.push(replaceNumbering(attr.name, index1));
    } else {
      parts.push(`${attr.name}="${replaceNumbering(attr.value, index1)}"`);
    }
  }

  return parts.length > 0 ? ' ' + parts.join(' ') : '';
}

function renderNodes(
  nodes: EmmetNode[],
  baseIndent: string,
  depth: number,
  cursorPlaced: { done: boolean },
  isTopLevel: boolean
): string {
  const lines: string[] = [];
  const indent = baseIndent + '  '.repeat(depth);

  for (let nIdx = 0; nIdx < nodes.length; nIdx++) {
    const node = nodes[nIdx];
    for (let copy = 1; copy <= node.count; copy++) {
      const linePrefix = isTopLevel && lines.length === 0 ? '' : indent;

      if (node.isGroup) {
        const rendered = renderNodes(node.children, baseIndent, depth, cursorPlaced, isTopLevel && lines.length === 0);
        lines.push(rendered);
        continue;
      }

      if (isLoremNode(node)) {
        const wordCount = parseLoremToken(node.tag) ?? 30;
        lines.push(`${linePrefix}${generateLoremIpsum(wordCount)}`);
        continue;
      }

      const tag = node.tag.toLowerCase();
      const attrsStr = buildAttributesString(node, copy, cursorPlaced);

      if (VOID_TAGS.has(tag)) {
        const marker = !cursorPlaced.done && attrsStr === '' ? ((cursorPlaced.done = true), CURSOR_MARKER) : '';
        lines.push(`${linePrefix}<${tag}${attrsStr}>${marker}`);
        continue;
      }

      const textVal = node.text !== null ? replaceNumbering(node.text, copy) : '';

      if (node.children.length === 0) {
        const marker = !cursorPlaced.done && textVal === '' ? ((cursorPlaced.done = true), CURSOR_MARKER) : '';
        lines.push(`${linePrefix}<${tag}${attrsStr}>${textVal}${marker}</${tag}>`);
        continue;
      }

      const singleInlineChild =
        node.children.length === 1 &&
        node.children[0].count === 1 &&
        node.children[0].children.length === 0 &&
        (isLoremNode(node.children[0]) ||
          (INLINE_TAGS.has(tag) && INLINE_TAGS.has(node.children[0].tag.toLowerCase())));

      if (singleInlineChild) {
        const inner = renderNodes(node.children, '', 0, cursorPlaced, true);
        lines.push(`${linePrefix}<${tag}${attrsStr}>${textVal}${inner}</${tag}>`);
        continue;
      }

      lines.push(`${linePrefix}<${tag}${attrsStr}>`);
      if (textVal) {
        lines.push(`${baseIndent}${'  '.repeat(depth + 1)}${textVal}`);
      }
      const childrenBlock = renderNodes(node.children, baseIndent, depth + 1, cursorPlaced, false);
      lines.push(childrenBlock);
      lines.push(`${indent}</${tag}>`);
    }
  }

  return lines.join('\n');
}

export function expandHtmlAtCursor(
  lineText: string,
  col: number,
  lineFrom: number
): EmmetExpansion | null {
  const before = lineText.slice(0, col);
  const after = lineText.slice(col);

  // 1. Complete unclosed opening tag like `<a` or `<div class="box"` -> `<a></a>`
  const openTagMatch = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*)?)$/.exec(before);
  if (openTagMatch && !after.startsWith('>') && !before.trimEnd().endsWith('/')) {
    const tagName = openTagMatch[1];
    const attrsPart = openTagMatch[2] ?? '';
    const tokenStart = before.length - openTagMatch[0].length;
    const isVoid = VOID_TAGS.has(tagName.toLowerCase());

    if (isVoid) {
      const text = `<${tagName}${attrsPart}>`;
      return {
        from: lineFrom + tokenStart,
        to: lineFrom + col,
        text,
        cursorOffset: text.length,
      };
    }

    const openPart = `<${tagName}${attrsPart}>`;
    const text = `${openPart}</${tagName}>`;
    return {
      from: lineFrom + tokenStart,
      to: lineFrom + col,
      text,
      cursorOffset: openPart.length,
    };
  }

  // 2. Emmet abbreviation expansion
  const extracted = extractEmmetToken(before);
  if (!extracted) return null;

  const { start, token } = extracted;
  const baseIndent = /^\s*/.exec(before)?.[0] ?? '';

  if (token === '!') {
    const template = [
      '<!DOCTYPE html>',
      `${baseIndent}<html lang="en">`,
      `${baseIndent}<head>`,
      `${baseIndent}  <meta charset="UTF-8">`,
      `${baseIndent}  <meta name="viewport" content="width=device-width, initial-scale=1.0">`,
      `${baseIndent}  <title>Document</title>`,
      `${baseIndent}</head>`,
      `${baseIndent}<body>`,
      `${baseIndent}  ${CURSOR_MARKER}`,
      `${baseIndent}</body>`,
      `${baseIndent}</html>`,
    ].join('\n');
    const cursorOffset = template.indexOf(CURSOR_MARKER);
    return {
      from: lineFrom + start,
      to: lineFrom + col,
      text: template.replace(CURSOR_MARKER, ''),
      cursorOffset,
    };
  }

  if (token === 'link:css') {
    const text = '<link rel="stylesheet" href="style.css">';
    return {
      from: lineFrom + start,
      to: lineFrom + col,
      text,
      cursorOffset: text.length,
    };
  }

  const loremCount = parseLoremToken(token);
  if (loremCount !== null) {
    const text = generateLoremIpsum(loremCount);
    return {
      from: lineFrom + start,
      to: lineFrom + col,
      text,
      cursorOffset: text.length,
    };
  }

  const hasOperator = /[>+^*.\[\]{}():#]/.test(token);
  if (!hasOperator) {
    const lowerTag = token.toLowerCase();
    if (!KNOWN_HTML_TAGS.has(lowerTag)) {
      return null;
    }
    if (VOID_TAGS.has(lowerTag)) {
      const text = `<${lowerTag}>`;
      return {
        from: lineFrom + start,
        to: lineFrom + col,
        text,
        cursorOffset: text.length,
      };
    }
    const openPart = `<${lowerTag}>`;
    return {
      from: lineFrom + start,
      to: lineFrom + col,
      text: `${openPart}</${lowerTag}>`,
      cursorOffset: openPart.length,
    };
  }

  const parser = new EmmetParser(token);
  const ast = parser.parseRoot();
  if (!ast) return null;

  const cursorPlaced = { done: false };
  const raw = renderNodes(ast, baseIndent, 0, cursorPlaced, true);
  const markerIdx = raw.indexOf(CURSOR_MARKER);
  const text = raw.replace(CURSOR_MARKER, '');
  const cursorOffset = markerIdx !== -1 ? markerIdx : text.length;

  return {
    from: lineFrom + start,
    to: lineFrom + col,
    text,
    cursorOffset,
  };
}

function summarizeExpansion(text: string): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > 48 ? `${compact.slice(0, 45)}...` : compact;
}

export function getHtmlCompletions(
  lineText: string,
  col: number,
  lineFrom: number
): MarkupCompletionList | null {
  const before = lineText.slice(0, col);
  const after = lineText.slice(col);

  // Let CodeMirror handle attributes (`<div class`) and closing tags (`</div`).
  if (/<[a-zA-Z][a-zA-Z0-9-]*\s+[^<>]*$/.test(before) || /<\/[a-zA-Z0-9-]*$/.test(before)) {
    return null;
  }

  // 1. Angle-bracket tag typing: `<`, `<n`, `<nav`
  const angleMatch = /<([a-zA-Z][a-zA-Z0-9-]*)?$/.exec(before);
  if (angleMatch && !after.startsWith('>')) {
    const prefix = (angleMatch[1] ?? '').toLowerCase();
    const from = lineFrom + before.length - angleMatch[0].length;
    const to = lineFrom + col;
    const options: MarkupSuggestion[] = [];

    for (const tag of KNOWN_HTML_TAGS) {
      if (prefix && !tag.startsWith(prefix)) continue;
      const isVoid = VOID_TAGS.has(tag);
      const openPart = `<${tag}>`;
      const insertText = isVoid ? openPart : `${openPart}</${tag}>`;
      const boost = tag === prefix ? 50 : POPULAR_HTML_TAGS.has(tag) ? 10 : 0;
      options.push({
        label: `<${tag}>`,
        detail: insertText,
        from,
        to,
        insertText,
        cursorOffset: isVoid ? insertText.length : openPart.length,
        boost,
        type: 'keyword',
      });
    }

    return options.length > 0 ? { from, filter: true, options } : null;
  }

  // 2. Emmet expressions with operators (`ul>li*4>a`, `div.container`, `.card`, `#app`, `!`)
  const extracted = extractEmmetToken(before);
  if (extracted) {
    const { token } = extracted;
    const loremDigits = /^lorem\d+$/i.test(token) && parseLoremToken(token) !== null;
    if (token === '!' || token === 'link:css' || loremDigits || /[>+^*.\[\]{}():#]/.test(token)) {
      const exp = expandHtmlAtCursor(lineText, col, lineFrom);
      if (exp) {
        return {
          from: exp.from,
          filter: false,
          options: [
            {
              label: token,
              detail: summarizeExpansion(exp.text),
              from: exp.from,
              to: exp.to,
              insertText: exp.text,
              cursorOffset: exp.cursorOffset,
              boost: 99,
              type: 'snippet',
              isEmmetSnippet: true,
            },
          ],
        };
      }
      return null;
    }
  }

  // 3. Bare markup name without `<`: `nav`, `na`, `div`, `sec`, `a`
  const bareMatch = /(^|[\s>])([a-zA-Z][a-zA-Z0-9-]*)$/.exec(before);
  if (!bareMatch) return null;

  const prefix = bareMatch[2].toLowerCase();
  const from = lineFrom + before.length - bareMatch[2].length;
  const to = lineFrom + col;
  const options: MarkupSuggestion[] = [];

  for (const tag of KNOWN_HTML_TAGS) {
    if (!tag.startsWith(prefix)) continue;
    const isVoid = VOID_TAGS.has(tag);
    const openPart = `<${tag}>`;
    const insertText = isVoid ? openPart : `${openPart}</${tag}>`;
    const boost = tag === prefix ? 50 : POPULAR_HTML_TAGS.has(tag) ? 10 : 0;
    options.push({
      label: tag,
      detail: insertText,
      from,
      to,
      insertText,
      cursorOffset: isVoid ? insertText.length : openPart.length,
      boost,
      type: 'keyword',
    });
  }

  if ('lorem'.startsWith(prefix)) {
    const text = generateLoremIpsum(30);
    options.push({
      label: 'lorem',
      detail: 'Lorem ipsum (30 words)',
      from,
      to,
      insertText: text,
      cursorOffset: text.length,
      boost: prefix === 'lorem' ? 60 : 12,
      type: 'snippet',
      isEmmetSnippet: true,
    });
  }

  return options.length > 0 ? { from, filter: true, options } : null;
}

const CSS_EXACT_MAP: Record<string, string> = {
  df: 'display: flex;',
  dg: 'display: grid;',
  db: 'display: block;',
  di: 'display: inline;',
  dib: 'display: inline-block;',
  dn: 'display: none;',
  jcc: 'justify-content: center;',
  jcsb: 'justify-content: space-between;',
  jcsa: 'justify-content: space-around;',
  jcfs: 'justify-content: flex-start;',
  jcfe: 'justify-content: flex-end;',
  aic: 'align-items: center;',
  aifs: 'align-items: flex-start;',
  aife: 'align-items: flex-end;',
  fdc: 'flex-direction: column;',
  fdr: 'flex-direction: row;',
  fww: 'flex-wrap: wrap;',
  posr: 'position: relative;',
  posa: 'position: absolute;',
  posf: 'position: fixed;',
  poss: 'position: sticky;',
  tac: 'text-align: center;',
  tal: 'text-align: left;',
  tar: 'text-align: right;',
  tdn: 'text-decoration: none;',
  ttu: 'text-transform: uppercase;',
  oh: 'overflow: hidden;',
  oa: 'overflow: auto;',
  cp: 'cursor: pointer;',
  bsbb: 'box-sizing: border-box;',
  bg: 'background: ;',
  bgc: 'background-color: ;',
  c: 'color: ;',
  bd: 'border: 1px solid ;',
  ff: 'font-family: ;',
  mxauto: 'margin-inline: auto;',
};

const CSS_NUM_PROPS: Record<string, { prop: string; unitless?: boolean }> = {
  m: { prop: 'margin' },
  mt: { prop: 'margin-top' },
  mr: { prop: 'margin-right' },
  mb: { prop: 'margin-bottom' },
  ml: { prop: 'margin-left' },
  mx: { prop: 'margin-inline' },
  my: { prop: 'margin-block' },
  p: { prop: 'padding' },
  pt: { prop: 'padding-top' },
  pr: { prop: 'padding-right' },
  pb: { prop: 'padding-bottom' },
  pl: { prop: 'padding-left' },
  px: { prop: 'padding-inline' },
  py: { prop: 'padding-block' },
  w: { prop: 'width' },
  h: { prop: 'height' },
  miw: { prop: 'min-width' },
  maw: { prop: 'max-width' },
  mih: { prop: 'min-height' },
  mah: { prop: 'max-height' },
  gap: { prop: 'gap' },
  br: { prop: 'border-radius' },
  fz: { prop: 'font-size' },
  fw: { prop: 'font-weight', unitless: true },
  lh: { prop: 'line-height', unitless: true },
  z: { prop: 'z-index', unitless: true },
  op: { prop: 'opacity', unitless: true },
  t: { prop: 'top' },
  r: { prop: 'right' },
  b: { prop: 'bottom' },
  l: { prop: 'left' },
};

export function expandCssAtCursor(
  lineText: string,
  col: number,
  lineFrom: number
): EmmetExpansion | null {
  const before = lineText.slice(0, col);
  const match = /(^|[\s{;])([a-zA-Z]+(?:-?\d+(?:\.\d+)?(?:%|px|rem|em|vh|vw|dvh)?)?)$/.exec(
    before
  );
  if (!match) return null;

  const token = match[2];
  const tokenStart = before.length - token.length;
  const lower = token.toLowerCase();

  const exact = CSS_EXACT_MAP[lower];
  if (exact) {
    const emptySlot = exact.indexOf(': ;');
    return {
      from: lineFrom + tokenStart,
      to: lineFrom + col,
      text: exact,
      cursorOffset: emptySlot !== -1 ? emptySlot + 2 : exact.length,
    };
  }

  const numMatch = /^([a-z]+)(-?\d+(?:\.\d+)?)(%|px|rem|em|vh|vw|dvh)?$/.exec(lower);
  if (!numMatch) return null;

  const [, prefix, numVal, explicitUnit] = numMatch;
  const spec = CSS_NUM_PROPS[prefix];
  if (!spec) return null;

  let formattedVal = numVal;
  if (explicitUnit) {
    formattedVal = `${numVal}${explicitUnit}`;
  } else if (!spec.unitless && numVal !== '0') {
    formattedVal = `${numVal}px`;
  }

  const text = `${spec.prop}: ${formattedVal};`;
  return {
    from: lineFrom + tokenStart,
    to: lineFrom + col,
    text,
    cursorOffset: text.length,
  };
}

export function getCssCompletions(
  lineText: string,
  col: number,
  lineFrom: number
): MarkupCompletionList | null {
  const before = lineText.slice(0, col);
  const match = /(^|[\s{;])([a-zA-Z]+(?:-?\d+(?:\.\d+)?(?:%|px|rem|em|vh|vw|dvh)?)?)$/.exec(
    before
  );
  if (!match) return null;

  const token = match[2];
  const lower = token.toLowerCase();
  const from = lineFrom + before.length - token.length;
  const to = lineFrom + col;
  const options: MarkupSuggestion[] = [];

  const exactExp = expandCssAtCursor(lineText, col, lineFrom);
  if (exactExp) {
    options.push({
      label: token,
      detail: exactExp.text,
      from: exactExp.from,
      to: exactExp.to,
      insertText: exactExp.text,
      cursorOffset: exactExp.cursorOffset,
      boost: 99,
      type: 'snippet',
      isEmmetSnippet: true,
    });
  }

  for (const [abbr, value] of Object.entries(CSS_EXACT_MAP)) {
    if (!abbr.startsWith(lower) || abbr === lower) continue;
    const emptySlot = value.indexOf(': ;');
    options.push({
      label: abbr,
      detail: value,
      from,
      to,
      insertText: value,
      cursorOffset: emptySlot !== -1 ? emptySlot + 2 : value.length,
      boost: 40,
      type: 'snippet',
    });
  }

  return options.length > 0 ? { from, filter: true, options } : null;
}

const WORD_SCAN_WINDOW = 200_000;
const MAX_WORD_SUGGESTIONS = 50;

export function getDocumentWordCompletions(
  docText: string,
  cursorPos: number,
  excludeLowercase?: ReadonlySet<string>
): MarkupCompletionList | null {
  if (cursorPos <= 0 || cursorPos > docText.length) return null;
  const lineStart = docText.lastIndexOf('\n', cursorPos - 1) + 1;
  const beforeOnLine = docText.slice(lineStart, cursorPos);
  const prefixMatch = /([A-Za-z_$][A-Za-z0-9_$-]*)$/.exec(beforeOnLine);
  if (!prefixMatch) return null;

  const prefix = prefixMatch[1];
  const from = cursorPos - prefix.length;
  const charBeforeToken = from > 0 ? docText[from - 1] : '';
  if (charBeforeToken === '<' || charBeforeToken === '/') {
    return null;
  }

  const prefixLower = prefix.toLowerCase();
  const scanStart = Math.max(0, cursorPos - WORD_SCAN_WINDOW / 2);
  const scanEnd = Math.min(docText.length, scanStart + WORD_SCAN_WINDOW);
  const slice = docText.slice(scanStart, scanEnd);

  const seen = new Set<string>();
  const options: MarkupSuggestion[] = [];
  const wordRe = /[A-Za-z_$][A-Za-z0-9_$-]{1,64}/g;

  let m: RegExpExecArray | null;
  while ((m = wordRe.exec(slice)) !== null) {
    const word = m[0];
    const absStart = scanStart + m.index;
    const absEnd = absStart + word.length;

    // Skip the token currently being typed at the cursor.
    if (absStart <= from && absEnd >= cursorPos) continue;
    if (word === prefix) continue;
    if (!word.toLowerCase().startsWith(prefixLower)) continue;
    if (excludeLowercase && word === word.toLowerCase() && excludeLowercase.has(word)) {
      continue;
    }
    if (seen.has(word)) continue;

    seen.add(word);
    options.push({
      label: word,
      detail: 'word',
      from,
      to: cursorPos,
      insertText: word,
      cursorOffset: word.length,
      boost: word.startsWith(prefix) ? 15 : 5,
      type: 'text',
    });

    if (options.length >= MAX_WORD_SUGGESTIONS) break;
  }

  return options.length > 0 ? { from, filter: true, options } : null;
}
