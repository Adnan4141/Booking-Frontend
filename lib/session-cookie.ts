import { cookies } from "next/headers";
import { randomUUID } from "crypto";

export const SESSION_COOKIE = "bh_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30;

export async function getOrCreateSessionId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(SESSION_COOKIE)?.value;
  if (existing && existing.length >= 16) {
    return existing;
  }
  const sessionId = randomUUID();
  jar.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
  return sessionId;
}
