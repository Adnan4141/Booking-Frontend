"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths, format, isAfter, startOfDay, startOfMonth } from "date-fns";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { BOOKING_SHIFTS, type BookingShift } from "@/lib/booking/constants";
import { cn } from "@/lib/utils";

type ResortDateSlotPickerProps = {
  date: Date | undefined;
  onDateChange: (date: Date | undefined) => void;
  shift: BookingShift;
  onShiftChange: (shift: BookingShift) => void;
  calendarMonth: Date;
  onCalendarMonthChange: (month: Date) => void;
};

export function ResortDateSlotPicker({
  date,
  onDateChange,
  shift,
  onShiftChange,
  calendarMonth,
  onCalendarMonthChange,
}: ResortDateSlotPickerProps) {
  const tomorrow = addDays(startOfDay(new Date()), 1);
  const tomorrowMonth = startOfMonth(tomorrow);

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/50 ring-1 ring-slate-200">
      <div className="border-b border-slate-100 px-6 py-5">
        <h2 className="text-xl font-black text-slate-900">Select Date &amp; Slot</h2>
        <p className="mt-1 text-sm text-slate-500">
          Pick a date and choose your preferred time slot to check live availability for each venue.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-2">
        {/* Date Picker */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Event Date</p>
          <div className="mt-3 flex items-stretch gap-2">
            <div className="flex shrink-0 flex-col justify-center">
              <button
                type="button"
                aria-label="Previous month"
                disabled={!isAfter(startOfMonth(calendarMonth), tomorrowMonth)}
                onClick={() => onCalendarMonthChange(addMonths(calendarMonth, -1))}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="min-w-0 flex-1 overflow-x-auto rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
              <DayPicker
                mode="single"
                weekStartsOn={1}
                numberOfMonths={1}
                month={calendarMonth}
                onMonthChange={onCalendarMonthChange}
                hideNavigation
                startMonth={tomorrowMonth}
                selected={date}
                onSelect={(d) => onDateChange(d ?? undefined)}
                disabled={{ before: tomorrow }}
                className="mx-auto w-fit max-w-full"
                classNames={{
                  month: "space-y-3",
                  caption_label: "text-sm font-bold text-slate-800",
                  month_caption: "flex items-center justify-center",
                  weekdays:
                    "grid grid-cols-7 text-[11px] font-bold uppercase tracking-widest text-slate-400",
                  weekday: "py-2 text-center",
                  week: "grid grid-cols-7",
                  day: "relative p-0 text-center text-sm",
                  day_button:
                    "mx-auto flex h-10 w-10 items-center justify-center rounded-full font-semibold text-slate-800 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                  selected: "bg-blue-600 text-white",
                  today: "font-black",
                  outside: "text-slate-300",
                  disabled: "text-slate-300 opacity-40",
                }}
              />
            </div>
            <div className="flex shrink-0 flex-col justify-center">
              <button
                type="button"
                aria-label="Next month"
                onClick={() => onCalendarMonthChange(addMonths(calendarMonth, 1))}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </div>
          {date ? (
            <p className="mt-2 text-sm font-bold text-blue-700">
              Selected: {format(date, "EEE, MMM d, yyyy")}
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              No date selected. Pick a date to check availability.
            </p>
          )}
        </div>

        {/* Slot Picker */}
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Time Slot</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BOOKING_SHIFTS.map((s) => {
              const active = shift === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onShiftChange(s.id)}
                  className={cn(
                    "rounded-3xl border px-4 py-4 text-left shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                    active
                      ? "border-blue-300 bg-blue-50 text-blue-900 ring-1 ring-blue-200"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
                  )}
                  aria-pressed={active}
                >
                  <span className="block text-sm font-black tracking-tight">{s.label}</span>
                  <span className="mt-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">
                    {s.detail}
                  </span>
                  <span className="mt-3 block text-sm font-medium text-slate-600">
                    {s.id === "DAY"
                      ? "Morning to evening — full daytime session."
                      : "Evening through overnight — next morning checkout."}
                  </span>
                </button>
              );
            })}
          </div>
          {date ? (
            <p className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 ring-1 ring-blue-100">
              Checking:{" "}
              <strong>
                {shift === "DAY"
                  ? "Day Slot (09:00–17:00)"
                  : "Night Slot (17:00–09:00 next day)"}
              </strong>{" "}
              on <strong>{format(date, "MMM d, yyyy")}</strong>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
