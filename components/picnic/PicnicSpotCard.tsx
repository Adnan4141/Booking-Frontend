"use client";

import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { shouldBypassImageOptimization } from "@/lib/remote-image";
import { formatMoney, isResourceAvailable } from "@/lib/catalog/helpers";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type PicnicSpotCardProps = {
  spot: ResourcePublicDto;
  plannerHref: string;
};

export function PicnicSpotCard({ spot, plannerHref }: PicnicSpotCardProps) {
  const available = isResourceAvailable(spot);

  return (
    <div className="group flex flex-col overflow-hidden rounded-[2.5rem] bg-white p-4 shadow-md ring-1 ring-slate-100 transition-all hover:shadow-xl sm:flex-row">
      <div className="relative h-64 w-full shrink-0 overflow-hidden rounded-4xl sm:h-auto sm:w-72">
        <Image
          src={spot.imageUrl}
          alt={spot.imageAlt || spot.name}
          fill
          unoptimized={shouldBypassImageOptimization(spot.imageUrl)}
          className="object-cover transition-transform group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, 288px"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-black text-slate-900">{spot.name}</h3>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest",
              available
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-800",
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
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-500">
          {spot.description}
        </p>
        <div className="mt-auto flex items-center justify-between pt-6">
          <div className="flex items-center gap-2 font-bold text-slate-400">
            <Users className="h-4 w-4" />
            {spot.capacityLabel ?? "Open-air capacity configured in settings"}
          </div>
          <div className="text-right">
            <p className="text-xl font-black text-slate-900">{formatMoney(spot.basePrice)}</p>
            {available ? (
              <Link
                href={plannerHref}
                className="text-xs font-black uppercase tracking-widest text-blue-600 hover:text-blue-700"
                onClick={() => {
                  try {
                    sessionStorage.setItem("bookingResourceId", spot.id);
                  } catch {
                    // ignore
                  }
                }}
              >
                Select Spot
              </Link>
            ) : (
              <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                Unavailable
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
