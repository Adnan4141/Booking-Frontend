"use client";

import { useMemo, useState } from "react";
import { Filter } from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import { useResourceAvailability } from "@/hooks/useResourceAvailability";
import { useHolds } from "@/hooks/useHolds";
import {
  BookingPanel,
  type PlanningSummary,
  type SelectionAvailabilityPreview,
} from "@/components/booking/BookingPanel";
import type { EventPlannerWindow } from "@/lib/booking/planner-intervals";
import { UnifiedResourceCard } from "@/components/booking/UnifiedResourceCard";
import { HoldModal } from "@/components/booking/HoldModal";
import { availabilityErrorBanner } from "@/lib/ui/availability-status-styles";

export function PicnicPage() {
  const { resources: picnicSpots, loading, error } = useCatalog(["PICNIC_SPOT"]);
  const [, setPlanningSummary] = useState<PlanningSummary | null>(null);
  const [, setSelectionAvailabilityPreview] = useState<SelectionAvailabilityPreview | null>(null);
  const [eventWindow, setEventWindow] = useState<EventPlannerWindow | null>(null);

  const selectedInterval = useMemo(
    () => (eventWindow ? { startAt: eventWindow.startAt, endAt: eventWindow.endAt } : null),
    [eventWindow],
  );

  const { availabilityById } = useResourceAvailability(picnicSpots, selectedInterval);

  const holds = useHolds(true);

  const contextLabel = eventWindow
    ? `${eventWindow.startTime} – ${eventWindow.endTime}`
    : "Select date & time";

  return (
    <>
      {error ? <p className={availabilityErrorBanner}>{error}</p> : null}

      <section id="availability" className="mb-16 scroll-mt-32">
        <div className="overflow-hidden rounded-3xl bg-white p-2 shadow-xl shadow-slate-200/50 ring-1 ring-slate-200">
          <BookingPanel
            mode="event"
            onPlanningSummaryChange={setPlanningSummary}
            onSelectionAvailabilityPreviewChange={setSelectionAvailabilityPreview}
            onEventWindowChange={setEventWindow}
          />
        </div>
      </section>

      <section id="resources" className="space-y-12 pb-20">
        <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">
                Outdoor Retreats
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {loading
                  ? "Loading outdoor retreats..."
                  : `Showing ${picnicSpots.length} spot${picnicSpots.length !== 1 ? "s" : ""} for your selected window`}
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
            : picnicSpots.map((spot) => {
                const state = availabilityById[spot.id] ?? "idle";
                const canReserve = state === "available";
                const activeHold = holds.activeHoldByResourceId[spot.id] ?? null;
                const canPlaceHold =
                  !!selectedInterval &&
                  canReserve &&
                  !activeHold &&
                  holds.activeHolds.length < 5;
                return (
                  <UnifiedResourceCard
                    key={spot.id}
                    resource={spot}
                    state={state}
                    contextLabel={contextLabel}
                    activeHold={activeHold}
                    clockNowMs={holds.clockNowMs}
                    canPlaceHold={canPlaceHold}
                    holdBusy={!!holds.holdBusyByResourceId[spot.id]}
                    onPlaceHold={() => {
                      if (!selectedInterval) {
                        holds.setHoldModalError(
                          "Select a date and session times before placing a hold.",
                        );
                        return;
                      }
                      void holds.placeHold(
                        spot.id,
                        selectedInterval.startAt,
                        selectedInterval.endAt,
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
