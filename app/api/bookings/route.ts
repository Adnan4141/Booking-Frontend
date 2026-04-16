import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { confirmBookingFromHold } from "@/lib/booking/service";
import { bookingConfirmSchema } from "@/lib/booking/validation";
import { jsonError, safeErrorMessage } from "@/lib/api-errors";
import { getOrCreateSessionId } from "@/lib/session-cookie";
import { toResourcePublicDto } from "@/lib/catalog/dto";

export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim() ?? "";
    const kind = url.searchParams.get("kind") ?? "";
    const from = url.searchParams.get("from") ?? "";
    const to = url.searchParams.get("to") ?? "";
    const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number(url.searchParams.get("limit")) || DEFAULT_LIMIT));

    const where: Prisma.BookingWhereInput = {};

    if (search) {
      where.guestEmail = { contains: search };
    }
    if (kind && ["ROOM", "PICNIC_SPOT", "PARTY_VENUE", "RESORT_VENUE"].includes(kind)) {
      where.resource = { kind: kind as "ROOM" | "PICNIC_SPOT" | "PARTY_VENUE" | "RESORT_VENUE" };
    }
    if (from) {
      const fromDate = new Date(from);
      if (!isNaN(fromDate.getTime())) {
        where.startAt = { ...(where.startAt as object), gte: fromDate };
      }
    }
    if (to) {
      const toDate = new Date(to);
      if (!isNaN(toDate.getTime())) {
        where.endAt = { ...(where.endAt as object), lte: toDate };
      }
    }

    const [total, rows] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        include: { resource: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const bookings = rows.map((b) => ({
      id: b.id,
      resourceId: b.resourceId,
      resource: toResourcePublicDto(b.resource),
      startAt: b.startAt.toISOString(),
      endAt: b.endAt.toISOString(),
      guestEmail: b.guestEmail,
      createdAt: b.createdAt.toISOString(),
    }));

    return Response.json({ ok: true, bookings, total, page, limit });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}

export async function POST(request: Request) {
  try {
    const sessionId = await getOrCreateSessionId();
    const json = (await request.json()) as unknown;
    const parsed = bookingConfirmSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid booking request.", {
        details: parsed.error.flatten(),
      });
    }

    const result = await confirmBookingFromHold(prisma, sessionId, parsed.data.holdId, parsed.data.guestEmail);
    if (!result.ok) {
      if (result.code === "HOLD_NOT_FOUND") {
        return jsonError(404, "HOLD_NOT_FOUND", "Hold was not found. Place a new hold.");
      }
      if (result.code === "HOLD_EXPIRED") {
        return jsonError(410, "HOLD_EXPIRED", "Hold expired. Please check availability again.");
      }
      if (result.code === "INVALID_INTERVAL") {
        return jsonError(400, "INVALID_INTERVAL", "message" in result ? result.message : "Invalid booking interval.");
      }
      return jsonError(409, "UNAVAILABLE", "Dates are no longer available.");
    }

    return Response.json({
      ok: true,
      booking: {
        id: result.booking.id,
        resourceId: result.booking.resourceId,
        startAt: result.booking.startAt.toISOString(),
        endAt: result.booking.endAt.toISOString(),
        guestEmail: result.booking.guestEmail,
      },
    });
  } catch (err) {
    return jsonError(500, "INTERNAL", safeErrorMessage(err));
  }
}
