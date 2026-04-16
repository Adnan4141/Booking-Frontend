import { prisma } from "@/lib/prisma";
import { checkAvailabilityBatch } from "@/lib/booking/service";
import { availabilityBatchBodySchema } from "@/lib/booking/validation";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError(400, "VALIDATION_ERROR", "Invalid JSON body.");
    }

    const parsed = availabilityBatchBodySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid body.", {
        details: parsed.error.flatten(),
      });
    }

    const { resourceIds, startAt, endAt } = parsed.data;

    const start = new Date(startAt);
    const end = new Date(endAt);

    const rows = await checkAvailabilityBatch(prisma, resourceIds, start, end);

    return Response.json({
      ok: true as const,
      results: rows.map((r) => ({
        resourceId: r.resourceId,
        available: r.available,
        reason: r.reason,
        ...(r.holdExpiresAt ? { holdExpiresAt: r.holdExpiresAt.toISOString() } : {}),
      })),
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
