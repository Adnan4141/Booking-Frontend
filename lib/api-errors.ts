export type ApiErrorBody = {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    retryAfterMs?: number;
  };
};

export type ApiOkBody<T> = { ok: true } & T;

export function jsonError(
  status: number,
  code: string,
  message: string,
  extras?: { details?: unknown; retryAfterMs?: number; headers?: HeadersInit },
): Response {
  const body: ApiErrorBody = {
    ok: false,
    error: { code, message, details: extras?.details, retryAfterMs: extras?.retryAfterMs },
  };
  const headers = new Headers(extras?.headers);
  if (extras?.retryAfterMs != null) {
    headers.set("Retry-After", String(Math.ceil(extras.retryAfterMs / 1000)));
  }
  return Response.json(body, { status, headers });
}

export function safeErrorMessage(err: unknown, fallback = "Something went wrong.") {
  if (err instanceof Error && process.env.NODE_ENV === "development") {
    return `${fallback} (${err.message})`;
  }
  return fallback;
}
