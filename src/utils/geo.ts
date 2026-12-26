import type { GeoPoint, IssPosition } from "../types/iss";

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 500;
export const EARTH_RADIUS_KM = 6371;
export const ORBITAL_PERIOD_MIN = 92.68;

/** Converte longitude/latitude para coordenadas do mapa equirretangular (1000x500). */
export function project(lon: number, lat: number): { x: number; y: number } {
  const clampedLat = Math.max(-90, Math.min(90, lat));
  const normLon = ((((lon + 180) % 360) + 360) % 360) - 180;
  return {
    x: ((normLon + 180) / 360) * MAP_WIDTH,
    y: ((90 - clampedLat) / 180) * MAP_HEIGHT,
  };
}

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Distância em km entre dois pontos pela fórmula de haversine. */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Ponto subsolar aproximado (onde o Sol está a pino) para um instante. */
export function subsolarPoint(date: Date): GeoPoint {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start) / 86_400_000);
  const decl = -23.44 * Math.cos(toRad((360 / 365) * (dayOfYear + 10)));
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  let lon = (12 - utcHours) * 15;
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;
  return { lat: decl, lon };
}

/** Elevação do Sol (graus) em um ponto da Terra. */
export function solarElevation(point: GeoPoint, sun: GeoPoint): number {
  const cosZenith =
    Math.sin(toRad(point.lat)) * Math.sin(toRad(sun.lat)) +
    Math.cos(toRad(point.lat)) * Math.cos(toRad(sun.lat)) * Math.cos(toRad(point.lon - sun.lon));
  return 90 - toDeg(Math.acos(Math.max(-1, Math.min(1, cosZenith))));
}

export function formatCoordinate(value: number, positive: string, negative: string, digits = 2): string {
  const dir = value >= 0 ? positive : negative;
  return `${Math.abs(value).toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}° ${dir}`;
}

export function formatLat(lat: number): string {
  return formatCoordinate(lat, "N", "S");
}

export function formatLon(lon: number): string {
  return formatCoordinate(lon, "L", "O");
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function visibilityLabel(visibility: string): string {
  if (visibility === "daylight") return "À luz do dia";
  if (visibility === "eclipsed") return "Na sombra da Terra";
  return visibility || "Desconhecida";
}

export function hemisphere(lat: number, lon: number): string {
  const ns = lat >= 0 ? "Norte" : "Sul";
  const lo = lon >= 0 ? "Leste" : "Oeste";
  return `Hemisfério ${ns}, ${lo}`;
}

/** Divide a trilha em segmentos, quebrando quando cruza o antimeridiano. */
export function splitTrack(points: Pick<IssPosition, "latitude" | "longitude">[]): { x: number; y: number }[][] {
  const segments: { x: number; y: number }[][] = [];
  let current: { x: number; y: number }[] = [];
  let prevLon: number | null = null;
  for (const p of points) {
    if (prevLon !== null && Math.abs(p.longitude - prevLon) > 180) {
      if (current.length > 0) segments.push(current);
      current = [];
    }
    current.push(project(p.longitude, p.latitude));
    prevLon = p.longitude;
  }
  if (current.length > 0) segments.push(current);
  return segments;
}

export function segmentToPath(segment: { x: number; y: number }[]): string {
  return segment.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
}

/** Raio aproximado, em graus, da área de visibilidade (footprint) da ISS. */
export function footprintRadiusDeg(footprintKm: number): number {
  return (footprintKm / 2 / EARTH_RADIUS_KM) * (180 / Math.PI);
}

/** Número aproximado de voltas por dia. */
export function orbitsPerDay(): number {
  return 1440 / ORBITAL_PERIOD_MIN;
}

/** Estatísticas do histórico de telemetria. */
export function telemetryStats(history: IssPosition[]) {
  if (history.length === 0) {
    return { avgAltitude: null, minAltitude: null, maxAltitude: null, avgVelocity: null, distanceKm: 0 };
  }
  const altitudes = history.map((h) => h.altitude);
  const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
  let distanceKm = 0;
  for (let i = 1; i < history.length; i++) {
    distanceKm += haversineKm(
      { lat: history[i - 1].latitude, lon: history[i - 1].longitude },
      { lat: history[i].latitude, lon: history[i].longitude },
    );
  }
  return {
    avgAltitude: avg(altitudes),
    minAltitude: Math.min(...altitudes),
    maxAltitude: Math.max(...altitudes),
    avgVelocity: avg(history.map((h) => h.velocity)),
    distanceKm,
  };
}

export function formatTime(timestampSec: number): string {
  return new Date(timestampSec * 1000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
