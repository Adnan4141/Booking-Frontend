"use client";

import { useMemo, useState } from "react";
import { Filter } from "lucide-react";
import { addDays, startOfDay, startOfMonth } from "date-fns";
import type { BookingShift } from "@/lib/booking/constants";
import { buildStayShiftIsoInterval } from "@/lib/booking/planner-intervals";
import { useCatalog } from "@/hooks/useCatalog";
import { useResourceAvailability } from "@/hooks/useResourceAvailability";
import { useHolds } from "@/hooks/useHolds";
import { ResortDateSlotPicker } from "@/components/resort/ResortDateSlotPicker";
import { UnifiedResourceCard } from "@/components/booking/UnifiedResourceCard";
import { HoldModal } from "@/components/booking/HoldModal";
import { availabilityErrorBanner } from "@/lib/ui/availability-status-styles";

export function ResortPage() {
  const { resources: resortVenues, loading, error } = useCatalog(["RESORT_VENUE"]);
  const [resortDate, setResortDate] = useState<Date | undefined>();
  const [resortShift, setResortShift] = useState<BookingShift>("DAY");
  const [resortCalendarMonth, setResortCalendarMonth] = useState<Date>(() =>
    startOfMonth(addDays(startOfDay(new Date()), 1)),
  );

  const interval = useMemo(() => {
    if (!resortDate) return null;
    return buildStayShiftIsoInterval({ from: resortDate, to: resortDate }, resortShift);
  }, [resortDate, resortShift]);

  const { availabilityById } = useResourceAvailability(resortVenues, interval);

  const holds = useHolds(true);

  const slotLabel = resortDate
    ? resortShift === "DAY"
      ? "Day (09:00–17:00)"
      : "Night (17:00–09:00)"
    : "No date selected";

  return (
    <>
      {error ? <p className={availabilityErrorBanner}>{error}</p> : null}

      <section className="space-y-8 pb-20">
        <ResortDateSlotPicker
          date={resortDate}
          onDateChange={setResortDate}
          shift={resortShift}
          onShiftChange={setResortShift}
          calendarMonth={resortCalendarMonth}
          onCalendarMonthChange={setResortCalendarMonth}
        />

        {/* Venue Cards */}
        <div>
          <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-3xl font-black tracking-tight text-slate-900">
                  Resort Venues
                </h2>
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  {loading
                    ? "Loading venues..."
                    : `${resortVenues.length} venue${resortVenues.length !== 1 ? "s" : ""} — select a date & slot to check availability`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-700"
                >
                  <Filter className="h-3.5 w-3.5" />
                  Filter Type
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-black uppercase tracking-widest text-white disabled:opacity-50"
                  onClick={() => holds.setHoldModalOpen(true)}
                  disabled={!holds.activeHolds.length}
                >
                  Active Holds ({holds.activeHolds.length})
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {loading
              ? [1, 2, 3].map((index) => (
                  <div
                    key={index}
                    className="h-34 animate-pulse rounded-3xl bg-slate-200"
                  />
                ))
              : resortVenues.map((venue) => {
                  const state = resortDate
                    ? (availabilityById[venue.id] ?? "idle")
                    : "idle";
                  const canReserve = state === "available";
                  const activeHold = holds.activeHoldByResourceId[venue.id] ?? null;
                  const canPlaceHold =
                    !!resortDate &&
                    canReserve &&
                    !activeHold &&
                    holds.activeHolds.length < 5;
                  return (
                    <UnifiedResourceCard
                      key={venue.id}
                      resource={venue}
                      state={state}
                      contextLabel={slotLabel}
                      activeHold={activeHold}
                      clockNowMs={holds.clockNowMs}
                      canPlaceHold={canPlaceHold}
                      holdBusy={!!holds.holdBusyByResourceId[venue.id]}
                      onPlaceHold={() => {
                        if (!interval) {
                          holds.setHoldModalError(
                            "Select a date and slot before placing a hold.",
                          );
                          return;
                        }
                        void holds.placeHold(
                          venue.id,
                          interval.startAt,
                          interval.endAt,
                        );
                      }}
                      onBookNow={() => {
                        if (!activeHold) return;
                        holds.setSelectedHoldId(activeHold.id);
                        holds.setHoldModalOpen(true);
                      }}
                    />
                  );
                })}
          </div>
        </div>
      </section>

      {holds.holdModalOpen ? (
        <HoldModal
          holds={holds.activeHolds}
          selectedHoldId={holds.selectedHoldId}
          onSelectHold={holds.setSelectedHoldId}
          onClose={() => holds.setHoldModalOpen(false)}
          email={holds.holdEmail}
          onEmailChange={holds.setHoldEmail}
          onConfirm={() => void holds.confirmBooking()}
          onRelease={(id) => void holds.releaseHold(id)}
          busy={holds.holdActionBusy}
          error={holds.holdModalError}
          success={holds.holdModalSuccess}
          clockNowMs={holds.clockNowMs}
        />
      ) : null}
    </>
  );
}
