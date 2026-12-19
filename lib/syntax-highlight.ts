import { HighlightStyle } from '@codemirror/language';
import { htmlLanguage } from '@codemirror/lang-html';
import { cssLanguage } from '@codemirror/lang-css';
import { javascriptLanguage, typescriptLanguage } from '@codemirror/lang-javascript';
import { pythonLanguage } from '@codemirror/lang-python';
import { javaLanguage } from '@codemirror/lang-java';
import { cppLanguage } from '@codemirror/lang-cpp';
import { goLanguage } from '@codemirror/lang-go';
import { rustLanguage } from '@codemirror/lang-rust';
import { phpLanguage } from '@codemirror/lang-php';
import { highlightTree, tagHighlighter, tags, type Tag } from '@lezer/highlight';
import type { EditorLanguage } from './types';

interface TokenSpec {
  tag: Tag | readonly Tag[];
  color: string;
  className: string;
  fontStyle?: string;
}

const SYNTAX_TOKEN_SPECS: readonly TokenSpec[] = [
  {
    tag: [
      tags.keyword,
      tags.definitionKeyword,
      tags.controlKeyword,
      tags.moduleKeyword,
      tags.operatorKeyword,
      tags.modifier,
      tags.special(tags.brace),
      tags.documentMeta,
      tags.processingInstruction,
    ],
    color: 'var(--cm-keyword)',
    className: 'cm-tok-keyword',
  },
  {
    tag: [tags.tagName, tags.standard(tags.tagName), tags.unit],
    color: 'var(--cm-tag)',
    className: 'cm-tok-tag',
  },
  {
    tag: [
      tags.attributeName,
      tags.className,
      tags.definition(tags.className),
      tags.typeName,
      tags.definition(tags.typeName),
      tags.self,
    ],
    color: 'var(--cm-attr)',
    className: 'cm-tok-attr',
  },
  {
    tag: [
      tags.propertyName,
      tags.definition(tags.propertyName),
      tags.special(tags.propertyName),
    ],
    color: 'var(--cm-property)',
    className: 'cm-tok-property',
  },
  {
    tag: [
      tags.function(tags.variableName),
      tags.function(tags.definition(tags.variableName)),
      tags.function(tags.propertyName),
      tags.labelName,
    ],
    color: 'var(--cm-function)',
    className: 'cm-tok-function',
  },
  {
    tag: [tags.string, tags.special(tags.string), tags.attributeValue],
    color: 'var(--cm-string)',
    className: 'cm-tok-string',
  },
  {
    tag: [tags.number, tags.bool, tags.null, tags.atom],
    color: 'var(--cm-number)',
    className: 'cm-tok-number',
  },
  {
    tag: [
      tags.color,
      tags.constant(tags.className),
      tags.regexp,
      tags.escape,
      tags.character,
      tags.meta,
    ],
    color: 'var(--cm-color)',
    className: 'cm-tok-color',
  },
  {
    tag: [
      tags.operator,
      tags.definitionOperator,
      tags.updateOperator,
      tags.arithmeticOperator,
      tags.logicOperator,
      tags.compareOperator,
      tags.bitwiseOperator,
      tags.function(tags.punctuation),
    ],
    color: 'var(--cm-operator)',
    className: 'cm-tok-operator',
  },
  {
    tag: [
      tags.punctuation,
      tags.bracket,
      tags.angleBracket,
      tags.paren,
      tags.brace,
      tags.squareBracket,
      tags.separator,
      tags.derefOperator,
    ],
    color: 'var(--cm-punctuation)',
    className: 'cm-tok-punctuation',
  },
  {
    tag: [tags.variableName, tags.definition(tags.variableName), tags.name],
    color: 'var(--cm-variable)',
    className: 'cm-tok-variable',
  },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment],
    color: 'var(--cm-comment)',
    className: 'cm-tok-comment',
    fontStyle: 'italic',
  },
  {
    tag: tags.invalid,
    color: 'var(--cm-invalid)',
    className: 'cm-tok-invalid',
  },
];

export const cmHighlightStyle = HighlightStyle.define(
  SYNTAX_TOKEN_SPECS.map(({ tag, color, fontStyle }) =>
    fontStyle ? { tag, color, fontStyle } : { tag, color }
  )
);

const staticHighlighter = tagHighlighter(
  SYNTAX_TOKEN_SPECS.map(({ tag, className }) => ({
    tag,
    class: className,
  }))
);

export interface HighlightedSegment {
  text: string;
  className?: string;
}

function getParserForLanguage(language: EditorLanguage) {
  switch (language) {
    case 'html':
      return htmlLanguage.parser;
    case 'css':
      return cssLanguage.parser;
    case 'js':
    case 'nodejs':
      return javascriptLanguage.parser;
    case 'typescript':
      return typescriptLanguage.parser;
    case 'python':
      return pythonLanguage.parser;
    case 'java':
      return javaLanguage.parser;
    case 'cpp':
    case 'c':
      return cppLanguage.parser;
    case 'go':
      return goLanguage.parser;
    case 'rust':
      return rustLanguage.parser;
    case 'php':
      return phpLanguage.parser;
  }
}

export function tokenizeCode(language: EditorLanguage, code: string): HighlightedSegment[] {
  if (!code) return [];

  const tree = getParserForLanguage(language).parse(code);
  const segments: HighlightedSegment[] = [];
  let cursor = 0;

  highlightTree(tree, staticHighlighter, (from, to, classes) => {
    if (from > cursor) {
      segments.push({ text: code.slice(cursor, from) });
    }
    if (to > from) {
      segments.push({
        text: code.slice(from, to),
        className: classes || undefined,
      });
    }
    cursor = to;
  });

  if (cursor < code.length) {
    segments.push({ text: code.slice(cursor) });
  }

  return segments;
}
