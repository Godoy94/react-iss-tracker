import { useCallback, useEffect, useRef, useState } from "react";
import { fetchIssHistory, fetchIssPosition, pastTimestamps } from "../services/issApi";
import type { IssPosition } from "../types/iss";

export const MAX_HISTORY = 240;
export type TrackerStatus = "loading" | "success" | "error";

export function mergeHistory(history: IssPosition[], incoming: IssPosition[]): IssPosition[] {
  const map = new Map<number, IssPosition>();
  for (const p of [...history, ...incoming]) map.set(p.timestamp, p);
  return [...map.values()].sort((a, b) => a.timestamp - b.timestamp).slice(-MAX_HISTORY);
}

export function useIssTracker(intervalMs: number, paused: boolean) {
  const [current, setCurrent] = useState<IssPosition | null>(null);
  const [history, setHistory] = useState<IssPosition[]>([]);
  const [status, setStatus] = useState<TrackerStatus>("loading");
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const historyLoaded = useRef(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      const position = await fetchIssPosition(signal);
      if (signal?.aborted) return;
      setCurrent(position);
      setHistory((h) => mergeHistory(h, [position]));
      setStatus("success");
      setError("");
      setLastUpdated(Date.now());
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : "Erro inesperado ao consultar a telemetria.");
      setStatus((s) => (s === "success" ? "success" : "error"));
    }
  }, []);

  // trilha orbital da última órbita (~90 min)
  useEffect(() => {
    if (historyLoaded.current) return;
    historyLoaded.current = true;
    const controller = new AbortController();
    const now = Math.floor(Date.now() / 1000);
    fetchIssHistory(pastTimestamps(now, 90, 5), controller.signal)
      .then((past) => {
        if (!controller.signal.aborted && past.length > 0) setHistory((h) => mergeHistory(h, past));
      })
      .catch(() => {
        // a trilha histórica é complementar; falhas não bloqueiam o rastreamento ao vivo
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const initial = setTimeout(() => void refresh(controller.signal), 0);
    if (paused)
      return () => {
        clearTimeout(initial);
        controller.abort();
      };
    const id = setInterval(() => void refresh(controller.signal), intervalMs);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
      controller.abort();
    };
  }, [refresh, intervalMs, paused, attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setError("");
    setAttempt((a) => a + 1);
  }, []);

  const refreshNow = useCallback(() => refresh(), [refresh]);

  const clearHistory = useCallback(() => setHistory((h) => (current ? [current] : h.slice(-1))), [current]);

  return { current, history, status, error, lastUpdated, retry, refreshNow, clearHistory };
}
