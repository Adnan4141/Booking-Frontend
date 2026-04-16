import type { DateRange } from "react-day-picker";
import {
  DAY_SHIFT_END,
  DAY_SHIFT_START,
  NIGHT_SHIFT_END,
  NIGHT_SHIFT_START,
  type BookingShift,
} from "./constants";

export type StayShiftAvailabilityWindow = {
  shift: BookingShift;
  label: string;
  startAt: string;
  endAt: string;
};

export type StayPlannerWindow = {
  selectedShift: BookingShift;
  selectedWindow: { startAt: string; endAt: string };
  windows: StayShiftAvailabilityWindow[];
};

export type EventPlannerWindow = {
  startAt: string;
  endAt: string;
  sessionDay: Date;
  startTime: string;
  endTime: string;
};

export function localDateWithTime(date: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0);
}

function addOneDay(date: Date): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return next;
}

/** ISO interval for a stay from a day range + check-in/out clock times. */
export function buildStayIsoInterval(
  range: DateRange | undefined,
  checkInTime: string,
  checkOutTime: string,
): { startAt: string; endAt: string } | null {
  if (!range?.from || !range.to) return null;
  const startAt = localDateWithTime(range.from, checkInTime);
  const endAt = localDateWithTime(range.to, checkOutTime);
  if (endAt <= startAt) return null;
  return { startAt: startAt.toISOString(), endAt: endAt.toISOString() };
}

export function buildStayShiftIsoInterval(
  range: DateRange | undefined,
  shift: BookingShift,
): { startAt: string; endAt: string } | null {
  if (!range?.from || !range.to) return null;

  const startAt =
    shift === "DAY"
      ? localDateWithTime(range.from, DAY_SHIFT_START)
      : localDateWithTime(range.from, NIGHT_SHIFT_START);

  let endAt =
    shift === "DAY"
      ? localDateWithTime(range.to, DAY_SHIFT_END)
      : localDateWithTime(range.to, NIGHT_SHIFT_END);

  if (endAt <= startAt) {
    endAt = addOneDay(endAt);
  }

  if (endAt <= startAt) return null;
  return { startAt: startAt.toISOString(), endAt: endAt.toISOString() };
}

export function buildStayShiftAvailabilityWindows(range: DateRange | undefined): StayShiftAvailabilityWindow[] {
  const day = buildStayShiftIsoInterval(range, "DAY");
  const night = buildStayShiftIsoInterval(range, "NIGHT");
  const windows: StayShiftAvailabilityWindow[] = [];
  if (day) {
    windows.push({ shift: "DAY", label: "Day Shift", ...day });
  }
  if (night) {
    windows.push({ shift: "NIGHT", label: "Night Shift", ...night });
  }
  return windows;
}

/** ISO interval for a picnic/party session on one calendar day. */
export function buildSessionIsoInterval(
  sessionDay: Date,
  sessionStartTime: string,
  sessionEndTime: string,
): { startAt: string; endAt: string } | null {
  const startAt = localDateWithTime(sessionDay, sessionStartTime);
  const endAt = localDateWithTime(sessionDay, sessionEndTime);
  if (endAt <= startAt) return null;
  return { startAt: startAt.toISOString(), endAt: endAt.toISOString() };
}
