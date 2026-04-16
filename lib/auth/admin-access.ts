import type { Session } from "next-auth";

type AdminSession = Session & { user: { id: string; role: "ADMIN" } };

function isAdminBypassEnabled(): boolean {
  const value = process.env.ADMIN_BYPASS_FOR_UI_TESTING;
  if (!value) return false;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

/** Application-level admin gate for APIs and server code (role on JWT session). */
export function sessionAllowsAdmin(session: Session | null | undefined): session is AdminSession {
  if (isAdminBypassEnabled()) {
    return true;
  }
  return Boolean(session?.user?.id && session.user.role === "ADMIN");
}
