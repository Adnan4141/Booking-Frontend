"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { shouldBypassImageOptimization } from "@/lib/remote-image";
import { AvailabilityBadge } from "@/components/booking/AvailabilityBadge";
import { catalogPriceSuffix, formatMoney, formatRemaining } from "@/lib/catalog/helpers";
import type { AvailabilityState } from "@/hooks/useResourceAvailability";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

function kindLabel(kind: ResourcePublicDto["kind"]): string {
  if (kind === "ROOM") return "Room";
  if (kind === "PICNIC_SPOT") return "Picnic spot";
  if (kind === "PARTY_VENUE") return "Party venue";
  if (kind === "RESORT_VENUE") return "Resort venue";
  return "Venue";
}

export type BookingResourceCardProps = {
  resource: ResourcePublicDto;
  selected: boolean;
  availabilityState: AvailabilityState;
  holdExpiresAtIso?: string;
  onSelect: () => void;
};

export function BookingResourceCard({
  resource,
  selected,
  availabilityState,
  holdExpiresAtIso,
  onSelect,
}: BookingResourceCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const canSelect = availabilityState === "available" || availabilityState === "idle";

  useEffect(() => {
    if (availabilityState !== "hold" || !holdExpiresAtIso) {
      return;
    }
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [availabilityState, holdExpiresAtIso]);

  const holdRemainingSec =
    availabilityState === "hold" && holdExpiresAtIso
      ? Math.max(0, Math.ceil((new Date(holdExpiresAtIso).getTime() - nowMs) / 1000))
      : 0;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={!canSelect}
      onClick={onSelect}
      className={cn(
        "overflow-hidden rounded-2xl border text-left shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
        selected
          ? "border-blue-500 bg-blue-50/80 ring-2 ring-blue-200"
          : "border-slate-200 bg-white hover:shadow-md",
        !canSelect && "cursor-not-allowed opacity-60 hover:shadow-sm",
      )}
    >
      <div className="relative h-40 w-full bg-slate-100">
        {availabilityState === "checking" ? (
          <div className="absolute inset-0 animate-pulse bg-slate-200" aria-hidden />
        ) : (
          <Image
            src={resource.imageUrl}
            alt={resource.imageAlt || resource.name}
            fill
            unoptimized={shouldBypassImageOptimization(resource.imageUrl)}
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 50vw"
          />
        )}
        {selected ? (
          <span className="absolute left-2 top-2 inline-flex rounded-full bg-white/95 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-blue-800 shadow-sm ring-1 ring-slate-200/80">
            Selected
          </span>
        ) : null}
        <span className="absolute right-2 top-2 rounded-full bg-white/95 px-2 py-0.5 shadow-sm ring-1 ring-slate-200/80 [&>span]:mt-0">
          <AvailabilityBadge state={availabilityState} />
        </span>
        {availabilityState === "hold" && holdExpiresAtIso ? (
          <span className="absolute bottom-2 left-2 rounded-full bg-amber-100/95 px-2 py-1 text-[10px] font-black uppercase tracking-widest text-amber-900 ring-1 ring-amber-200/80">
            {formatRemaining(holdRemainingSec)} left
          </span>
        ) : null}
      </div>

      <div className="space-y-1 p-4">
        <h3 className="font-bold text-slate-900">{resource.name}</h3>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{kindLabel(resource.kind)}</p>
        {resource.guestCount != null ? (
          <p className="text-xs text-slate-500">Up to {resource.guestCount} guests</p>
        ) : null}
        <p className="pt-1 font-semibold text-blue-700">
          {formatMoney(resource.basePrice)}
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {" "}
            {catalogPriceSuffix(resource.priceUnit)}
          </span>
        </p>
      </div>
    </button>
  );
}
