"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import { addDays, addMonths, format, isAfter, startOfDay, startOfMonth } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type DateRangePickerProps = {
  range: DateRange | undefined;
  onRangeChange: (range: DateRange | undefined) => void;
  className?: string;
  placeholder?: string;
};

const calendarClasses = {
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
  selected: "text-white",
  range_start: "rounded-l-full bg-blue-600 text-white",
  range_end: "rounded-r-full bg-blue-600 text-white",
  range_middle: "rounded-none bg-blue-100 text-slate-900",
  today: "font-black",
  outside: "text-slate-300",
  disabled: "text-slate-300 opacity-40",
};

export function DateRangePicker({ range, onRangeChange, className, placeholder = "Select dates" }: DateRangePickerProps) {
  const tomorrow = addDays(startOfDay(new Date()), 1);
  const tomorrowMonth = startOfMonth(tomorrow);
  const [month, setMonth] = useState<Date>(tomorrowMonth);
  const [open, setOpen] = useState(false);

  const canGoPrev = isAfter(startOfMonth(month), tomorrowMonth);

  const label =
    range?.from && range.to
      ? `${format(range.from, "MMM d")} – ${format(range.to, "MMM d, yyyy")}`
      : range?.from
        ? `${format(range.from, "MMM d, yyyy")} – …`
        : placeholder;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex w-full items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold shadow-sm transition hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
            range?.from ? "text-slate-900" : "text-slate-400",
            className,
          )}
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
          {label}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          align="start"
          className="z-50 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl animate-in fade-in-0 zoom-in-95"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <button
              type="button"
              aria-label="Previous month"
              disabled={!canGoPrev}
              onClick={() => setMonth((m) => addMonths(m, -1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-slate-700">{format(month, "MMMM yyyy")}</span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth((m) => addMonths(m, 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <DayPicker
            mode="range"
            weekStartsOn={1}
            numberOfMonths={1}
            month={month}
            onMonthChange={setMonth}
            hideNavigation
            startMonth={tomorrowMonth}
            selected={range}
            onSelect={(r) => {
              onRangeChange(r);
              if (r?.from && r.to) setOpen(false);
            }}
            disabled={{ before: tomorrow }}
            className="mx-auto w-fit"
            classNames={calendarClasses}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
