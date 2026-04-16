/**
 * Canonical Tailwind classes for availability-related UI.
 * Reuse across BookingPanel, DashboardShell, and future slot/calendar views so the palette stays consistent.
 */
export const availabilityTextAvailable = "text-emerald-700";
export const availabilityTextUnavailable = "text-red-700";
/** Stronger positive tone for confirmed success copy in the booking panel. */
export const availabilitySuccessText = "text-emerald-800";
/** Empty-catalog notices; reserved for tri-state “partial” slot indicators later. */
export const availabilityTextPartial = "text-amber-800";

export const availabilityErrorBanner =
  "rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200/60";

export const holdPanelSectionClassName =
  "rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm";
export const holdPanelLabelClassName =
  "text-[11px] font-black uppercase tracking-widest text-amber-900/80";
export const holdPanelTimerClassName = "text-amber-950";
export const holdPanelTrackClassName =
  "mt-3 h-1.5 w-full overflow-hidden rounded-full bg-amber-200";
export const holdPanelProgressClassName =
  "h-full bg-amber-500 transition-[width] duration-1000 ease-linear";
