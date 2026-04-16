"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  isAfter,
  startOfDay,
  startOfMonth,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  buildSessionIsoInterval,
  buildStayShiftAvailabilityWindows,
  buildStayShiftIsoInterval,
  type EventPlannerWindow,
  type StayPlannerWindow,
} from "@/lib/booking/planner-intervals";
import { BOOKING_SHIFTS, type BookingShift } from "@/lib/booking/constants";
import {
  availabilityTextAvailable,
  availabilityTextUnavailable,
} from "@/lib/ui/availability-status-styles";
import { TimeSelect } from "@/components/ui/time-select";
import { cn } from "@/lib/utils";

export type PlanningSummary = {
  checkInLabel: string;
  checkOutLabel: string;
  checkInTime: string;
  checkOutTime: string;
};

/** Live availability for the currently selected window (debounced GET /api/availability). */
export type SelectionAvailabilityPreview =
  | { state: "loading" }
  | { state: "ready"; available: boolean; detail: string };

type BookingTab = "stay" | "event";

function timeOptions(): string[] {
  const out: string[] = [];
  for (let h = 8; h <= 22; h += 1) {
    for (const m of [0, 30]) {
      if (h === 22 && m === 30) break;
      out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  return out;
}

type Props = {
  className?: string;
  /** Which booking mode to show. Defaults to "stay". */
  mode?: BookingTab;
  onPlanningSummaryChange?: (summary: PlanningSummary | null) => void;
  /** Fired when the selected dates/times imply a bookable window; null clears the header badge. */
  onSelectionAvailabilityPreviewChange?: (preview: SelectionAvailabilityPreview | null) => void;
  /** Stay tab only: selected shift window plus both shift windows, for catalog-wide room availability. */
  onStayWindowChange?: (window: StayPlannerWindow | null) => void;
  /** Event tab only: selected session window for picnic/party availability. */
  onEventWindowChange?: (window: EventPlannerWindow | null) => void;
};

export function BookingPanel({
  className,
  mode = "stay",
  onPlanningSummaryChange,
  onStayWindowChange,
  onEventWindowChange,
}: Props) {
  const formId = useId();
  const sessionStartId = `${formId}-session-start`;
  const sessionEndId = `${formId}-session-end`;

  const tomorrow = useMemo(() => addDays(startOfDay(new Date()), 1), []);

  const bookingTab = mode;
  const [range, setRange] = useState<DateRange | undefined>();
  const [sessionDay, setSessionDay] = useState<Date | undefined>();
  const [stayShift, setStayShift] = useState<BookingShift>("DAY");
  const [sessionStartTime, setSessionStartTime] = useState("10:00");
  const [sessionEndTime, setSessionEndTime] = useState("14:00");

  const [monthsShown, setMonthsShown] = useState(1);
  const [roomCalendarMonth, setRoomCalendarMonth] = useState<Date>(() =>
    startOfMonth(addDays(startOfDay(new Date()), 1)),
  );
  const [sessionCalendarMonth, setSessionCalendarMonth] = useState<Date>(() =>
    startOfMonth(addDays(startOfDay(new Date()), 1)),
  );

  const plannerInterval = useMemo((): { startAt: string; endAt: string } | null => {
    if (bookingTab === "stay") {
      return buildStayShiftIsoInterval(range, stayShift);
    }
    if (!sessionDay) return null;
    return buildSessionIsoInterval(sessionDay, sessionStartTime, sessionEndTime);
  }, [bookingTab, range, sessionDay, sessionEndTime, sessionStartTime, stayShift]);

  const nightsCount = useMemo(() => {
    if (bookingTab !== "stay" || !range?.from || !range.to) return null;
    return differenceInCalendarDays(range.to, range.from);
  }, [bookingTab, range]);

  const selectedStayShift = useMemo(
    () => BOOKING_SHIFTS.find((shift) => shift.id === stayShift) ?? BOOKING_SHIFTS[0],
    [stayShift],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setMonthsShown(mq.matches ? 2 : 1);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const earliestBookableMonth = useMemo(() => startOfMonth(tomorrow), [tomorrow]);

  const canRoomGoPrev = isAfter(startOfMonth(roomCalendarMonth), earliestBookableMonth);
  const canSessionGoPrev = isAfter(startOfMonth(sessionCalendarMonth), earliestBookableMonth);

  const onRoomRangeSelect = useCallback((r: DateRange | undefined) => {
    setRange(r);
    if (r?.from) setRoomCalendarMonth(startOfMonth(r.from));
  }, []);

  const onSessionDaySelect = useCallback((d: Date | undefined) => {
    setSessionDay(d);
    if (d) setSessionCalendarMonth(startOfMonth(d));
  }, []);

  // Emit stay window changes
  const stayWindowCallbackRef = useRef(onStayWindowChange);
  stayWindowCallbackRef.current = onStayWindowChange;
  useEffect(() => {
    const notify = stayWindowCallbackRef.current;
    if (!notify) return;
    if (bookingTab !== "stay") { notify(null); return; }
    const selectedWindow = buildStayShiftIsoInterval(range, stayShift);
    const windows = buildStayShiftAvailabilityWindows(range);
    if (!selectedWindow || windows.length === 0) { notify(null); return; }
    notify({ selectedShift: stayShift, selectedWindow, windows });
  }, [bookingTab, range, stayShift]);

  // Emit event window changes
  const eventWindowCallbackRef = useRef(onEventWindowChange);
  eventWindowCallbackRef.current = onEventWindowChange;
  useEffect(() => {
    const notify = eventWindowCallbackRef.current;
    if (!notify) return;
    if (bookingTab !== "event") { notify(null); return; }
    if (!sessionDay) { notify(null); return; }
    const iv = buildSessionIsoInterval(sessionDay, sessionStartTime, sessionEndTime);
    if (!iv) { notify(null); return; }
    notify({ ...iv, sessionDay, startTime: sessionStartTime, endTime: sessionEndTime });
  }, [bookingTab, sessionDay, sessionStartTime, sessionEndTime]);

  // Emit planning summary
  const emitSummary = useCallback(() => {
    if (!onPlanningSummaryChange) return;
    if (!plannerInterval) { onPlanningSummaryChange(null); return; }
    const s = new Date(plannerInterval.startAt);
    const e = new Date(plannerInterval.endAt);
    onPlanningSummaryChange({
      checkInLabel: format(s, "MMM d, yyyy"),
      checkOutLabel: format(e, "MMM d, yyyy"),
      checkInTime: format(s, "HH:mm"),
      checkOutTime: format(e, "HH:mm"),
    });
  }, [plannerInterval, onPlanningSummaryChange]);
  useEffect(() => { emitSummary(); }, [emitSummary]);

  const calendarClassNames = {
    months: "flex flex-col gap-6 sm:flex-row sm:gap-10",
    month: "space-y-3",
    caption_label: "text-sm font-bold text-slate-800",
    month_caption: "flex items-center justify-center",
    weekdays: "grid grid-cols-7 text-[11px] font-bold uppercase tracking-widest text-slate-400",
    weekday: "py-2 text-center",
    week: "grid grid-cols-7",
    day: "relative p-0 text-center text-sm",
    day_button:
      "mx-auto flex h-10 w-10 items-center justify-center rounded-full font-semibold text-slate-800 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
    selected: bookingTab === "stay" ? "text-white" : "bg-blue-600 text-white",
    ...(bookingTab === "stay"
      ? {
          range_start: "rounded-l-full bg-blue-600 text-white",
          range_end: "rounded-r-full bg-blue-600 text-white",
          range_middle: "rounded-none bg-blue-100 text-slate-900",
        }
      : {}),
    today: "font-black",
    outside: "text-slate-300",
    disabled: "text-slate-300 opacity-40",
  };

  return (
    <div className={cn("rounded-3xl ring-1 ring-slate-200/80 bg-white/90 p-5 sm:p-7", className)}>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        {/* Calendar */}
        <div className="xl:col-span-7">
          <fieldset className="min-w-0">
            <legend className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {bookingTab === "stay" ? "Stay dates" : "Event date"}
            </legend>
            <div className="mt-3">
              <div className="flex items-stretch gap-2 sm:gap-3">
                <div className="flex shrink-0 flex-col justify-center">
                  <button
                    type="button"
                    aria-label="Previous month"
                    disabled={bookingTab === "stay" ? !canRoomGoPrev : !canSessionGoPrev}
                    onClick={() =>
                      bookingTab === "stay"
                        ? setRoomCalendarMonth((m) => addMonths(m, -1))
                        : setSessionCalendarMonth((m) => addMonths(m, -1))
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden />
                  </button>
                </div>

                <div className="min-w-0 flex-1 overflow-x-auto rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70 sm:p-4">
                  {bookingTab === "stay" ? (
                    <DayPicker
                      mode="range"
                      weekStartsOn={1}
                      numberOfMonths={monthsShown}
                      month={roomCalendarMonth}
                      onMonthChange={setRoomCalendarMonth}
                      hideNavigation
                      startMonth={earliestBookableMonth}
                      selected={range}
                      onSelect={onRoomRangeSelect}
                      disabled={{ before: tomorrow }}
                      className="mx-auto w-fit max-w-full"
                      classNames={calendarClassNames}
                    />
                  ) : (
                    <DayPicker
                      mode="single"
                      weekStartsOn={1}
                      numberOfMonths={1}
                      month={sessionCalendarMonth}
                      onMonthChange={setSessionCalendarMonth}
                      hideNavigation
                      startMonth={earliestBookableMonth}
                      selected={sessionDay}
                      onSelect={onSessionDaySelect}
                      disabled={{ before: tomorrow }}
                      className="mx-auto w-fit max-w-full"
                      classNames={calendarClassNames}
                    />
                  )}
                </div>

                <div className="flex shrink-0 flex-col justify-center">
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() =>
                      bookingTab === "stay"
                        ? setRoomCalendarMonth((m) => addMonths(m, 1))
                        : setSessionCalendarMonth((m) => addMonths(m, 1))
                    }
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          </fieldset>
        </div>

        {/* Options panel */}
        <div className="space-y-6 xl:col-span-5">
          {/* Stay: Shift selector + nights summary */}
          {bookingTab === "stay" ? (
            <>
              <fieldset>
                <legend className="text-xs font-bold uppercase tracking-widest text-slate-400">Stay shift</legend>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {BOOKING_SHIFTS.map((shift) => {
                    const active = stayShift === shift.id;
                    return (
                      <button
                        key={shift.id}
                        type="button"
                        onClick={() => setStayShift(shift.id)}
                        className={cn(
                          "rounded-3xl border px-4 py-4 text-left shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                          active
                            ? "border-blue-300 bg-blue-50 text-blue-900 ring-1 ring-blue-200"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
                        )}
                        aria-pressed={active}
                      >
                        <span className="block text-sm font-black tracking-tight">{shift.label}</span>
                        <span className="mt-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">
                          {shift.detail}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Nights summary */}
              <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
                {nightsCount != null && nightsCount > 0 ? (
                  <p className={cn("text-sm font-bold", availabilityTextAvailable)}>
                    {nightsCount} night{nightsCount !== 1 ? "s" : ""} stay · {selectedStayShift.label}
                  </p>
                ) : (
                  <p className="text-sm font-medium text-slate-400">
                    Select a date range to see your stay duration.
                  </p>
                )}
                {range?.from && range.to ? (
                  <p className="mt-1 text-xs text-slate-500">
                    {format(range.from, "MMM d")} – {format(range.to, "MMM d, yyyy")}
                  </p>
                ) : null}
              </div>
            </>
          ) : null}

          {/* Event: Session times */}
          {bookingTab === "event" ? (
            <>
              <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <legend className="sr-only">Session times</legend>
                <div>
                  <label htmlFor={sessionStartId} className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Session start
                  </label>
                  <div className="mt-2">
                    <TimeSelect
                      id={sessionStartId}
                      value={sessionStartTime}
                      onValueChange={setSessionStartTime}
                      options={timeOptions()}
                      label="Session start time"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor={sessionEndId} className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Session end
                  </label>
                  <div className="mt-2">
                    <TimeSelect
                      id={sessionEndId}
                      value={sessionEndTime}
                      onValueChange={setSessionEndTime}
                      options={timeOptions()}
                      label="Session end time"
                    />
                  </div>
                </div>
              </fieldset>

              {/* Session summary */}
              <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
                {sessionDay ? (
                  <>
                    <p className={cn("text-sm font-bold", plannerInterval ? availabilityTextAvailable : availabilityTextUnavailable)}>
                      {plannerInterval
                        ? `${sessionStartTime} – ${sessionEndTime} session`
                        : "End time must be after start time"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {format(sessionDay, "EEEE, MMM d, yyyy")}
                    </p>
                  </>
                ) : (
                  <p className="text-sm font-medium text-slate-400">
                    Select a date and session times.
                  </p>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
