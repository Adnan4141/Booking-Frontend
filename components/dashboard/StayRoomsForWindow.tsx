"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, BedDouble, MoonStar, SunMedium } from "lucide-react";
import type { ResourcePublicDto } from "@/lib/catalog/dto";
import type { BookingShift } from "@/lib/booking/constants";
import type { StayPlannerWindow } from "@/lib/booking/planner-intervals";
import {
  availabilityTextAvailable,
  availabilityTextUnavailable,
} from "@/lib/ui/availability-status-styles";
import { cn } from "@/lib/utils";

type SlotState = "loading" | "available" | "unavailable" | "error";

type ShiftSlotById = Record<string, Partial<Record<BookingShift, SlotState>>>;

type Props = {
  rooms: ResourcePublicDto[];
  plannerWindow: StayPlannerWindow | null;
  catalogLoading: boolean;
};

export function StayRoomsForWindow({ rooms, plannerWindow, catalogLoading }: Props) {
  const [slotById, setSlotById] = useState<ShiftSlotById>({});

  const stayRooms = useMemo(() => rooms.filter((r) => r.kind === "ROOM"), [rooms]);

  useEffect(() => {
    if (!plannerWindow || stayRooms.length === 0 || plannerWindow.windows.length === 0) {
      setSlotById({});
      return;
    }

    const loading: ShiftSlotById = {};
    for (const room of stayRooms) {
      loading[room.id] = Object.fromEntries(plannerWindow.windows.map((window) => [window.shift, "loading"])) as Partial<
        Record<BookingShift, SlotState>
      >;
    }
    setSlotById(loading);

    const ac = new AbortController();
    const timer = globalThis.setTimeout(() => {
      void (async () => {
        const entries = await Promise.all(
          stayRooms.map(async (room): Promise<[string, Partial<Record<BookingShift, SlotState>>]> => {
            const next: Partial<Record<BookingShift, SlotState>> = {};
            try {
              await Promise.all(
                plannerWindow.windows.map(async (window) => {
                  const qs = new URLSearchParams({
                    resourceId: room.id,
                    startAt: window.startAt,
                    endAt: window.endAt,
                  });
                  const res = await fetch(`/api/availability?${qs.toString()}`, {
                    cache: "no-store",
                    signal: ac.signal,
                  });
                  const data = (await res.json()) as { ok?: boolean; available?: boolean };
                  next[window.shift] = !res.ok || data.ok === false ? "error" : data.available ? "available" : "unavailable";
                }),
              );
              return [room.id, next];
            } catch (e) {
              const fallback = Object.fromEntries(
                plannerWindow.windows.map((window) => [window.shift, e instanceof DOMException && e.name === "AbortError" ? "loading" : "error"]),
              ) as Partial<Record<BookingShift, SlotState>>;
              return [room.id, fallback];
            }
          }),
        );

        if (ac.signal.aborted) return;
        setSlotById(Object.fromEntries(entries));
      })();
    }, 450);

    return () => {
      globalThis.clearTimeout(timer);
      ac.abort();
    };
  }, [stayRooms, plannerWindow]);

  const sortedRooms = useMemo(() => {
    const score = (shiftStates: Partial<Record<BookingShift, SlotState>> | undefined) => {
      const values = Object.values(shiftStates ?? {});
      if (values.includes("available")) return 0;
      if (values.includes("loading") || values.length === 0) return 1;
      if (values.includes("error")) return 2;
      return 3;
    };
    return [...stayRooms].sort(
      (a, b) => score(slotById[a.id]) - score(slotById[b.id]) || a.name.localeCompare(b.name),
    );
  }, [stayRooms, slotById]);

  if (!plannerWindow) return null;

  if (catalogLoading) {
    return (
      <div className="mt-10 rounded-3xl border border-slate-200/80 bg-slate-50/80 p-6 ring-1 ring-slate-900/5">
        <div className="h-4 w-48 animate-pulse rounded-full bg-slate-200" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/80" />
          ))}
        </div>
      </div>
    );
  }

  if (stayRooms.length === 0) return null;

  return (
    <div className="mt-10 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm ring-1 ring-slate-900/5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-lg font-black text-slate-900">Suites for your dates</h3>
          <p className="text-sm font-medium text-slate-500">
            Each suite is checked against both shift windows for the selected date range.
          </p>
        </div>
        <Link
          href="#section-guest-rooms"
          className="text-sm font-bold text-blue-600 hover:underline"
        >
          View full cards
        </Link>
      </div>

      <ul className="mt-5 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {sortedRooms.map((room) => {
          const slot = slotById[room.id] ?? {};
          const daySlot = slot.DAY;
          const nightSlot = slot.NIGHT;
          const isOccupied = room.status === "OCCUPIED";
          const hasError = daySlot === "error" || nightSlot === "error";
          const isLoading = daySlot === "loading" || nightSlot === "loading" || (!daySlot && !nightSlot);
          const dayAvailable = daySlot === "available";
          const nightAvailable = nightSlot === "available";
          const bothAvailable = dayAvailable && nightAvailable;
          const noShiftAvailable = !dayAvailable && !nightAvailable && !isLoading && !hasError;

          const badgeLabel = isLoading
            ? "Checking…"
            : hasError
              ? "Check failed"
              : bothAvailable
                ? "Both shifts"
                : dayAvailable
                  ? "Day only"
                  : nightAvailable
                    ? "Night only"
                    : "Not available";

          const badgeClassName = isLoading
            ? "bg-slate-200/80 text-slate-500"
            : hasError
              ? "bg-amber-600 text-white"
              : bothAvailable
                ? "bg-emerald-600 text-white"
                : dayAvailable || nightAvailable
                  ? "bg-blue-600 text-white"
                  : "bg-slate-600 text-white";

          return (
            <li
              key={room.id}
              className={cn(
                "flex flex-col gap-2 rounded-2xl border px-4 py-3 ring-1 transition-colors",
                bothAvailable && "border-emerald-200/80 bg-emerald-50/50 ring-emerald-900/5",
                (dayAvailable || nightAvailable) && !bothAvailable && "border-blue-200/80 bg-blue-50/50 ring-blue-900/5",
                noShiftAvailable && "border-slate-200 bg-slate-50 ring-slate-900/5",
                isLoading && "border-slate-200 bg-white ring-slate-900/5",
                hasError && "border-amber-200 bg-amber-50/40 ring-amber-900/10",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="block min-w-0 text-sm font-bold text-slate-900">{room.name}</span>
                  <span className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500">
                    <BedDouble className="h-3.5 w-3.5" />
                    {plannerWindow.selectedShift === "DAY" ? "Planner focused on day shift" : "Planner focused on night shift"}
                  </span>
                </div>
                <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest", badgeClassName)}>
                  {badgeLabel}
                </span>
              </div>
              {isOccupied ? (
                <p className="text-xs font-medium text-slate-500">Marked occupied in catalog.</p>
              ) : null}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { shift: "DAY" as const, label: "Day Shift", state: daySlot, icon: SunMedium },
                  { shift: "NIGHT" as const, label: "Night Shift", state: nightSlot, icon: MoonStar },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = plannerWindow.selectedShift === item.shift;
                  return (
                    <div
                      key={item.shift}
                      className={cn(
                        "rounded-2xl border px-3 py-3",
                        item.state === "available" && "border-emerald-200 bg-emerald-50/70",
                        item.state === "unavailable" && "border-slate-200 bg-slate-50",
                        item.state === "error" && "border-amber-200 bg-amber-50/60",
                        (item.state === "loading" || !item.state) && "border-slate-200 bg-white",
                        active && "ring-2 ring-blue-200",
                      )}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {item.state === "available"
                          ? "Available"
                          : item.state === "unavailable"
                            ? "Unavailable"
                            : item.state === "error"
                              ? "Check failed"
                              : "Checking…"}
                      </p>
                    </div>
                  );
                })}
              </div>
              {hasError ? (
                <p className="text-xs font-semibold text-amber-900">
                  Could not verify both shifts for this suite. Try again or pick different dates.
                </p>
              ) : null}
              {noShiftAvailable ? (
                <p className={cn("text-xs font-semibold", availabilityTextUnavailable)}>
                  Both shift windows are blocked by booking rules, active holds, or existing reservations.
                </p>
              ) : null}
              {(dayAvailable || nightAvailable) && !hasError ? (
                <p className={cn("flex items-center gap-1 text-xs font-semibold", availabilityTextAvailable)}>
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {bothAvailable
                    ? "This suite is ready for either shift in the planner."
                    : dayAvailable
                      ? "This suite is ready for the day shift in the planner."
                      : "This suite is ready for the night shift in the planner."}
                </p>
              ) : null}
              <Link
                href="#availability"
                onClick={() => {
                  try {
                    sessionStorage.setItem("bookingResourceId", room.id);
                  } catch {
                    /* ignore */
                  }
                }}
                className="mt-1 text-center text-xs font-bold text-blue-600 hover:underline"
              >
                Select in planner
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
