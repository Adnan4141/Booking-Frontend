"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { shouldBypassImageOptimization } from "@/lib/remote-image";
import { AvailabilityBadge } from "@/components/booking/AvailabilityBadge";
import { catalogPriceSuffix, formatMoney, formatRemaining } from "@/lib/catalog/helpers";
import type { AvailabilityState } from "@/hooks/useResourceAvailability";
import type { ActiveHold } from "@/hooks/useHolds";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type RoomCardProps = {
  room: ResourcePublicDto;
  state: AvailabilityState;
  selectedShiftLabel: string;
  activeHold: ActiveHold | null;
  clockNowMs: number;
  canPlaceHold: boolean;
  holdBusy: boolean;
  onPlaceHold: () => void;
  onBookNow: () => void;
};

export function RoomCard({
  room,
  state,
  selectedShiftLabel,
  activeHold,
  clockNowMs,
  canPlaceHold,
  holdBusy,
  onPlaceHold,
  onBookNow,
}: RoomCardProps) {
  const tier = room.tier ?? "Premium";
  const guestLabel = room.guestLabel ?? "Signature stay";
  const featureLabel = room.featureLabel ?? "Curated comfort";
  const remainingSec = activeHold
    ? Math.max(0, Math.ceil((new Date(activeHold.expiresAt).getTime() - clockNowMs) / 1000))
    : 0;

  return (
    <article className="group grid grid-cols-1 items-center gap-4 rounded-3xl border border-slate-200/80 bg-white px-4 py-4 shadow-sm transition hover:shadow-md md:grid-cols-[5rem_minmax(0,1.6fr)_minmax(0,1.1fr)_auto]">
      <div className="relative h-20 overflow-hidden rounded-2xl">
        <Image
          src={room.imageUrl}
          alt={room.imageAlt || room.name}
          fill
          unoptimized={shouldBypassImageOptimization(room.imageUrl)}
          className="object-cover"
          sizes="80px"
        />
      </div>

      <div>
        <p className="text-lg font-black text-slate-900">{room.name}</p>
        <p className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          {tier}
        </p>
        <p className="mt-2 text-xs font-semibold text-slate-500">
          {guestLabel} · {featureLabel}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-1 lg:grid-cols-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Selected Shift
          </p>
          <p className="mt-1 text-sm font-bold text-slate-700">{selectedShiftLabel}</p>
          <p
            className={cn(
              "mt-1 text-xs font-bold",
              state === "available"
                ? "text-emerald-700"
                : state === "idle"
                  ? "text-slate-400"
                  : "text-rose-600",
            )}
          >
            {state === "available"
              ? "Available"
              : state === "checking"
                ? "Checking..."
                : state === "idle"
                  ? "Select dates first"
                  : "Booked / Hold"}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</p>
          <AvailabilityBadge state={state} />
          <p className="mt-1 text-xs font-semibold text-slate-500">
            {room.status === "AVAILABLE" ? "Catalog open" : "Catalog blocked"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 md:justify-end">
        <div className="text-right">
          <p className="text-lg font-black text-blue-700">{formatMoney(room.basePrice)}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {catalogPriceSuffix(room.priceUnit)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={cn(
              "rounded-xl px-3 py-2 text-xs font-black uppercase tracking-widest transition",
              canPlaceHold
                ? "bg-slate-900 text-white hover:bg-slate-800"
                : "bg-slate-200 text-slate-500",
            )}
            disabled={!canPlaceHold || holdBusy}
            onClick={onPlaceHold}
          >
            {holdBusy
              ? "Holding..."
              : activeHold
                ? `Held ${formatRemaining(remainingSec)}`
                : "Hold"}
          </button>
          <button
            type="button"
            className={cn(
              "rounded-xl px-4 py-2 text-xs font-black uppercase tracking-widest transition",
              activeHold
                ? "bg-indigo-700 text-white hover:bg-indigo-600"
                : "bg-slate-200 text-slate-500",
            )}
            disabled={!activeHold}
            onClick={onBookNow}
          >
            Book Now
          </button>
        </div>
      </div>
    </article>
  );
}
