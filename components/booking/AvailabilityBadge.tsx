"use client";

import { CheckCircle2, CircleAlert, Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AvailabilityState } from "@/hooks/useResourceAvailability";

function badgeConfig(state: AvailabilityState): { label: string; className: string } {
  if (state === "available") {
    return { label: "Available", className: "bg-emerald-100 text-emerald-800" };
  }
  if (state === "booked") {
    return { label: "Booked", className: "bg-rose-100 text-rose-800" };
  }
  if (state === "hold") {
    return { label: "Hold", className: "bg-amber-100 text-amber-800" };
  }
  if (state === "error") {
    return { label: "Check Failed", className: "bg-slate-200 text-slate-700" };
  }
  if (state === "checking") {
    return { label: "Checking", className: "bg-blue-100 text-blue-800" };
  }
  return { label: "Select Dates", className: "bg-slate-100 text-slate-600" };
}

export function AvailabilityBadge({ state }: { state: AvailabilityState }) {
  const badge = badgeConfig(state);
  return (
    <span
      className={cn(
        "mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest",
        badge.className,
      )}
    >
      {state === "available" ? <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> : null}
      {state === "hold" ? <Clock3 className="mr-1 inline h-3.5 w-3.5" /> : null}
      {state === "booked" || state === "error" ? (
        <CircleAlert className="mr-1 inline h-3.5 w-3.5" />
      ) : null}
      {badge.label}
    </span>
  );
}

export { badgeConfig as availabilityBadgeConfig };
