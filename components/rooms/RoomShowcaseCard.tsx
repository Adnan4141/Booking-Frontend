"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, Users } from "lucide-react";
import { shouldBypassImageOptimization } from "@/lib/remote-image";
import { catalogPriceSuffix, formatMoney } from "@/lib/catalog/helpers";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type RoomShowcaseCardProps = {
  room: ResourcePublicDto;
  plannerHref: string;
};

export function RoomShowcaseCard({ room, plannerHref }: RoomShowcaseCardProps) {
  const tier = room.tier ?? "Premium";
  const guestLabel = room.guestLabel ?? "Signature stay";
  const featureLabel = room.featureLabel ?? "Curated comfort";

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[2.5rem] bg-white shadow-lg ring-1 ring-slate-200 transition-all hover:-translate-y-2 hover:shadow-2xl">
      <div className="relative h-64 overflow-hidden">
        <Image
          src={room.imageUrl}
          alt={room.imageAlt || room.name}
          fill
          unoptimized={shouldBypassImageOptimization(room.imageUrl)}
          className="object-cover transition-transform duration-700 group-hover:scale-110"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-linear-to-t from-slate-900/80 via-transparent to-transparent" />
        <div className="absolute left-6 top-6">
          <span className="rounded-full bg-white/20 px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-white backdrop-blur-md ring-1 ring-white/30">
            {tier}
          </span>
        </div>
        <div className="absolute bottom-6 left-6">
          <p className="text-2xl font-black text-white">{room.name}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {guestLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <Star className="h-4 w-4 text-amber-400" />
              {featureLabel}
            </span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-2xl font-black text-blue-600">{formatMoney(room.basePrice)}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {catalogPriceSuffix(room.priceUnit)}
            </p>
          </div>
          <Link
            href={plannerHref}
            className="rounded-2xl bg-slate-900 px-6 py-3 text-sm font-black text-white transition-all hover:bg-blue-600 active:scale-95"
            onClick={() => {
              try {
                sessionStorage.setItem("bookingResourceId", room.id);
              } catch {
                // ignore
              }
            }}
          >
            Reserve
          </Link>
        </div>
      </div>
    </article>
  );
}
