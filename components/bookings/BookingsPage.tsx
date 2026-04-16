"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Search, ChevronLeft, ChevronRight, LayoutGrid, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/catalog/helpers";
import { shouldBypassImageOptimization } from "@/lib/remote-image";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type BookingRow = {
  id: string;
  resourceId: string;
  resource: ResourcePublicDto;
  startAt: string;
  endAt: string;
  guestEmail: string;
  createdAt: string;
};

type FetchResult = {
  ok: boolean;
  bookings: BookingRow[];
  total: number;
  page: number;
  limit: number;
};

const KIND_OPTIONS = [
  { value: "", label: "All types" },
  { value: "ROOM", label: "Rooms" },
  { value: "PICNIC_SPOT", label: "Picnic" },
  { value: "PARTY_VENUE", label: "Party" },
  { value: "RESORT_VENUE", label: "Resort" },
] as const;

const CATEGORY_ORDER: { kind: string; title: string }[] = [
  { kind: "ROOM", title: "Room Bookings" },
  { kind: "RESORT_VENUE", title: "Resort Bookings" },
  { kind: "PICNIC_SPOT", title: "Picnic Bookings" },
  { kind: "PARTY_VENUE", title: "Party Bookings" },
];

const LIMIT = 20;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function kindBadge(kind: string) {
  const map: Record<string, { label: string; className: string }> = {
    ROOM: { label: "Room", className: "bg-blue-100 text-blue-800" },
    PICNIC_SPOT: { label: "Picnic", className: "bg-emerald-100 text-emerald-800" },
    PARTY_VENUE: { label: "Party", className: "bg-violet-100 text-violet-800" },
    RESORT_VENUE: { label: "Resort", className: "bg-amber-100 text-amber-800" },
  };
  const m = map[kind] ?? { label: kind, className: "bg-slate-100 text-slate-800" };
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest",
        m.className,
      )}
    >
      {m.label}
    </span>
  );
}

type ViewMode = "cards" | "table";

function BookingCard({ booking }: { booking: BookingRow }) {
  return (
    <article className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-4 py-4 shadow-sm transition hover:shadow-md">
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">
        <Image
          src={booking.resource.imageUrl}
          alt={booking.resource.imageAlt || booking.resource.name}
          fill
          unoptimized={shouldBypassImageOptimization(booking.resource.imageUrl)}
          className="object-cover"
          sizes="56px"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-black text-slate-900">{booking.resource.name}</p>
          {kindBadge(booking.resource.kind)}
        </div>
        <p className="mt-1 truncate text-xs font-semibold text-slate-500">{booking.guestEmail}</p>
        <p className="mt-1 text-xs text-slate-400">
          {formatDate(booking.startAt)} → {formatDate(booking.endAt)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-black text-blue-700">{formatMoney(booking.resource.basePrice)}</p>
        <p className="mt-1 text-[10px] font-semibold text-slate-400">
          {formatDate(booking.createdAt)}
        </p>
      </div>
    </article>
  );
}

export function BookingsPage() {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<FetchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (kind) params.set("kind", kind);
      params.set("page", String(page));
      params.set("limit", String(LIMIT));
      const res = await fetch(`/api/bookings?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch bookings");
      const json = (await res.json()) as FetchResult;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [search, kind, page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  const grouped = useMemo(() => {
    if (!data) return [];
    return CATEGORY_ORDER.map((cat) => ({
      ...cat,
      bookings: data.bookings.filter((b) => b.resource.kind === cat.kind),
    })).filter((g) => g.bookings.length > 0);
  }, [data]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        >
          {KIND_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="flex rounded-xl border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            className={cn(
              "rounded-lg p-2 transition",
              viewMode === "cards"
                ? "bg-slate-900 text-white"
                : "text-slate-400 hover:text-slate-600",
            )}
            aria-label="Card view"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={cn(
              "rounded-lg p-2 transition",
              viewMode === "table"
                ? "bg-slate-900 text-white"
                : "text-slate-400 hover:text-slate-600",
            )}
            aria-label="Table view"
          >
            <Table2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && !data && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        </div>
      )}

      {data && data.bookings.length === 0 && (
        <div className="py-16 text-center text-sm text-slate-400">No bookings found.</div>
      )}

      {/* Card view — grouped by category */}
      {data && data.bookings.length > 0 && viewMode === "cards" && (
        <div className="space-y-10">
          {grouped.map((group) => (
            <section key={group.kind}>
              <div className="mb-4 flex items-center gap-3">
                <h3 className="text-xl font-black text-slate-900">{group.title}</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-slate-500">
                  {group.bookings.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {group.bookings.map((b) => (
                  <BookingCard key={b.id} booking={b} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Table view */}
      {data && data.bookings.length > 0 && viewMode === "table" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Guest</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Resource</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Type</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Check-in</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Check-out</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Price</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Booked</th>
              </tr>
            </thead>
            <tbody>
              {data.bookings.map((b) => (
                <tr key={b.id} className="border-b border-slate-50 transition hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-semibold text-slate-700">{b.guestEmail}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{b.resource.name}</td>
                  <td className="px-4 py-3">{kindBadge(b.resource.kind)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(b.startAt)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(b.endAt)}</td>
                  <td className="px-4 py-3 font-bold text-blue-700">{formatMoney(b.resource.basePrice)}</td>
                  <td className="px-4 py-3 text-slate-400">{formatDate(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {data && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-400">
            {data.total} booking{data.total === 1 ? "" : "s"} total
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-slate-600">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
