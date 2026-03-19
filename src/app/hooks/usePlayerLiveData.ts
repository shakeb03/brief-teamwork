"use client";

import { useEffect, useRef, useState } from "react";
import type { AthleteSnapshot } from "@/app/alerting/types";

export function usePlayerLiveData({
  intervalMs = 4000,
  enabled = true,
}: {
  intervalMs?: number;
  enabled?: boolean;
} = {}) {
  const [athletes, setAthletes] = useState<AthleteSnapshot[]>([]);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [isPolling, setIsPolling] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!enabled) {
      setIsPolling(false);
      abortRef.current?.abort();
      return;
    }

    let mounted = true;

    const fetchOnce = async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        setError(null);
        setIsPolling(true);

        const res = await fetch("/api/player/live", { signal: ctrl.signal });
        const data = (await res.json()) as { athletes?: AthleteSnapshot[]; updatedAt?: number; error?: string };

        if (!mounted) return;
        if (!res.ok || !data.athletes) {
          setError(data.error || "Failed to load live athlete data.");
          return;
        }

        setAthletes(data.athletes);
        setUpdatedAt(data.updatedAt ?? Date.now());
      } catch (e) {
        if (!mounted) return;
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!mounted) return;
        setIsPolling(false);
      }
    };

    fetchOnce();
    const t = window.setInterval(fetchOnce, intervalMs);

    return () => {
      mounted = false;
      window.clearInterval(t);
      abortRef.current?.abort();
    };
  }, [intervalMs, enabled]);

  return { athletes, updatedAt, isPolling, error };
}

