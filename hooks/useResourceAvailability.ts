"use client";

import { startTransition, useEffect, useState } from "react";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

export type AvailabilityState = "idle" | "checking" | "available" | "booked" | "hold" | "error";

const BATCH_DEBOUNCE_MS = 450;

type BatchReason = "AVAILABLE" | "INACTIVE" | "RULES" | "BOOKED" | "HELD";

function reasonToState(available: boolean, reason: BatchReason | undefined): AvailabilityState {
  if (available || reason === "AVAILABLE") {
    return "available";
  }
  if (reason === "HELD") {
    return "hold";
  }
  if (reason === "BOOKED") {
    return "booked";
  }
  if (reason === "INACTIVE" || reason === "RULES") {
    return "booked";
  }
  return "error";
}

export function useResourceAvailability(
  resources: ResourcePublicDto[],
  interval: { startAt: string; endAt: string } | null,
) {
  const [availabilityById, setAvailabilityById] = useState<Record<string, AvailabilityState>>({});
  const [holdExpiresAtById, setHoldExpiresAtById] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    if (!resources.length) {
      startTransition(() => {
        setAvailabilityById({});
        setHoldExpiresAtById({});
      });
      return;
    }

    if (!interval) {
      startTransition(() => {
        setAvailabilityById(Object.fromEntries(resources.map((r) => [r.id, "idle"] as const)));
        setHoldExpiresAtById({});
      });
      return;
    }

    startTransition(() => {
      setAvailabilityById(Object.fromEntries(resources.map((r) => [r.id, "checking"] as const)));
      setHoldExpiresAtById({});
    });

    const ac = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch("/api/availability/batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            signal: ac.signal,
            body: JSON.stringify({
              resourceIds: resources.map((r) => r.id),
              startAt: interval.startAt,
              endAt: interval.endAt,
            }),
          });

          const data = (await res.json()) as {
            ok?: boolean;
            results?: { resourceId: string; available: boolean; reason?: BatchReason; holdExpiresAt?: string }[];
          };

          if (ac.signal.aborted) {
            return;
          }

          if (!res.ok || data.ok === false || !Array.isArray(data.results)) {
            startTransition(() => {
              setAvailabilityById(Object.fromEntries(resources.map((r) => [r.id, "error"] as const)));
              setHoldExpiresAtById({});
            });
            return;
          }

          const rowById = new Map(data.results.map((row) => [row.resourceId, row]));
          const nextHold: Record<string, string | undefined> = {};
          const nextAvail: Record<string, AvailabilityState> = {};

          for (const r of resources) {
            const row = rowById.get(r.id);
            if (!row || typeof row.available !== "boolean") {
              nextAvail[r.id] = "error";
              continue;
            }
            nextAvail[r.id] = reasonToState(row.available, row.reason);
            if (row.reason === "HELD" && row.holdExpiresAt) {
              nextHold[r.id] = row.holdExpiresAt;
            }
          }

          startTransition(() => {
            setAvailabilityById(nextAvail);
            setHoldExpiresAtById(nextHold);
          });
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
          if (ac.signal.aborted) {
            return;
          }
          startTransition(() => {
            setAvailabilityById(Object.fromEntries(resources.map((r) => [r.id, "error"] as const)));
            setHoldExpiresAtById({});
          });
        }
      })();
    }, BATCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
  }, [resources, interval]);

  const checking = Object.values(availabilityById).some((s) => s === "checking");

  return { availabilityById, holdExpiresAtById, checking };
}
