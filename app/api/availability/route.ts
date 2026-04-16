import { prisma } from "@/lib/prisma";
import { checkAvailability } from "@/lib/booking/service";
import { availabilityQuerySchema } from "@/lib/booking/validation";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = availabilityQuerySchema.safeParse({
      resourceId: url.searchParams.get("resourceId") ?? "",
      startAt: url.searchParams.get("startAt") ?? "",
      endAt: url.searchParams.get("endAt") ?? "",
    });
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid query.", {
        details: parsed.error.flatten(),
      });
    }

    const startAt = new Date(parsed.data.startAt);
    const endAt = new Date(parsed.data.endAt);

    const result = await checkAvailability(prisma, parsed.data.resourceId, startAt, endAt);

    return Response.json({
      ok: true,
      available: result.available,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
