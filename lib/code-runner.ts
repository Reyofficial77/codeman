import { getBackendLanguage } from './languages';
import type { BackendLanguage, BackendRunResult } from './types';

export const MAX_RUN_CODE_CHARS = 100_000;
export const MAX_RUN_STDIN_CHARS = 10_000;
export const MAX_OUTPUT_CHARS = 64_000;
const RUNNER_TIMEOUT_MS = 15_000;
const DEFAULT_RUNNER_URL = 'https://ce.judge0.com';

interface Judge0SubmissionResponse {
  stdout?: unknown;
  stderr?: unknown;
  compile_output?: unknown;
  message?: unknown;
  time?: unknown;
  memory?: unknown;
  status?: {
    id?: unknown;
    description?: unknown;
  };
}

function decodeBase64Utf8(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) return '';
  try {
    return Buffer.from(value, 'base64').toString('utf8');
  } catch {
    return '';
  }
}

function truncateOutput(text: string): string {
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return `${text.slice(0, MAX_OUTPUT_CHARS)}\n... (output truncated at ${MAX_OUTPUT_CHARS.toLocaleString('en-US')} characters)`;
}

export async function runBackendCode(input: {
  language: BackendLanguage;
  code: string;
  stdin?: string;
}): Promise<BackendRunResult> {
  const spec = getBackendLanguage(input.language);
  const rawBaseUrl = (process.env.CODE_RUNNER_URL || DEFAULT_RUNNER_URL).trim();
  const baseUrl = rawBaseUrl.replace(/\/+$/, '');
  const apiKey = (process.env.CODE_RUNNER_API_KEY || '').trim();
  const apiHost = (process.env.CODE_RUNNER_API_HOST || '').trim();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey && apiHost) {
    headers['X-RapidAPI-Key'] = apiKey;
    headers['X-RapidAPI-Host'] = apiHost;
  } else if (apiKey) {
    headers['X-Auth-Token'] = apiKey;
  }

  const res = await fetch(`${baseUrl}/submissions?base64_encoded=true&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      language_id: spec.judge0Id,
      source_code: Buffer.from(input.code, 'utf8').toString('base64'),
      stdin: Buffer.from(input.stdin ?? '', 'utf8').toString('base64'),
      cpu_time_limit: 5,
      memory_limit: 128_000,
    }),
    signal: AbortSignal.timeout(RUNNER_TIMEOUT_MS),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`RUNNER_HTTP_${res.status}`);
  }

  const data = (await res.json()) as Judge0SubmissionResponse;
  const statusId = typeof data.status?.id === 'number' ? data.status.id : 0;
  const statusDescription =
    typeof data.status?.description === 'string' && data.status.description.trim()
      ? data.status.description
      : statusId === 3
        ? 'Accepted'
        : 'Execution error';

  const stdout = truncateOutput(decodeBase64Utf8(data.stdout));
  const rawStderr = decodeBase64Utf8(data.stderr);
  const rawMessage = decodeBase64Utf8(data.message);
  const stderr = truncateOutput(
    [rawStderr, rawMessage].filter((part) => part.trim().length > 0).join('\n')
  );
  const compileOutput = truncateOutput(decodeBase64Utf8(data.compile_output));

  return {
    ok: statusId === 3,
    stdout,
    stderr,
    compileOutput,
    statusId,
    statusDescription,
    timeSec: typeof data.time === 'string' ? data.time : null,
    memoryKb: typeof data.memory === 'number' && Number.isFinite(data.memory) ? data.memory : null,
    runtime: spec.runtimeLabel,
  };
}
