import type { PrismaClient, Resource } from "@prisma/client";
import { intervalsOverlap } from "@/lib/booking/intervals";
import { HOLD_DURATION_MS, MAX_ACTIVE_HOLDS_PER_SESSION } from "@/lib/booking/constants";
import type { HoldCreateInput } from "@/lib/booking/validation";
import { validateBookingInterval } from "@/lib/booking/rules";

export type AvailabilityResult = {
  available: boolean;
  startAt: Date;
  endAt: Date;
};

/** Why a resource is unavailable for the requested window (AVAILABLE when open). */
export type AvailabilityBlockReason = "AVAILABLE" | "INACTIVE" | "RULES" | "BOOKED" | "HELD";

export type AvailabilityDetail = {
  available: boolean;
  reason: AvailabilityBlockReason;
  /** When reason is HELD: earliest expiry among overlapping active holds. */
  holdExpiresAt?: Date;
  startAt: Date;
  endAt: Date;
};

export type AvailabilityBatchRow = {
  resourceId: string;
  available: boolean;
  reason: AvailabilityBlockReason;
  holdExpiresAt?: Date;
};

type HoldIntervalRow = { id: string; startAt: Date; endAt: Date; expiresAt: Date };

function evaluateAvailability(
  resource: Resource | null,
  startAt: Date,
  endAt: Date,
  bookings: { startAt: Date; endAt: Date }[],
  holds: HoldIntervalRow[],
  options?: { excludeHoldId?: string; now?: Date },
): AvailabilityDetail {
  const now = options?.now ?? new Date();

  if (!resource || !resource.isActive) {
    return { available: false, reason: "INACTIVE", startAt, endAt };
  }

  const rules = validateBookingInterval(resource, startAt, endAt);
  if (!rules.ok) {
    return { available: false, reason: "RULES", startAt, endAt };
  }

  for (const b of bookings) {
    if (intervalsOverlap(startAt, endAt, b.startAt, b.endAt)) {
      return { available: false, reason: "BOOKED", startAt, endAt };
    }
  }

  let holdExpiresAt: Date | undefined;
  for (const h of holds) {
    if (options?.excludeHoldId && h.id === options.excludeHoldId) {
      continue;
    }
    if (h.expiresAt <= now) {
      continue;
    }
    if (intervalsOverlap(startAt, endAt, h.startAt, h.endAt)) {
      if (!holdExpiresAt || h.expiresAt < holdExpiresAt) {
        holdExpiresAt = h.expiresAt;
      }
    }
  }

  if (holdExpiresAt) {
    return { available: false, reason: "HELD", holdExpiresAt, startAt, endAt };
  }

  return { available: true, reason: "AVAILABLE", startAt, endAt };
}

export async function purgeExpiredHolds(db: PrismaClient, now = new Date()) {
  await db.hold.deleteMany({ where: { expiresAt: { lt: now } } });
}

export async function checkAvailabilityDetailed(
  db: PrismaClient,
  resourceId: string,
  startAt: Date,
  endAt: Date,
  options?: { excludeHoldId?: string },
  now = new Date(),
): Promise<AvailabilityDetail> {
  await purgeExpiredHolds(db, now);

  const resource = await db.resource.findFirst({ where: { id: resourceId } });

  const bookings = await db.booking.findMany({
    where: {
      resourceId,
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
    select: { startAt: true, endAt: true },
  });

  const holds = await db.hold.findMany({
    where: {
      resourceId,
      expiresAt: { gt: now },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
    },
    select: { id: true, startAt: true, endAt: true, expiresAt: true },
  });

  return evaluateAvailability(resource ?? null, startAt, endAt, bookings, holds, { ...options, now });
}

export async function checkAvailability(
  db: PrismaClient,
  resourceId: string,
  startAt: Date,
  endAt: Date,
  options?: { excludeHoldId?: string },
  now = new Date(),
): Promise<AvailabilityResult> {
  const detail = await checkAvailabilityDetailed(db, resourceId, startAt, endAt, options, now);
  return { available: detail.available, startAt: detail.startAt, endAt: detail.endAt };
}

export async function checkAvailabilityBatch(
  db: PrismaClient,
  resourceIds: string[],
  startAt: Date,
  endAt: Date,
  now = new Date(),
): Promise<AvailabilityBatchRow[]> {
  await purgeExpiredHolds(db, now);

  if (resourceIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(resourceIds)];

  const resources = await db.resource.findMany({
    where: { id: { in: uniqueIds } },
  });
  const resourceById = new Map(resources.map((r) => [r.id, r]));

  const [bookings, holds] = await Promise.all([
    db.booking.findMany({
      where: {
        resourceId: { in: uniqueIds },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      select: { resourceId: true, startAt: true, endAt: true },
    }),
    db.hold.findMany({
      where: {
        resourceId: { in: uniqueIds },
        expiresAt: { gt: now },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
      select: { id: true, resourceId: true, startAt: true, endAt: true, expiresAt: true },
    }),
  ]);

  const bookingsByResource = new Map<string, { startAt: Date; endAt: Date }[]>();
  for (const b of bookings) {
    const list = bookingsByResource.get(b.resourceId) ?? [];
    list.push({ startAt: b.startAt, endAt: b.endAt });
    bookingsByResource.set(b.resourceId, list);
  }

  const holdsByResource = new Map<string, HoldIntervalRow[]>();
  for (const h of holds) {
    const list = holdsByResource.get(h.resourceId) ?? [];
    list.push({
      id: h.id,
      startAt: h.startAt,
      endAt: h.endAt,
      expiresAt: h.expiresAt,
    });
    holdsByResource.set(h.resourceId, list);
  }

  return resourceIds.map((resourceId) => {
    const resource = resourceById.get(resourceId) ?? null;
    const detail = evaluateAvailability(
      resource,
      startAt,
      endAt,
      bookingsByResource.get(resourceId) ?? [],
      holdsByResource.get(resourceId) ?? [],
      { now },
    );
    return {
      resourceId,
      available: detail.available,
      reason: detail.reason,
      holdExpiresAt: detail.holdExpiresAt,
    };
  });
}

export async function createHold(db: PrismaClient, sessionId: string, input: HoldCreateInput, now = new Date()) {
  await purgeExpiredHolds(db, now);

  const startAt = new Date(input.startAt);
  const endAt = new Date(input.endAt);

  const activeHoldsCount = await db.hold.count({
    where: { sessionId, expiresAt: { gt: now } },
  });
  if (activeHoldsCount >= MAX_ACTIVE_HOLDS_PER_SESSION) {
    return {
      ok: false as const,
      code: "HOLD_LIMIT_REACHED" as const,
      maxActiveHolds: MAX_ACTIVE_HOLDS_PER_SESSION,
    };
  }

  const resource = await db.resource.findFirst({ where: { id: input.resourceId, isActive: true } });
  if (!resource) {
    return { ok: false as const, code: "NOT_FOUND" as const };
  }

  const rules = validateBookingInterval(resource, startAt, endAt);
  if (!rules.ok) {
    return { ok: false as const, code: "INVALID_INTERVAL" as const, message: rules.message };
  }

  const availability = await checkAvailability(db, input.resourceId, startAt, endAt, undefined, now);
  if (!availability.available) {
    return { ok: false as const, code: "UNAVAILABLE" as const };
  }

  const expiresAt = new Date(now.getTime() + HOLD_DURATION_MS);

  const hold = await db.hold.create({
    data: {
      resourceId: input.resourceId,
      sessionId,
      startAt,
      endAt,
      expiresAt,
    },
  });

  return { ok: true as const, hold, expiresAt };
}

export async function getActiveHoldForSession(db: PrismaClient, sessionId: string, now = new Date()) {
  await purgeExpiredHolds(db, now);
  return db.hold.findFirst({
    where: { sessionId, expiresAt: { gt: now } },
    include: { resource: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getActiveHoldsForSession(db: PrismaClient, sessionId: string, now = new Date()) {
  await purgeExpiredHolds(db, now);
  return db.hold.findMany({
    where: { sessionId, expiresAt: { gt: now } },
    include: { resource: true },
    orderBy: [{ expiresAt: "asc" }, { createdAt: "desc" }],
  });
}

export async function deleteHoldForSession(db: PrismaClient, sessionId: string, holdId: string, now = new Date()) {
  await purgeExpiredHolds(db, now);
  const res = await db.hold.deleteMany({ where: { id: holdId, sessionId } });
  return res.count > 0;
}

export async function confirmBookingFromHold(
  db: PrismaClient,
  sessionId: string,
  holdId: string,
  guestEmail: string,
  now = new Date(),
) {
  await purgeExpiredHolds(db, now);
  const hold = await db.hold.findFirst({ where: { id: holdId, sessionId }, include: { resource: true } });
  if (!hold) {
    return { ok: false as const, code: "HOLD_NOT_FOUND" as const };
  }
  if (hold.expiresAt <= now) {
    await db.hold.delete({ where: { id: hold.id } });
    return { ok: false as const, code: "HOLD_EXPIRED" as const };
  }

  const resource = hold.resource;
  const rules = validateBookingInterval(resource, hold.startAt, hold.endAt);
  if (!rules.ok) {
    return { ok: false as const, code: "INVALID_INTERVAL" as const, message: rules.message };
  }

  const availabilityWithOwnHold = await checkAvailability(
    db,
    hold.resourceId,
    hold.startAt,
    hold.endAt,
    { excludeHoldId: hold.id },
    now,
  );
  if (!availabilityWithOwnHold.available) {
    return { ok: false as const, code: "UNAVAILABLE" as const };
  }

  const booking = await db.$transaction(async (tx) => {
    const b = await tx.booking.create({
      data: {
        resourceId: hold.resourceId,
        startAt: hold.startAt,
        endAt: hold.endAt,
        guestEmail,
      },
    });
    await tx.hold.deleteMany({ where: { id: hold.id, sessionId } });
    return b;
  });

  return { ok: true as const, booking };
}
