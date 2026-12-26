import { describe, expect, it, vi } from "vitest";
import { IssApiError, fetchIssHistory, fetchIssPosition, normalizePosition, pastTimestamps } from "./issApi";
import { rawHistory, rawPosition } from "../test/fixtures";
import { jsonResponse } from "../test/mockFetch";

describe("normalizePosition", () => {
  it("normaliza a telemetria", () => {
    expect(normalizePosition(rawPosition())).toMatchObject({
      latitude: -23.5505,
      longitude: -46.6333,
      altitude: 419.0443,
      visibility: "daylight",
      solarLon: 268.55,
      timestamp: 1798308386,
    });
  });
  it("rejeita respostas inválidas", () => {
    expect(normalizePosition(null)).toBeNull();
    expect(normalizePosition({ latitude: "x" })).toBeNull();
  });
});

describe("fetchIssPosition", () => {
  it("consulta a ISS em quilômetros", async () => {
    const fn = vi.fn<(url: string) => Promise<Response>>(async () => jsonResponse(rawPosition()));
    vi.stubGlobal("fetch", fn);
    const p = await fetchIssPosition();
    expect(p.velocity).toBeCloseTo(27601.0763);
    expect(fn.mock.calls[0][0]).toBe("https://api.wheretheiss.at/v1/satellites/25544?units=kilometers");
  });
  it("lança erro para resposta inválida", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({})));
    await expect(fetchIssPosition()).rejects.toThrow("Resposta inválida");
  });
  it("trata HTTP 500 e 429", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({}, 500)));
    await expect(fetchIssPosition()).rejects.toThrow("HTTP 500");
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({}, 429)));
    await expect(fetchIssPosition()).rejects.toBeInstanceOf(IssApiError);
  });
  it("trata falha de rede", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    await expect(fetchIssPosition()).rejects.toThrow("Sem conexão");
  });
});

describe("fetchIssHistory", () => {
  it("divide em lotes de 10 timestamps e ordena", async () => {
    const fn = vi.fn<(url: string) => Promise<Response>>(async () => jsonResponse(rawHistory(3).reverse()));
    vi.stubGlobal("fetch", fn);
    const stamps = Array.from({ length: 18 }, (_, i) => 1000 + i);
    const history = await fetchIssHistory(stamps);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(history[0].timestamp).toBeLessThan(history[history.length - 1].timestamp);
  });
  it("não faz requisição sem timestamps", async () => {
    const fn = vi.fn();
    vi.stubGlobal("fetch", fn);
    expect(await fetchIssHistory([])).toEqual([]);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("pastTimestamps", () => {
  it("gera timestamps passados em passos regulares", () => {
    expect(pastTimestamps(10_000, 20, 5)).toEqual([10_000 - 1200, 10_000 - 900, 10_000 - 600, 10_000 - 300]);
  });
});
