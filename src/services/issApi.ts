import type { IssPosition } from "../types/iss";

export const ISS_API_BASE = "https://api.wheretheiss.at/v1";
export const ISS_ID = 25544;

export class IssApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "IssApiError";
    this.status = status;
  }
}

interface RawPosition {
  latitude?: unknown;
  longitude?: unknown;
  altitude?: unknown;
  velocity?: unknown;
  visibility?: unknown;
  footprint?: unknown;
  solar_lat?: unknown;
  solar_lon?: unknown;
  timestamp?: unknown;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function normalizePosition(raw: unknown): IssPosition | null {
  const r = raw as RawPosition | null;
  if (!r || typeof r !== "object") return null;
  const latitude = num(r.latitude);
  const longitude = num(r.longitude);
  const timestamp = num(r.timestamp);
  if (latitude === null || longitude === null || timestamp === null) return null;
  return {
    latitude,
    longitude,
    altitude: num(r.altitude) ?? 0,
    velocity: num(r.velocity) ?? 0,
    visibility: typeof r.visibility === "string" ? r.visibility : "",
    footprint: num(r.footprint) ?? 0,
    solarLat: num(r.solar_lat) ?? 0,
    solarLon: num(r.solar_lon) ?? 0,
    timestamp,
  };
}

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new IssApiError("Sem conexão com a API Where The ISS At. Verifique sua internet.", 0);
  }
  if (response.status === 429) throw new IssApiError("Limite de requisições atingido. A próxima atualização tentará novamente.", 429);
  if (!response.ok) throw new IssApiError(`A API respondeu com erro (HTTP ${response.status}).`, response.status);
  return response.json();
}

export async function fetchIssPosition(signal?: AbortSignal): Promise<IssPosition> {
  const json = await getJson(`${ISS_API_BASE}/satellites/${ISS_ID}?units=kilometers`, signal);
  const position = normalizePosition(json);
  if (!position) throw new IssApiError("Resposta inválida da API de telemetria.", 200);
  return position;
}

/** Busca posições passadas (até 10 timestamps por requisição). */
export async function fetchIssHistory(timestamps: number[], signal?: AbortSignal): Promise<IssPosition[]> {
  if (timestamps.length === 0) return [];
  const chunks: number[][] = [];
  for (let i = 0; i < timestamps.length; i += 10) chunks.push(timestamps.slice(i, i + 10));
  const results = await Promise.all(
    chunks.map((chunk) =>
      getJson(`${ISS_API_BASE}/satellites/${ISS_ID}/positions?timestamps=${chunk.join(",")}&units=kilometers`, signal),
    ),
  );
  return results
    .flatMap((r) => (Array.isArray(r) ? r : []))
    .map(normalizePosition)
    .filter((p): p is IssPosition => p !== null)
    .sort((a, b) => a.timestamp - b.timestamp);
}

/** Timestamps (segundos) dos últimos `minutes` minutos, em passos de `step` minutos. */
export function pastTimestamps(nowSec: number, minutes = 90, step = 5): number[] {
  const out: number[] = [];
  for (let m = minutes; m >= step; m -= step) out.push(nowSec - m * 60);
  return out;
}
