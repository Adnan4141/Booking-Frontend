"use client";

import { useCallback, useEffect, useState } from "react";
import type { ResourcePublicDto } from "@/lib/catalog/dto";

type ResourceKind = "ROOM" | "PICNIC_SPOT" | "PARTY_VENUE" | "RESORT_VENUE";

export function useCatalog(kinds: ResourceKind[]) {
  const [resources, setResources] = useState<ResourcePublicDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stable key so the effect re-runs only when the kinds list actually changes
  const kindsKey = kinds.slice().sort().join(",");

  const fetchCatalog = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const urls = kinds.map((k) => `/api/resources?kind=${k}`);
      const responses = await Promise.all(
        urls.map((url) => fetch(url, { cache: "no-store", signal })),
      );
      const bodies = await Promise.all(
        responses.map((r) => r.json() as Promise<{ ok?: boolean; resources?: ResourcePublicDto[] }>),
      );

      if (signal.aborted) return;

      if (responses.some((r) => !r.ok) || bodies.some((b) => !b.ok)) {
        setError("Could not load catalog.");
        setResources([]);
        return;
      }

      const allResources = bodies.flatMap((b) => b.resources ?? []);
      setResources(allResources);
    } catch {
      if (!signal.aborted) {
        setError("Could not load catalog.");
        setResources([]);
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kindsKey]);

  useEffect(() => {
    const ac = new AbortController();
    void fetchCatalog(ac.signal);
    return () => ac.abort();
  }, [fetchCatalog]);

  const refetch = useCallback(() => {
    const ac = new AbortController();
    void fetchCatalog(ac.signal);
    // No cleanup — intentional fire-and-forget for manual refetch
  }, [fetchCatalog]);

  return { resources, loading, error, refetch };
}
