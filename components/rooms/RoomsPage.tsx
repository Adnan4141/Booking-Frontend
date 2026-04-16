"use client";

import { useMemo, useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { Filter } from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import { useResourceAvailability } from "@/hooks/useResourceAvailability";
import { useHolds } from "@/hooks/useHolds";
import {
  BookingPanel,
  type PlanningSummary,
  type SelectionAvailabilityPreview,
} from "@/components/booking/BookingPanel";
import { BOOKING_SHIFTS } from "@/lib/booking/constants";
import type { StayPlannerWindow } from "@/lib/booking/planner-intervals";
import { HoldModal } from "@/components/booking/HoldModal";
import { UnifiedResourceCard } from "@/components/booking/UnifiedResourceCard";
import { availabilityErrorBanner } from "@/lib/ui/availability-status-styles";

export function RoomsPage() {
  const { resources: guestRooms, loading, error } = useCatalog(["ROOM"]);
  const [, setPlanningSummary] = useState<PlanningSummary | null>(null);
  const [, setSelectionAvailabilityPreview] = useState<SelectionAvailabilityPreview | null>(null);
  const [stayPlannerWindow, setStayPlannerWindow] = useState<StayPlannerWindow | null>(null);

  const selectedRoomWindow = useMemo(
    () => stayPlannerWindow?.selectedWindow ?? null,
    [stayPlannerWindow?.selectedWindow],
  );

  const { availabilityById } = useResourceAvailability(guestRooms, selectedRoomWindow);

  const holds = useHolds(true);

  const shiftLabel = useMemo(() => {
    const shift = BOOKING_SHIFTS.find((s) => s.id === stayPlannerWindow?.selectedShift);
    return shift?.label ?? "Day Shift";
  }, [stayPlannerWindow?.selectedShift]);

  const contextLabel = useMemo(() => {
    if (!selectedRoomWindow) return "Select dates & shift";
    const start = new Date(selectedRoomWindow.startAt);
    const end = new Date(selectedRoomWindow.endAt);
    const nights = differenceInCalendarDays(end, start);
    if (nights > 0) return `${nights} night${nights !== 1 ? "s" : ""} · ${shiftLabel}`;
    return shiftLabel;
  }, [selectedRoomWindow, shiftLabel]);

  return (
    <>
      {error ? <p className={availabilityErrorBanner}>{error}</p> : null}

      <section id="availability" className="mb-16 scroll-mt-32">
        <div className="overflow-hidden rounded-3xl bg-white p-2 shadow-xl shadow-slate-200/50 ring-1 ring-slate-200">
          <BookingPanel
            mode="stay"
            onPlanningSummaryChange={setPlanningSummary}
            onSelectionAvailabilityPreviewChange={setSelectionAvailabilityPreview}
            onStayWindowChange={setStayPlannerWindow}
          />
        </div>
      </section>

      <section id="resources" className="space-y-12 pb-20">
        <div id="section-guest-rooms" className="scroll-mt-32">
          <div className="mb-6 rounded-3xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-3xl font-black tracking-tight text-slate-900">
                  Available Rooms
                </h2>
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  {loading
                    ? "Checking live inventory..."
                    : `Showing ${guestRooms.length} rooms for your selected window`}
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
              : guestRooms.map((room) => {
                  const state = availabilityById[room.id] ?? "idle";
                  const canReserve = state === "available";
                  const activeHold = holds.activeHoldByResourceId[room.id] ?? null;
                  const canPlaceHold =
                    !!selectedRoomWindow &&
                    canReserve &&
                    !activeHold &&
                    holds.activeHolds.length < 5;
                  return (
                    <UnifiedResourceCard
                      key={room.id}
                      resource={room}
                      state={state}
                      contextLabel={contextLabel}
                      activeHold={activeHold}
                      clockNowMs={holds.clockNowMs}
                      canPlaceHold={canPlaceHold}
                      holdBusy={!!holds.holdBusyByResourceId[room.id]}
                      onPlaceHold={() => {
                        if (!selectedRoomWindow) {
                          holds.setHoldModalError(
                            "Select a date range and shift before placing a hold.",
                          );
                          return;
                        }
                        void holds.placeHold(
                          room.id,
                          selectedRoomWindow.startAt,
                          selectedRoomWindow.endAt,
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
