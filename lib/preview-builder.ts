export interface BuildPreviewOptions {
  html: string;
  css: string;
  js: string;
  disableJs?: boolean;
  loopTimeoutMs?: number;
}

export interface StrippedCode {
  html: string;
  js: string;
}

const META_REFRESH_RE = /<meta\b[^>]*\bhttp-equiv\s*=\s*(?:"refresh"|'refresh'|refresh)[^>]*>/gi;
const AUTOFOCUS_ATTR_RE = /(<[a-zA-Z][^>]*?)\s+autofocus(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]*))?(?=[\s>])/gi;

function isIdentChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9_$]/.test(ch);
}

function skipStringOrComment(src: string, index: number): number | null {
  const ch = src[index];
  const next = src[index + 1];

  if (ch === '/' && next === '/') {
    let i = index + 2;
    while (i < src.length && src[i] !== '\n') i++;
    return i;
  }

  if (ch === '/' && next === '*') {
    const end = src.indexOf('*/', index + 2);
    return end === -1 ? src.length : end + 2;
  }

  if (ch === '\'' || ch === '"' || ch === '`') {
    let i = index + 1;
    while (i < src.length) {
      if (src[i] === '\\') {
        i += 2;
        continue;
      }
      if (src[i] === ch) {
        return i + 1;
      }
      i++;
    }
    return src.length;
  }

  return null;
}

function findMatchingParen(src: string, openIndex: number): number {
  let depth = 0;
  let i = openIndex;
  while (i < src.length) {
    const skipped = skipStringOrComment(src, i);
    if (skipped !== null) {
      i = skipped;
      continue;
    }
    if (src[i] === '(') depth++;
    else if (src[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function neutralizeLocationReload(js: string): string {
  let out = '';
  let i = 0;
  while (i < js.length) {
    const skipped = skipStringOrComment(js, i);
    if (skipped !== null) {
      out += js.slice(i, skipped);
      i = skipped;
      continue;
    }

    const slice = js.slice(i);
    const match = /^(?:window\.)?location\.reload\s*\(/.exec(slice);
    if (match && !isIdentChar(js[i - 1])) {
      const openParen = i + match[0].length - 1;
      const closeParen = findMatchingParen(js, openParen);
      if (closeParen !== -1) {
        out += 'void 0';
        i = closeParen + 1;
        continue;
      }
    }

    out += js[i];
    i++;
  }
  return out;
}

export function sanitizeIncompleteHtmlTail(html: string): string {
  let out = html;
  const lastCommentOpen = out.lastIndexOf('<!--');
  const lastCommentClose = out.lastIndexOf('-->');
  if (lastCommentOpen > lastCommentClose) {
    out += '-->';
  }
  out = out.replace(/<[^>]*$/, '');
  return out;
}

export function stripUnsafeEditorPatterns(html: string, js: string): StrippedCode {
  const cleanHtml = sanitizeIncompleteHtmlTail(
    html.replace(META_REFRESH_RE, '').replace(AUTOFOCUS_ATTR_RE, '$1')
  );
  const cleanJs = neutralizeLocationReload(js);
  return { html: cleanHtml, js: cleanJs };
}

export function injectLoopGuard(js: string, timeoutMs = 5000): string {
  if (!js.trim()) return js;

  let out = '';
  let i = 0;
  while (i < js.length) {
    const skipped = skipStringOrComment(js, i);
    if (skipped !== null) {
      out += js.slice(i, skipped);
      i = skipped;
      continue;
    }

    if (!isIdentChar(js[i - 1])) {
      const rest = js.slice(i);
      const loopHead = /^(while|for)\b/.exec(rest);
      if (loopHead) {
        const kw = loopHead[1];
        let cursor = i + kw.length;
        while (cursor < js.length && /\s/.test(js[cursor])) cursor++;
        if (js[cursor] === '(') {
          const closeParen = findMatchingParen(js, cursor);
          if (closeParen !== -1) {
            let bodyStart = closeParen + 1;
            while (bodyStart < js.length && /\s/.test(js[bodyStart])) bodyStart++;
            if (js[bodyStart] === '{') {
              out += js.slice(i, bodyStart + 1) + ' __cmLoopCheck();';
              i = bodyStart + 1;
              continue;
            }
            if (js[bodyStart] === ';') {
              out += js.slice(i, closeParen + 1) + ' { __cmLoopCheck(); }';
              i = bodyStart + 1;
              continue;
            }
          }
        }
      }

      const doHead = /^do\b/.exec(rest);
      if (doHead) {
        let cursor = i + 2;
        while (cursor < js.length && /\s/.test(js[cursor])) cursor++;
        if (js[cursor] === '{') {
          out += js.slice(i, cursor + 1) + ' __cmLoopCheck();';
          i = cursor + 1;
          continue;
        }
      }
    }

    out += js[i];
    i++;
  }

  const safeJs = out.replace(/<\/script>/gi, '<\\/script>');
  return `var __cmLoopStart = Date.now();
function __cmLoopCheck() {
  if (Date.now() - __cmLoopStart > ${timeoutMs}) {
    throw new Error('Infinite loop detected: execution stopped after ${Math.round(timeoutMs / 1000)}s.');
  }
}
${safeJs}`;
}

export function buildPreviewDocument({
  html,
  css,
  js,
  disableJs = false,
  loopTimeoutMs = 5000,
}: BuildPreviewOptions): string {
  const { html: cleanHtml, js: cleanJs } = stripUnsafeEditorPatterns(html, js);
  const safeCss = css.replace(/<\/style>/gi, '<\\/style>');
  const guardedJs = disableJs ? '' : injectLoopGuard(cleanJs, loopTimeoutMs);

  const prelude = `<script>
(function() {
  function sendError(message, line) {
    try {
      window.parent.postMessage({
        source: 'codeman-preview',
        type: 'error',
        message: String(message || 'Unknown runtime error'),
        line: typeof line === 'number' ? line : 0
      }, '*');
    } catch (_) {}
  }
  window.onerror = function(message, _src, line) {
    sendError(message, line);
    return false;
  };
  window.addEventListener('unhandledrejection', function(event) {
    var reason = event && event.reason;
    var msg = reason && reason.message ? reason.message : String(reason || 'Unhandled promise rejection');
    sendError(msg, 0);
  });
  window.alert = function(msg) {
    sendError('Blocked alert(): ' + String(msg === undefined ? '' : msg), 0);
  };
  window.confirm = function(msg) {
    sendError('Blocked confirm(): ' + String(msg === undefined ? '' : msg), 0);
    return false;
  };
  window.prompt = function(msg) {
    sendError('Blocked prompt(): ' + String(msg === undefined ? '' : msg), 0);
    return null;
  };
})();
<\\/script>`.replace('<\\/script>', '</script>');

  const userScript = !disableJs && guardedJs.trim() ? `\n<script>\n${guardedJs}\n</script>` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${safeCss}</style>
${prelude}
</head>
<body>
${cleanHtml}${userScript}
</body>
</html>`;
}
