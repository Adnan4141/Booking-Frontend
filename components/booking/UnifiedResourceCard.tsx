"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { shouldBypassImageOptimization } from "@/lib/remote-image";
import { AvailabilityBadge } from "@/components/booking/AvailabilityBadge";
import { catalogPriceSuffix, formatMoney, formatRemaining } from "@/lib/catalog/helpers";
import type { AvailabilityState } from "@/hooks/useResourceAvailability";
import type { ActiveHold } from "@/hooks/useHolds";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type UnifiedResourceCardProps = {
  resource: ResourcePublicDto;
  state: AvailabilityState;
  /** Contextual label, e.g. "3 nights · Day Shift" or "Day Slot (09:00–17:00)" */
  contextLabel: string;
  activeHold: ActiveHold | null;
  clockNowMs: number;
  canPlaceHold: boolean;
  holdBusy: boolean;
  onPlaceHold: () => void;
  onBookNow: () => void;
};

const KIND_LABELS: Record<string, string> = {
  ROOM: "Room",
  PICNIC_SPOT: "Picnic Spot",
  PARTY_VENUE: "Party Venue",
  RESORT_VENUE: "Resort Venue",
};

export function UnifiedResourceCard({
  resource,
  state,
  contextLabel,
  activeHold,
  clockNowMs,
  canPlaceHold,
  holdBusy,
  onPlaceHold,
  onBookNow,
}: UnifiedResourceCardProps) {
  const tier = resource.tier ?? KIND_LABELS[resource.kind] ?? "Resource";
  const remainingSec = activeHold
    ? Math.max(0, Math.ceil((new Date(activeHold.expiresAt).getTime() - clockNowMs) / 1000))
    : 0;

  const metaLine = [resource.guestLabel, resource.featureLabel, resource.capacityLabel]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="group grid grid-cols-1 items-center gap-4 rounded-3xl border border-slate-200/80 bg-white px-4 py-4 shadow-sm transition hover:shadow-md md:grid-cols-[5rem_minmax(0,1.6fr)_minmax(0,1.1fr)_auto]">
      {/* Thumbnail */}
      <div className="relative h-20 overflow-hidden rounded-2xl">
        <Image
          src={resource.imageUrl}
          alt={resource.imageAlt || resource.name}
          fill
          unoptimized={shouldBypassImageOptimization(resource.imageUrl)}
          className="object-cover"
          sizes="80px"
        />
      </div>

      {/* Info */}
      <div>
        <p className="text-lg font-black text-slate-900">{resource.name}</p>
        <p className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          {tier}
        </p>
        {metaLine ? (
          <p className="mt-2 text-xs font-semibold text-slate-500">{metaLine}</p>
        ) : resource.blurb ? (
          <p className="mt-2 line-clamp-2 text-xs font-semibold text-slate-500">{resource.blurb}</p>
        ) : null}
      </div>

      {/* Status */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-1 lg:grid-cols-2">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Window
          </p>
          <p className="mt-1 text-sm font-bold text-slate-700">{contextLabel}</p>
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
                  : "Unavailable"}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</p>
          <AvailabilityBadge state={state} />
          <p className="mt-1 text-xs font-semibold text-slate-500">
            {resource.status === "AVAILABLE" ? "Open" : "Blocked"}
          </p>
        </div>
      </div>

      {/* Price + Actions */}
      <div className="flex items-center justify-between gap-3 md:justify-end">
        <div className="text-right">
          <p className="text-lg font-black text-blue-700">{formatMoney(resource.basePrice)}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {catalogPriceSuffix(resource.priceUnit)}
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
