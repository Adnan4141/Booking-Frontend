import { prisma } from "@/lib/prisma";
import { createHold, deleteHoldForSession, getActiveHoldsForSession } from "@/lib/booking/service";
import { holdCreateSchema } from "@/lib/booking/validation";
import { HOLD_DURATION_MS, MAX_ACTIVE_HOLDS_PER_SESSION } from "@/lib/booking/constants";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";
import { getOrCreateSessionId } from "@/lib/session-cookie";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const sessionId = await getOrCreateSessionId();

    const holds = await getActiveHoldsForSession(prisma, sessionId);
    return Response.json({
      ok: true,
      holds: holds.map((hold) => ({
        id: hold.id,
        resourceId: hold.resourceId,
        resourceName: hold.resource.name,
        startAt: hold.startAt.toISOString(),
        endAt: hold.endAt.toISOString(),
        expiresAt: hold.expiresAt.toISOString(),
      })),
      maxActiveHolds: MAX_ACTIVE_HOLDS_PER_SESSION,
      holdDurationMs: HOLD_DURATION_MS,
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}

export async function POST(request: Request) {
  try {
    const sessionId = await getOrCreateSessionId();

    const json = (await request.json()) as unknown;
    const parsed = holdCreateSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid hold request.", {
        details: parsed.error.flatten(),
      });
    }

    const created = await createHold(prisma, sessionId, parsed.data);
    if (!created.ok) {
      if (created.code === "NOT_FOUND") {
        return jsonError(404, "NOT_FOUND", "Resource not found.");
      }
      if (created.code === "INVALID_INTERVAL") {
        return jsonError(
          400,
          "INVALID_INTERVAL",
          "message" in created && typeof created.message === "string" ? created.message : "Invalid interval.",
        );
      }
      if (created.code === "HOLD_LIMIT_REACHED") {
        return jsonError(409, "HOLD_LIMIT_REACHED", `You can keep up to ${created.maxActiveHolds} active holds.`);
      }
      return jsonError(409, "UNAVAILABLE", "Those dates are no longer available.");
    }

    return Response.json({
      ok: true,
      hold: {
        id: created.hold.id,
        resourceId: created.hold.resourceId,
        startAt: created.hold.startAt.toISOString(),
        endAt: created.hold.endAt.toISOString(),
        expiresAt: created.expiresAt.toISOString(),
      },
      holdDurationMs: HOLD_DURATION_MS,
      maxActiveHolds: MAX_ACTIVE_HOLDS_PER_SESSION,
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}

export async function DELETE(request: Request) {
  try {
    const sessionId = await getOrCreateSessionId();

    const url = new URL(request.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) {
      return jsonError(400, "VALIDATION_ERROR", "Missing hold id.");
    }

    const removed = await deleteHoldForSession(prisma, sessionId, id);
    if (!removed) {
      return jsonError(404, "NOT_FOUND", "Hold not found or already released.");
    }

    return Response.json({ ok: true });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
