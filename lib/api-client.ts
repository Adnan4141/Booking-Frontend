export type FetchJsonOpts = RequestInit & {
  retries?: number;
  baseBackoffMs?: number;
};

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Retries on 429/503 with exponential backoff + optional Retry-After. */
export async function fetchJsonWithRetry<T>(
  input: RequestInfo | URL,
  init: FetchJsonOpts = {},
): Promise<{ ok: true; data: T; response: Response } | { ok: false; response: Response; data?: T }> {
  const retries = init.retries ?? 3;
  const baseBackoffMs = init.baseBackoffMs ?? 400;
  const rest = { ...init } as RequestInit & FetchJsonOpts;
  delete rest.retries;
  delete rest.baseBackoffMs;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const response = await fetch(input, rest);
    const text = await response.text();
    let data: T | undefined;
    try {
      data = text ? (JSON.parse(text) as T) : undefined;
    } catch {
      data = undefined;
    }

    if (response.ok) {
      return { ok: true, data: data as T, response };
    }

    const retryable = response.status === 429 || response.status === 503;
    if (!retryable || attempt === retries) {
      return { ok: false, response, data };
    }

    const retryAfterHeader = response.headers.get("Retry-After");
    const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
    const retryAfterMs = Number.isFinite(retryAfterSec) ? retryAfterSec * 1000 : 0;
    const backoff = retryAfterMs > 0 ? retryAfterMs : baseBackoffMs * 2 ** attempt;
    await sleep(backoff);
  }

  return { ok: false, response: new Response(null, { status: 500 }), data: undefined };
}
