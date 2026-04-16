import { differenceInCalendarDays, differenceInHours } from "date-fns";
import type { Resource } from "@prisma/client";
import { CatalogStatus } from "@prisma/client";
import { MAX_STAY_NIGHTS, MIN_STAY_NIGHTS } from "./constants";

export type IntervalRuleResult = { ok: true } | { ok: false; message: string };
const PICNIC_MIN_HOURS = 1;
const PICNIC_MAX_HOURS = 8;
const PARTY_MIN_HOURS = 4;
const PARTY_MAX_HOURS = 24 * 7;

function countStayNights(startAt: Date, endAt: Date): number {
  return Math.max(0, differenceInCalendarDays(endAt, startAt));
}

export function validateBookingInterval(resource: Resource, startAt: Date, endAt: Date): IntervalRuleResult {
  if (endAt <= startAt) {
    return { ok: false, message: "End time must be after start time." };
  }

  if (!resource.isActive || resource.status === CatalogStatus.MAINTENANCE) {
    return { ok: false, message: "This resource is not available for booking." };
  }

  if (resource.status === CatalogStatus.OCCUPIED && resource.kind === "ROOM") {
    return { ok: false, message: "This room is currently marked occupied." };
  }

  if (resource.kind === "ROOM") {
    const nights = countStayNights(startAt, endAt);
    if (nights < MIN_STAY_NIGHTS) {
      return { ok: false, message: `Stays must be at least ${MIN_STAY_NIGHTS} nights.` };
    }
    if (nights > MAX_STAY_NIGHTS) {
      return { ok: false, message: `Stays cannot exceed ${MAX_STAY_NIGHTS} nights.` };
    }
    return { ok: true };
  }

  if (resource.kind === "PICNIC_SPOT") {
    const hours = differenceInHours(endAt, startAt);
    if (hours < PICNIC_MIN_HOURS) {
      return { ok: false, message: `Picnic sessions must be at least ${PICNIC_MIN_HOURS} hour(s).` };
    }
    if (hours > PICNIC_MAX_HOURS) {
      return { ok: false, message: `Picnic sessions cannot exceed ${PICNIC_MAX_HOURS} hours.` };
    }
    const sameUtcDay =
      startAt.getUTCFullYear() === endAt.getUTCFullYear() &&
      startAt.getUTCMonth() === endAt.getUTCMonth() &&
      startAt.getUTCDate() === endAt.getUTCDate();
    if (!sameUtcDay) {
      return { ok: false, message: "Picnic bookings must start and end on the same calendar day (UTC)." };
    }
    return { ok: true };
  }

  if (resource.kind === "PARTY_VENUE") {
    const hours = differenceInHours(endAt, startAt);
    if (hours < PARTY_MIN_HOURS) {
      return { ok: false, message: `Party venue blocks must be at least ${PARTY_MIN_HOURS} hours.` };
    }
    if (hours > PARTY_MAX_HOURS) {
      return { ok: false, message: "Party venue booking is too long." };
    }
    return { ok: true };
  }

  if (resource.kind === "RESORT_VENUE") {
    const hours = differenceInHours(endAt, startAt);
    if (hours < 8) {
      return { ok: false, message: "Resort slot must be at least 8 hours (Day or Night slot)." };
    }
    if (hours > 24) {
      return { ok: false, message: "Resort slot cannot exceed 24 hours (single-day slots only)." };
    }
    return { ok: true };
  }

  return { ok: false, message: "Unknown resource kind." };
}
