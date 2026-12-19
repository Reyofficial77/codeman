import type { BackendLanguage } from './types';

export interface StdinDetection {
  needsInput: boolean;
  prompts: string[];
  hasLoop: boolean;
}

export interface TerminalInputEntry {
  prompt: string;
  answer: string;
}

export interface TerminalTranscriptSegment {
  kind: 'output' | 'prompt' | 'input';
  text: string;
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

function unescapeStringLiteral(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\(['"\\])/g, '$1');
}

function extractSimpleQuotedPrompt(argText: string): string {
  const trimmed = argText.trim();
  if (!trimmed) return '';
  const match = /^(['"])((?:\\.|(?!\1)[^\\])*)\1$/.exec(trimmed);
  if (!match) return '';
  return unescapeStringLiteral(match[2]);
}

function findPrecedingLiteral(text: string, regex: RegExp): string {
  let last = '';
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    last = unescapeStringLiteral(match[2] ?? '');
  }
  return last;
}

function extractPromptBeforeCall(
  language: BackendLanguage,
  stripped: string,
  callIndex: number
): string {
  const before = stripped.slice(0, callIndex);
  const lines = before.split('\n');
  const currentLineBefore = lines[lines.length - 1] ?? '';

  const prevNonEmptyLines: string[] = [];
  for (let i = lines.length - 2; i >= 0 && prevNonEmptyLines.length < 1; i--) {
    const trimmed = lines[i].trim();
    if (trimmed.length > 0) prevNonEmptyLines.push(trimmed);
  }
  const searchWindow = [prevNonEmptyLines[0] ?? '', currentLineBefore].filter(Boolean).join('\n');

  switch (language) {
    case 'python':
      return findPrecedingLiteral(
        searchWindow,
        /\bprint\s*\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1(?:\s*,\s*end\s*=\s*['"][^'"]*['"])?\s*\)/g
      );
    case 'cpp':
      return (
        findPrecedingLiteral(
          searchWindow,
          /(?:std::)?cout\s*<<\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g
        ) ||
        findPrecedingLiteral(
          searchWindow,
          /\bprintf\s*\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g
        )
      );
    case 'c':
      return findPrecedingLiteral(
        searchWindow,
        /\bprintf\s*\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g
      );
    case 'java':
      return findPrecedingLiteral(
        searchWindow,
        /System\.out\.print(?:ln)?\s*\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1\s*\)/g
      );
    case 'go':
      return findPrecedingLiteral(
        searchWindow,
        /\bfmt\.Print(?:ln|f)?\s*\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g
      );
    case 'rust':
      return findPrecedingLiteral(
        searchWindow,
        /\bprint(?:ln)?!\s*\(\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g
      );
    case 'php':
      return findPrecedingLiteral(
        searchWindow,
        /\becho\s+(['"])((?:\\.|(?!\1)[^\\])*)\1/g
      );
    default:
      return '';
  }
}

function collectSequentialPrompts(
  language: BackendLanguage,
  stripped: string,
  callRegex: RegExp,
  useArgPrompt: boolean
): string[] {
  const prompts: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = callRegex.exec(stripped)) !== null) {
    let prompt = useArgPrompt ? extractSimpleQuotedPrompt(match[1] ?? '') : '';
    if (!prompt) {
      prompt = extractPromptBeforeCall(language, stripped, match.index);
    }
    prompts.push(prompt);
    if (prompts.length > MAX_PROMPTS) {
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
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        /\binput\s*\(([^)\n]*)\)/g,
        true
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'java': {
      const hasInputSetup =
        /\bSystem\.in\b/.test(stripped) ||
        /\bnew\s+Scanner\b/.test(stripped) ||
        /\bBufferedReader\b/.test(stripped) ||
        /\bSystem\.console\s*\(\s*\)\s*\.\s*readLine\s*\(/.test(stripped);
      if (!hasInputSetup) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        /\.(?:nextLine|nextInt|nextDouble|nextLong|nextFloat|nextBoolean|nextShort|nextByte|next|readLine)\s*\(/g,
        false
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'cpp': {
      const needsInput =
        /\b(?:std::)?cin\b/.test(stripped) ||
        /\b(?:scanf|fscanf|fgets|getchar|gets)\s*\(/.test(stripped);
      if (!needsInput) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        /\b(?:std::)?getline\s*\(\s*(?:std::)?cin|\b(?:std::)?cin\s*>>|\b(?:scanf|fscanf|fgets|getchar|gets)\s*\(/g,
        false
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'c': {
      const needsInput =
        /\b(?:scanf|fscanf|fgets|getchar|getline|gets)\s*\(/.test(stripped) ||
        /\bstdin\b/.test(stripped);
      if (!needsInput) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        /\b(?:scanf|fscanf|fgets|getchar|getline|gets)\s*\(/g,
        false
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'go': {
      const needsInput =
        /\bfmt\.(?:Scan|Scanf|Scanln|Fscan|Fscanf|Fscanln)\s*\(/.test(stripped) ||
        /\bos\.Stdin\b/.test(stripped);
      if (!needsInput) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        /\bfmt\.(?:Scan|Scanf|Scanln|Fscan|Fscanf|Fscanln)\s*\(/g,
        false
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'rust': {
      const needsInput =
        /\bstdin\s*\(\s*\)/.test(stripped) || /\bread_line\s*\(/.test(stripped);
      if (!needsInput) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        /\.read_line\s*\(/g,
        false
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'php': {
      const hasReadline = /\breadline\s*\(/.test(stripped);
      const hasStreamStdin = /\bSTDIN\b/.test(stripped) || /php:\/\/stdin/i.test(stripped);
      if (!hasReadline && !hasStreamStdin) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        hasReadline ? /\breadline\s*\(([^)\n]*)\)/g : /\bfgets\s*\(\s*STDIN/g,
        hasReadline
      );
      return { needsInput: true, prompts, hasLoop };
    }

    case 'nodejs':
    case 'typescript': {
      const hasPromptCall = /\bprompt\s*\(/.test(stripped);
      const hasQuestionCall = /\.question\s*\(/.test(stripped);
      const hasNodeStream =
        /\bprocess\.stdin\b/.test(stripped) ||
        /\breadline\b/.test(stripped) ||
        /readFileSync\s*\(\s*0\b/.test(stripped);
      if (!hasPromptCall && !hasQuestionCall && !hasNodeStream) {
        return { needsInput: false, prompts: [], hasLoop };
      }
      if (hasLoop || (hasNodeStream && !hasQuestionCall && !hasPromptCall)) {
        return { needsInput: true, prompts: [], hasLoop };
      }
      const prompts = collectSequentialPrompts(
        language,
        stripped,
        hasPromptCall
          ? /\bprompt\s*\(([^)\n]*)\)/g
          : /\.question\s*\(([^,\n)]*)/g,
        true
      );
      return { needsInput: true, prompts, hasLoop };
    }
  }
}

export function buildTerminalTranscript(
  entries: readonly TerminalInputEntry[],
  stdout: string
): TerminalTranscriptSegment[] {
  if (entries.length === 0) {
    return stdout ? [{ kind: 'output', text: stdout }] : [];
  }

  const segments: TerminalTranscriptSegment[] = [];
  let remaining = stdout;

  for (const entry of entries) {
    if (entry.prompt) {
      const idx = remaining.indexOf(entry.prompt);
      if (idx !== -1) {
        if (idx > 0) {
          segments.push({ kind: 'output', text: remaining.slice(0, idx) });
        }
        segments.push({ kind: 'prompt', text: entry.prompt });
        segments.push({ kind: 'input', text: `${entry.answer}\n` });
        remaining = remaining.slice(idx + entry.prompt.length);
        if (!entry.prompt.endsWith('\n') && remaining.startsWith('\n')) {
          remaining = remaining.slice(1);
        }
        continue;
      }
    }

    if (entry.prompt) {
      segments.push({ kind: 'prompt', text: entry.prompt });
    }
    segments.push({ kind: 'input', text: `${entry.answer}\n` });
  }

  if (remaining.length > 0) {
    segments.push({ kind: 'output', text: remaining });
  }

  return segments;
}

export function isLikelyStdinError(stderr: string): boolean {
  if (!stderr) return false;
  return /EOFError|NoSuchElementException|unexpected EOF|EOF when reading a line|EndOfStreamException/i.test(
    stderr
  );
}
