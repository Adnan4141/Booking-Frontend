"use client";

import Link from "next/link";
import { CheckCircle2, CircleAlert, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney, isResourceAvailable } from "@/lib/catalog/helpers";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type PartyVenueCardProps = {
  venue: ResourcePublicDto;
  plannerHref: string;
};

export function PartyVenueCard({ venue, plannerHref }: PartyVenueCardProps) {
  const available = isResourceAvailable(venue);

  return (
    <div className="relative overflow-hidden rounded-[3rem] bg-slate-900 p-10 text-white shadow-2xl">
      <div className="absolute right-0 top-0 h-64 w-64 translate-x-1/4 -translate-y-1/4 rounded-full bg-blue-600/20 blur-[100px]" />
      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">
            <PartyPopper className="h-4 w-4" /> Grand Estate
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
              available
                ? "bg-emerald-200/90 text-emerald-950"
                : "bg-rose-200/90 text-rose-900",
            )}
          >
            {available ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <CircleAlert className="h-3.5 w-3.5" />
            )}
            {available ? "Available" : "No availability"}
          </span>
        </div>
        <h3 className="mt-6 text-4xl font-black">{venue.name}</h3>
        <p className="mt-4 max-w-md text-lg text-slate-300">
          {venue.blurb ?? venue.description ?? "Refined event space for elevated celebrations."}
        </p>

        <div className="mt-12 flex flex-wrap items-center gap-8">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Starting from
            </p>
            <p className="text-3xl font-black">{formatMoney(venue.basePrice)}</p>
          </div>
          {available ? (
            <Link
              href={plannerHref}
              className="rounded-2xl bg-white px-8 py-4 text-sm font-black uppercase tracking-widest text-slate-900 transition-all hover:bg-blue-400 hover:text-white active:scale-95"
              onClick={() => {
                try {
                  sessionStorage.setItem("bookingResourceId", venue.id);
                } catch {
                  // ignore
                }
              }}
            >
              Request Proposal
            </Link>
          ) : (
            <span className="rounded-2xl bg-slate-700 px-8 py-4 text-sm font-black uppercase tracking-widest text-slate-300">
              Unavailable
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
