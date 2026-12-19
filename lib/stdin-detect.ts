import type { BackendLanguage } from './types';

export interface StdinDetection {
  needsInput: boolean;
  prompts: string[];
  hasLoop: boolean;
}

const MAX_PROMPTS = 10;

function stripComments(language: BackendLanguage, code: string): string {
  if (language === 'python') {
    return code
      .replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, (match) => match.replace(/[^\n]/g, ' '))
      .replace(/#[^\n]*/g, '');
  }

  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }

    if (inBacktick) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '`') inBacktick = false;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i += 1;
      continue;
    }

    if (language === 'php' && ch === '#') {
      while (i < code.length && code[i] !== '\n') i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
      i += 1;
      continue;
    }
    if (
      ch === '`' &&
      (language === 'go' || language === 'nodejs' || language === 'typescript')
    ) {
      inBacktick = true;
      out += ch;
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function extractSimpleQuotedPrompt(argText: string): string {
  const trimmed = argText.trim();
  if (!trimmed) return 'Input: ';
  const match = /^(['"])((?:\\.|(?!\1)[^\\])*)\1$/.exec(trimmed);
  if (!match) return 'Input: ';
  const unescaped = match[2]
    .replace(/\\n/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\(['"\\])/g, '$1');
  return unescaped || 'Input: ';
}

function extractPrompts(stripped: string, regex: RegExp): string[] {
  const prompts: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(stripped)) !== null) {
    prompts.push(extractSimpleQuotedPrompt(match[1] ?? ''));
    if (prompts.length >= MAX_PROMPTS) {
      return [];
    }
  }
  return prompts;
}

export function detectStdinRequirement(
  language: BackendLanguage,
  code: string
): StdinDetection {
  if (!code.trim()) {
    return { needsInput: false, prompts: [], hasLoop: false };
  }

  const stripped = stripComments(language, code);
  const hasLoop = /\b(?:for|while|loop)\b/.test(stripped);

  switch (language) {
    case 'python': {
      const hasInputCall = /\binput\s*\(/.test(stripped);
      const hasSysStdin = /\bsys\.stdin\b/.test(stripped);
      if (!hasInputCall && !hasSysStdin) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasSysStdin || hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = extractPrompts(stripped, /\binput\s*\(([^)\n]*)\)/g);
      return { needsInput: true, prompts, hasLoop };
    }

    case 'java': {
      const needsInput =
        /\bSystem\.in\b/.test(stripped) ||
        /\bnew\s+Scanner\b/.test(stripped) ||
        /\bBufferedReader\b/.test(stripped) ||
        /\bSystem\.console\s*\(\s*\)\s*\.\s*readLine\s*\(/.test(stripped);
      return { needsInput, prompts: [], hasLoop };
    }

    case 'cpp': {
      const needsInput =
        /\b(?:std::)?cin\b/.test(stripped) ||
        /\b(?:scanf|fscanf|fgets|getchar|gets)\s*\(/.test(stripped);
      return { needsInput, prompts: [], hasLoop };
    }

    case 'c': {
      const needsInput =
        /\b(?:scanf|fscanf|fgets|getchar|getline|gets)\s*\(/.test(stripped) ||
        /\bstdin\b/.test(stripped);
      return { needsInput, prompts: [], hasLoop };
    }

    case 'go': {
      const needsInput =
        /\bfmt\.(?:Scan|Scanf|Scanln|Fscan|Fscanf|Fscanln)\s*\(/.test(stripped) ||
        /\bos\.Stdin\b/.test(stripped);
      return { needsInput, prompts: [], hasLoop };
    }

    case 'rust': {
      const needsInput =
        /\bstdin\s*\(\s*\)/.test(stripped) || /\bread_line\s*\(/.test(stripped);
      return { needsInput, prompts: [], hasLoop };
    }

    case 'php': {
      const hasReadline = /\breadline\s*\(/.test(stripped);
      const hasStreamStdin = /\bSTDIN\b/.test(stripped) || /php:\/\/stdin/i.test(stripped);
      if (!hasReadline && !hasStreamStdin) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasStreamStdin || hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = extractPrompts(stripped, /\breadline\s*\(([^)\n]*)\)/g);
      return { needsInput: true, prompts, hasLoop };
    }

    case 'nodejs':
    case 'typescript': {
      const hasPromptCall = /\bprompt\s*\(/.test(stripped);
      const hasNodeStdin =
        /\bprocess\.stdin\b/.test(stripped) ||
        /\breadline\b/.test(stripped) ||
        /readFileSync\s*\(\s*0\b/.test(stripped);
      if (!hasPromptCall && !hasNodeStdin) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasNodeStdin || hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = extractPrompts(stripped, /\bprompt\s*\(([^)\n]*)\)/g);
      return { needsInput: true, prompts, hasLoop };
    }
  }
}

export function isLikelyStdinError(stderr: string): boolean {
  if (!stderr) return false;
  return /EOFError|NoSuchElementException|unexpected EOF|EOF when reading a line|EndOfStreamException/i.test(
    stderr
  );
}
