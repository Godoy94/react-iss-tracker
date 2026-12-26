import { describe, expect, it } from "vitest";
import {
  footprintRadiusDeg,
  formatLat,
  formatLon,
  formatNumber,
  haversineKm,
  hemisphere,
  orbitsPerDay,
  project,
  segmentToPath,
  solarElevation,
  splitTrack,
  subsolarPoint,
  telemetryStats,
  visibilityLabel,
} from "./geo";
import type { IssPosition } from "../types/iss";

const pos = (o: Partial<IssPosition>): IssPosition => ({
  latitude: 0,
  longitude: 0,
  altitude: 420,
  velocity: 27600,
  visibility: "daylight",
  footprint: 4500,
  solarLat: 0,
  solarLon: 0,
  timestamp: 0,
  ...o,
});

describe("project", () => {
  it("projeta o centro do mapa em (0,0)", () => {
    expect(project(0, 0)).toEqual({ x: 500, y: 250 });
  });
  it("projeta os cantos", () => {
    expect(project(-180, 90)).toEqual({ x: 0, y: 0 });
    expect(project(180, -90)).toEqual({ x: 0, y: 500 });
    expect(project(179.999, -90).x).toBeCloseTo(1000, 1);
  });
  it("normaliza longitudes fora do intervalo", () => {
    expect(project(190, 0).x).toBeCloseTo(project(-170, 0).x);
  });
});

describe("haversineKm", () => {
  it("calcula distância conhecida entre São Paulo e Rio", () => {
    const d = haversineKm({ lat: -23.55, lon: -46.63 }, { lat: -22.91, lon: -43.17 });
    expect(d).toBeGreaterThan(350);
    expect(d).toBeLessThan(370);
  });
  it("retorna zero para o mesmo ponto", () => {
    expect(haversineKm({ lat: 10, lon: 10 }, { lat: 10, lon: 10 })).toBe(0);
  });
});

describe("Sol", () => {
  it("estima ponto subsolar no equinócio de março perto do meio-dia UTC em Greenwich", () => {
    const sun = subsolarPoint(new Date(Date.UTC(2026, 2, 20, 12, 0, 0)));
    expect(Math.abs(sun.lat)).toBeLessThan(2);
    expect(Math.abs(sun.lon)).toBeLessThan(1);
  });
  it("calcula elevação solar alta sob o ponto subsolar e negativa no antípoda", () => {
    const sun = { lat: 0, lon: 0 };
    expect(solarElevation({ lat: 0, lon: 0 }, sun)).toBeCloseTo(90);
    expect(solarElevation({ lat: 0, lon: 180 }, sun)).toBeCloseTo(-90);
  });
});

describe("formatação", () => {
  it("formata coordenadas com hemisfério em pt-BR", () => {
    expect(formatLat(-23.5505)).toBe("23,55° S");
    expect(formatLat(10)).toBe("10,00° N");
    expect(formatLon(-46.6333)).toBe("46,63° O");
    expect(formatLon(46.6333)).toBe("46,63° L");
  });
  it("formata números", () => {
    expect(formatNumber(27601.076, 1)).toBe("27.601,1");
  });
  it("traduz visibilidade", () => {
    expect(visibilityLabel("daylight")).toBe("À luz do dia");
    expect(visibilityLabel("eclipsed")).toBe("Na sombra da Terra");
    expect(visibilityLabel("")).toBe("Desconhecida");
  });
  it("descreve hemisférios", () => {
    expect(hemisphere(-1, 1)).toBe("Hemisfério Sul, Leste");
    expect(hemisphere(1, -1)).toBe("Hemisfério Norte, Oeste");
  });
});

describe("trilha", () => {
  it("quebra a trilha ao cruzar o antimeridiano", () => {
    const segments = splitTrack([
      { latitude: 10, longitude: 170 },
      { latitude: 11, longitude: 178 },
      { latitude: 12, longitude: -175 },
      { latitude: 13, longitude: -170 },
    ]);
    expect(segments).toHaveLength(2);
    expect(segments[0]).toHaveLength(2);
    expect(segmentToPath(segments[1])).toMatch(/^M/);
  });
  it("calcula raio da pegada em graus", () => {
    expect(footprintRadiusDeg(4500)).toBeGreaterThan(19);
    expect(footprintRadiusDeg(4500)).toBeLessThan(21);
  });
  it("estima voltas por dia", () => {
    expect(orbitsPerDay()).toBeGreaterThan(15);
    expect(orbitsPerDay()).toBeLessThan(16);
  });
});

describe("telemetryStats", () => {
  it("retorna nulos para histórico vazio", () => {
    expect(telemetryStats([])).toEqual({ avgAltitude: null, minAltitude: null, maxAltitude: null, avgVelocity: null, distanceKm: 0 });
  });
  it("calcula médias, extremos e distância percorrida", () => {
    const s = telemetryStats([
      pos({ latitude: 0, longitude: 0, altitude: 410, velocity: 27000 }),
      pos({ latitude: 0, longitude: 1, altitude: 420, velocity: 28000 }),
      pos({ latitude: 0, longitude: 2, altitude: 430, velocity: 27600 }),
    ]);
    expect(s.avgAltitude).toBeCloseTo(420);
    expect(s.minAltitude).toBe(410);
    expect(s.maxAltitude).toBe(430);
    expect(s.avgVelocity).toBeCloseTo(27533.33, 1);
    expect(s.distanceKm).toBeGreaterThan(220);
    expect(s.distanceKm).toBeLessThan(224);
  });
});
