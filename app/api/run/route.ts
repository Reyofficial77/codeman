import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  MAX_RUN_CODE_CHARS,
  MAX_RUN_STDIN_CHARS,
  runBackendCode,
} from '@/lib/code-runner';
import { isBackendLanguage } from '@/lib/languages';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp, isBodyWithinLimit, verifySameOrigin } from '@/lib/session-server';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 });
  }
  if (!isBodyWithinLimit(request, 250_000)) {
    return NextResponse.json({ error: 'Request payload too large.' }, { status: 413 });
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`run:${ip}`, 20, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: 'Execution limit reached (20 runs/minute). Wait a moment and try again.',
        resetAfterMs: rate.resetAfterMs,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil(rate.resetAfterMs / 1000)),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const payload = (body ?? {}) as Record<string, unknown>;
  if (!isBackendLanguage(payload.language)) {
    return NextResponse.json({ error: 'Unsupported backend language.' }, { status: 400 });
  }
  if (typeof payload.code !== 'string' || payload.code.trim().length === 0) {
    return NextResponse.json({ error: 'Code cannot be empty.' }, { status: 400 });
  }
  if (payload.code.length > MAX_RUN_CODE_CHARS) {
    return NextResponse.json(
      {
        error: `Code exceeds the ${MAX_RUN_CODE_CHARS.toLocaleString('en-US')} character execution limit.`,
      },
      { status: 400 }
    );
  }
  if (payload.stdin !== undefined && typeof payload.stdin !== 'string') {
    return NextResponse.json({ error: 'Input (stdin) must be a string.' }, { status: 400 });
  }
  const stdin = typeof payload.stdin === 'string' ? payload.stdin : '';
  if (stdin.length > MAX_RUN_STDIN_CHARS) {
    return NextResponse.json(
      {
        error: `Input (stdin) exceeds the ${MAX_RUN_STDIN_CHARS.toLocaleString('en-US')} character limit.`,
      },
      { status: 400 }
    );
  }

  try {
    const result = await runBackendCode({
      language: payload.language,
      code: payload.code,
      stdin,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return NextResponse.json(
        { error: 'Execution timed out waiting for the sandbox runner. Please try again.' },
        { status: 504, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { error: 'Unable to reach the code execution sandbox right now. Please try again.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
