import type { PanelKey, SyntaxErrorInfo } from '@/lib/types';

export function checkSyntax(panel: PanelKey, code: string): SyntaxErrorInfo | null {
  if (!code.trim()) return null;

  if (panel === 'js') {
    try {
      // Parse-only check without executing user code.
      new Function(code);
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'JavaScript syntax error';
      return { message, line: null };
    }
  }

  if (panel === 'css') {
    let depth = 0;
    let inString: string | null = null;
    let inComment = false;
    let line = 1;

    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      const next = code[i + 1];
      if (ch === '\n') line++;

      if (inComment) {
        if (ch === '*' && next === '/') {
          inComment = false;
          i++;
        }
        continue;
      }

      if (inString) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === inString) {
          inString = null;
        }
        continue;
      }

      if (ch === '/' && next === '*') {
        inComment = true;
        i++;
        continue;
      }

      if (ch === '"' || ch === "'") {
        inString = ch;
        continue;
      }

      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth < 0) {
          return { message: 'Unexpected closing brace "}" in CSS.', line };
        }
      }
    }

    if (inComment) {
      return { message: 'Unclosed CSS comment "/* ... */".', line };
    }
    if (depth > 0) {
      return { message: 'Unclosed CSS block "{" without matching "}".', line };
    }
    return null;
  }

  return null;
}
