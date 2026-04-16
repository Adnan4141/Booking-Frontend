"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

export type ActiveHold = {
  id: string;
  resourceId: string;
  resourceName: string;
  startAt: string;
  endAt: string;
  expiresAt: string;
};

export function useHolds(enabled: boolean) {
  const [activeHolds, setActiveHolds] = useState<ActiveHold[]>([]);
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [holdBusyByResourceId, setHoldBusyByResourceId] = useState<Record<string, boolean>>({});
  const [holdActionBusy, setHoldActionBusy] = useState(false);
  const [holdModalError, setHoldModalError] = useState<string | null>(null);
  const [holdModalSuccess, setHoldModalSuccess] = useState<string | null>(null);
  const [holdEmail, setHoldEmail] = useState("");
  const [selectedHoldId, setSelectedHoldId] = useState<string | null>(null);
  const [clockNowMs, setClockNowMs] = useState(() => Date.now());

  const activeHoldByResourceId = useMemo(
    () =>
      Object.fromEntries(
        activeHolds.map((hold) => [hold.resourceId, hold] as const),
      ) as Record<string, ActiveHold>,
    [activeHolds],
  );

  const selectedHold = useMemo(
    () => activeHolds.find((hold) => hold.id === selectedHoldId) ?? null,
    [activeHolds, selectedHoldId],
  );

  const syncHolds = useCallback(async () => {
    try {
      const res = await fetch("/api/holds", { method: "GET", cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; holds?: ActiveHold[] };
      if (!data.ok || !Array.isArray(data.holds)) return;
      setActiveHolds(data.holds);
      setSelectedHoldId((prev) => {
        if (prev && data.holds?.some((hold) => hold.id === prev)) return prev;
        return data.holds?.[0]?.id ?? null;
      });
    } catch {
      // Ignore transient sync errors; action handlers report explicit failures.
    }
  }, []);

  // Sync holds from server every 15 seconds
  useEffect(() => {
    if (!enabled) {
      setActiveHolds([]);
      setSelectedHoldId(null);
      setHoldModalOpen(false);
      return;
    }
    void syncHolds();
    const id = window.setInterval(() => {
      void syncHolds();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [enabled, syncHolds]);

  // Clock tick for countdown display
  useEffect(() => {
    if (!enabled || activeHolds.length === 0) return;
    const id = window.setInterval(() => setClockNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeHolds.length, enabled]);

  // Auto-sync when a hold expires
  useEffect(() => {
    if (!activeHolds.length) {
      if (!holdActionBusy) {
        setHoldModalOpen(false);
      }
      return;
    }
    const hasExpired = activeHolds.some(
      (hold) => new Date(hold.expiresAt).getTime() <= clockNowMs,
    );
    if (!hasExpired) return;
    void syncHolds();
  }, [activeHolds, clockNowMs, holdActionBusy, syncHolds]);

  const placeHold = useCallback(
    async (resourceId: string, startAt: string, endAt: string) => {
      setHoldModalError(null);
      setHoldModalSuccess(null);
      setHoldBusyByResourceId((prev) => ({ ...prev, [resourceId]: true }));
      try {
        const res = await fetch("/api/holds", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId, startAt, endAt }),
        });

        const data = (await res.json()) as {
          ok?: boolean;
          hold?: ActiveHold;
          error?: { message?: string };
        };
        if (!res.ok || !data.ok || !data.hold) {
          setHoldModalError(data.error?.message ?? "Could not place hold.");
          return;
        }

        await syncHolds();
        setSelectedHoldId(data.hold.id);
        setHoldModalOpen(true);
        setHoldModalSuccess("Hold placed. You now have 10 minutes to confirm booking.");
      } catch {
        setHoldModalError("Could not place hold.");
      } finally {
        setHoldBusyByResourceId((prev) => ({ ...prev, [resourceId]: false }));
      }
    },
    [syncHolds],
  );

  const releaseHold = useCallback(
    async (holdId: string) => {
      setHoldActionBusy(true);
      setHoldModalError(null);
      setHoldModalSuccess(null);
      try {
        const res = await fetch(`/api/holds?id=${encodeURIComponent(holdId)}`, {
          method: "DELETE",
        });
        const data = (await res.json()) as { ok?: boolean; error?: { message?: string } };
        if (!res.ok || !data.ok) {
          setHoldModalError(data.error?.message ?? "Could not release hold.");
          return;
        }
        await syncHolds();
        setHoldModalSuccess("Hold released.");
      } catch {
        setHoldModalError("Could not release hold.");
      } finally {
        setHoldActionBusy(false);
      }
    },
    [syncHolds],
  );

  const confirmBooking = useCallback(async () => {
    if (!selectedHold) {
      setHoldModalError("Select a hold to confirm.");
      return;
    }

    setHoldActionBusy(true);
    setHoldModalError(null);
    setHoldModalSuccess(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ holdId: selectedHold.id, guestEmail: holdEmail.trim() }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !data.ok) {
        setHoldModalError(data.error?.message ?? "Could not confirm booking.");
        return;
      }

      setHoldEmail("");
      await syncHolds();
      setHoldModalSuccess("Booking confirmed. A confirmation email will be sent shortly.");
    } catch {
      setHoldModalError("Could not confirm booking.");
    } finally {
      setHoldActionBusy(false);
    }
  }, [holdEmail, selectedHold, syncHolds]);

  return {
    activeHolds,
    activeHoldByResourceId,
    selectedHold,
    selectedHoldId,
    setSelectedHoldId,
    holdModalOpen,
    setHoldModalOpen,
    holdBusyByResourceId,
    holdActionBusy,
    holdModalError,
    setHoldModalError,
    holdModalSuccess,
    holdEmail,
    setHoldEmail,
    clockNowMs,
    placeHold,
    releaseHold,
    confirmBooking,
    syncHolds,
  };
}
