"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, CalendarRange, TrendingUp, Wallet } from "lucide-react";
import { useCatalog } from "@/hooks/useCatalog";
import type { ResourcePublicDto } from "@/lib/catalog/dto";
import { formatMoney } from "@/lib/catalog/helpers";

type BookingRow = {
  id: string;
  resourceId: string;
  resource: ResourcePublicDto;
  startAt: string;
  endAt: string;
  guestEmail: string;
  createdAt: string;
};

type BookingsResponse = {
  ok: boolean;
  bookings: BookingRow[];
  total: number;
};

function toLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DashboardHome() {
  const { resources, loading } = useCatalog(["ROOM", "PICNIC_SPOT", "PARTY_VENUE"]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);
  const [upcomingCheckIns, setUpcomingCheckIns] = useState(0);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  useEffect(() => {
    const ac = new AbortController();

    const loadBookings = async () => {
      setBookingsLoading(true);
      setBookingsError(null);
      try {
        const now = new Date();
        const upcomingEnd = new Date(now);
        upcomingEnd.setDate(upcomingEnd.getDate() + 7);

        const upcomingParams = new URLSearchParams({
          from: now.toISOString(),
          to: upcomingEnd.toISOString(),
          limit: "1",
        });

        const [recentResponse, upcomingResponse] = await Promise.all([
          fetch("/api/bookings?limit=100", {
            cache: "no-store",
            signal: ac.signal,
          }),
          fetch(`/api/bookings?${upcomingParams.toString()}`, {
            cache: "no-store",
            signal: ac.signal,
          }),
        ]);

        const [recentPayload, upcomingPayload] = (await Promise.all([
          recentResponse.json(),
          upcomingResponse.json(),
        ])) as [BookingsResponse, BookingsResponse];

        if (
          !recentResponse.ok ||
          !recentPayload.ok ||
          !upcomingResponse.ok ||
          !upcomingPayload.ok
        ) {
          setBookingsError("Could not load dashboard activity.");
          setBookings([]);
          setBookingsTotal(0);
          setUpcomingCheckIns(0);
          return;
        }

        setBookings(recentPayload.bookings);
        setBookingsTotal(recentPayload.total);
        setUpcomingCheckIns(upcomingPayload.total);
      } catch {
        if (!ac.signal.aborted) {
          setBookingsError("Could not load dashboard activity.");
          setBookings([]);
          setBookingsTotal(0);
          setUpcomingCheckIns(0);
        }
      } finally {
        if (!ac.signal.aborted) {
          setBookingsLoading(false);
        }
      }
    };

    void loadBookings();

    return () => ac.abort();
  }, []);

  const totalActiveResources = resources.filter((r) => r.isActive).length;
  const estimatedRevenue = bookings.reduce(
    (total, booking) => total + booking.resource.basePrice,
    0,
  );

  const bookingTrend = useMemo(() => {
    const points = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      return {
        key: toLocalDateKey(date),
        label: date.toLocaleDateString(undefined, { weekday: "short" }),
        count: 0,
      };
    });

    const countByDay = new Map<string, number>();
    bookings.forEach((booking) => {
      const key = toLocalDateKey(new Date(booking.createdAt));
      countByDay.set(key, (countByDay.get(key) ?? 0) + 1);
    });

    points.forEach((point) => {
      point.count = countByDay.get(point.key) ?? 0;
    });

    const max = Math.max(...points.map((point) => point.count), 1);
    return {
      points,
      max,
    };
  }, [bookings]);

  return (
    <section className="mb-12 grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-black tracking-tight text-slate-900">
            Booking Trend (Last 7 Days)
          </h2>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Last 100 Bookings
          </p>
        </div>

        <div className="flex h-48 items-end gap-3">
          {bookingTrend.points.map((point) => (
            <div key={point.key} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-40 w-full items-end rounded-xl bg-slate-100 p-1">
                <div
                  className="w-full rounded-lg bg-linear-to-b from-blue-500 to-indigo-600 transition-all"
                  style={{
                    height: `${Math.max(
                      8,
                      Math.round((point.count / bookingTrend.max) * 100),
                    )}%`,
                  }}
                  title={`${point.label}: ${point.count} booking${point.count === 1 ? "" : "s"}`}
                />
              </div>
              <p className="text-xs font-bold text-slate-500">{point.label}</p>
            </div>
          ))}
        </div>

        {bookingsError ? (
          <p className="mt-4 text-sm font-semibold text-rose-600">{bookingsError}</p>
        ) : (
          <p className="mt-4 text-xs font-semibold text-slate-400">
            Graph is based on the latest 100 bookings.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-blue-600">
            <Activity className="h-5 w-5" />
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
              Active Resources
            </p>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            {loading ? "--" : totalActiveResources}
          </p>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-indigo-600">
            <TrendingUp className="h-5 w-5" />
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
              Total Bookings
            </p>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            {bookingsLoading ? "--" : bookingsTotal}
          </p>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-600">
            <Wallet className="h-5 w-5" />
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
              Est. Revenue (100)
            </p>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            {bookingsLoading ? "--" : formatMoney(estimatedRevenue)}
          </p>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3 text-orange-600">
            <CalendarRange className="h-5 w-5" />
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
              Upcoming 7 Days
            </p>
          </div>
          <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            {bookingsLoading ? "--" : upcomingCheckIns}
          </p>
        </article>
      </div>
    </section>
  );
}
