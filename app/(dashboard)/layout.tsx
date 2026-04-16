"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Mountain,
  PartyPopper,
  Plus,
  Settings,
  Sparkles,
  TreePalm,
  Waves,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SIDE_NAV_ITEMS = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { name: "Rooms", icon: BedDouble, path: "/rooms" },
  { name: "Resort", icon: Mountain, path: "/resort" },
  { name: "Picnic", icon: TreePalm, path: "/picnic" },
  { name: "Party", icon: PartyPopper, path: "/party" },
  { name: "Bookings", icon: ClipboardList, path: "/bookings" },
  { name: "Manage", icon: Plus, path: "/manage" },
  { name: "Settings", icon: Settings, path: "/settings" },
] as const;

function getPageContext(pathname: string) {
  if (pathname === "/manage") {
    return {
      title: "Manage Content",
      subtitle:
        "Manage Rooms, Picnic Spots, and Party Venues in separate tabs from a single control center.",
    };
  }
  if (pathname === "/resort") {
    return {
      title: "Resort Venue Booking",
      subtitle:
        "Select a date and time slot (Day or Night) to check live availability and hold a resort venue.",
    };
  }
  if (pathname === "/rooms") {
    return {
      title: "Room Availability Board",
      subtitle:
        "Browse all rooms and dynamically track Available, Booked, or Hold after selecting your date range.",
    };
  }
  if (pathname === "/picnic") {
    return {
      title: "Outdoor Retreat Booking",
      subtitle:
        "Select a date and session window, then check live availability for each picnic spot.",
    };
  }
  if (pathname === "/party") {
    return {
      title: "Event Venue Booking",
      subtitle:
        "Find the perfect event space. Select dates and hours to check availability and hold a venue.",
    };
  }
  if (pathname === "/settings") {
    return {
      title: "Settings & Resource Operations",
      subtitle:
        "Control catalog visibility, image assets, and operational resource details with the protected admin workflow.",
    };
  }
  if (pathname === "/bookings") {
    return {
      title: "Booking History",
      subtitle:
        "Search and review all confirmed bookings across rooms, venues, and outdoor retreats.",
    };
  }
  return {
    title: "Resource Planning",
    subtitle:
      "Plan bookings, compare both shifts, and keep the resort inventory aligned with live operational data.",
  };
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isNonBookingPage =
    pathname === "/settings" || pathname === "/manage" || pathname === "/bookings";

  const onNewReservation = useCallback(() => {
    if (isNonBookingPage) {
      window.location.assign("/dashboard#availability");
      return;
    }
    if (pathname === "/resort") {
      document
        .getElementById("resources")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    document
      .getElementById("availability")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [isNonBookingPage, pathname]);

  const pageContext = getPageContext(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-700">
      {mobileNavOpen ? (
        <div
          className="fixed inset-0 z-70 bg-slate-900/30 backdrop-blur-md lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      {/* Top Nav */}
      <nav className="fixed top-0 z-50 flex h-20 w-full items-center justify-between border-b border-white/40 bg-white/70 px-6 backdrop-blur-xl md:px-12">
        <div className="flex items-center gap-4 md:gap-10">
          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 lg:hidden"
            aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>

          <Link href="/dashboard" className="group flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-tr from-blue-600 to-indigo-500 text-white shadow-lg transition-transform group-hover:rotate-6">
              <Waves className="h-6 w-6" />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-800">
              Indigo Horizon
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onNewReservation}
            className="group hidden items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white transition-all hover:bg-blue-600 hover:shadow-xl hover:shadow-blue-200 active:scale-95 md:flex"
          >
            <Sparkles className="h-4 w-4" />
            New Reservation
          </button>
        </div>
      </nav>

      <div className="flex min-h-0 flex-1 pt-20">
        {/* Mobile Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-20 left-0 z-80 flex w-[min(20rem,85vw)] flex-col border-r border-slate-200/60 bg-white/95 p-6 shadow-2xl backdrop-blur-xl transition-transform lg:hidden",
            mobileNavOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="mb-6 flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
              Navigation
            </p>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="space-y-2">
            {SIDE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.path ||
                (item.path === "/dashboard" && pathname === "/");
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  onClick={() => setMobileNavOpen(false)}
                  className={cn(
                    "flex items-center gap-4 rounded-2xl px-5 py-4 text-sm font-bold transition-all",
                    isActive
                      ? "bg-white text-blue-600 shadow-md ring-1 ring-slate-100"
                      : "text-slate-500 hover:bg-white hover:text-slate-900",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      isActive ? "text-blue-600" : "text-slate-400",
                    )}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Desktop Sidebar */}
        <aside className="hidden w-80 shrink-0 flex-col border-r border-slate-200/60 bg-white/50 p-8 backdrop-blur-sm lg:flex">
          <div className="mb-10">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
              Navigation
            </p>
          </div>
          <nav className="space-y-2">
            {SIDE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.path ||
                (item.path === "/dashboard" && pathname === "/");
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={cn(
                    "flex items-center gap-4 rounded-2xl px-5 py-4 text-sm font-bold transition-all",
                    isActive
                      ? "bg-white text-blue-600 shadow-md ring-1 ring-slate-100"
                      : "text-slate-500 hover:bg-white hover:text-slate-900",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      isActive ? "text-blue-600" : "text-slate-400",
                    )}
                  />
                  {item.name}
                  {isActive ? (
                    <ChevronRight className="ml-auto h-4 w-4" />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-3xl bg-linear-to-br from-blue-600 to-indigo-700 p-6 text-white shadow-xl shadow-blue-200">
            <p className="text-xs font-bold opacity-80">Need assistance?</p>
            <h4 className="mt-1 font-bold">Concierge is Online</h4>
            <button className="mt-4 w-full rounded-xl bg-white/20 py-2 text-xs font-black uppercase tracking-widest backdrop-blur-md transition hover:bg-white/30">
              Chat Now
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="h-[calc(100vh-5rem)] flex-1 overflow-y-auto px-6 md:px-12">
          <div className="mx-auto sm:max-w-7xl lg:max-w-360">
            <header className="mb-12">
              <h1 className="text-4xl font-black tracking-tight text-slate-900 md:text-5xl">
                {pageContext.title}
              </h1>
              <p className="mt-4 max-w-3xl text-lg font-medium text-slate-500">
                {pageContext.subtitle}
              </p>
            </header>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
