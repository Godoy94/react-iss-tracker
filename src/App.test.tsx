import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";
import { PREFS_STORAGE_KEY } from "./utils/preferences";
import { mergeHistory } from "./hooks/useIssTracker";
import { jsonResponse, mockIssFetch } from "./test/mockFetch";
import { rawPosition } from "./test/fixtures";
import type { IssPosition } from "./types/iss";

beforeEach(() => {
  mockIssFetch();
});

async function renderLoaded() {
  render(<App />);
  await screen.findAllByTestId("telemetry-card");
}

describe("App — telemetria", () => {
  it("mostra carregamento inicial", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<App />);
    expect(screen.getByRole("status", { name: "Carregando telemetria da ISS" })).toBeInTheDocument();
  });

  it("exibe a telemetria atual em pt-BR", async () => {
    await renderLoaded();
    expect(screen.getByRole("heading", { level: 1, name: "ISS Tracker" })).toBeInTheDocument();
    const cards = screen.getAllByTestId("telemetry-card");
    expect(cards).toHaveLength(6);
    expect(screen.getAllByText("23,55° S").length).toBeGreaterThan(0);
    expect(screen.getAllByText("46,63° O").length).toBeGreaterThan(0);
    expect(screen.getAllByText("419,0 km").length).toBeGreaterThan(0);
    expect(screen.getAllByText("27.601 km/h").length).toBeGreaterThan(0);
    expect(screen.getAllByText("À luz do dia").length).toBeGreaterThan(0);
  });

  it("desenha o mapa com a ISS e a trilha", async () => {
    await renderLoaded();
    expect(screen.getByRole("img", { name: /Mapa-múndi com a posição atual da ISS/ })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelectorAll(".track path").length).toBeGreaterThan(0));
  });

  it("carrega o histórico da última órbita", async () => {
    await renderLoaded();
    await waitFor(() => expect(screen.getAllByTestId("history-row").length).toBeGreaterThanOrEqual(6));
  });

  it("mostra erro e tenta novamente", async () => {
    const user = userEvent.setup();
    let fail = true;
    mockIssFetch(() => (fail ? jsonResponse({}, 503) : jsonResponse(rawPosition())));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 503");
    fail = false;
    await user.click(screen.getByRole("button", { name: /Tentar novamente/ }));
    expect(await screen.findAllByTestId("telemetry-card")).toHaveLength(6);
  });

  it("mostra estado vazio do histórico quando não há registros", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes("/positions") ? jsonResponse([]) : jsonResponse(rawPosition()),
      ),
    );
    await renderLoaded();
    expect(screen.getAllByTestId("history-row")).toHaveLength(1);
  });
});

describe("App — controles", () => {
  it("pausa e retoma o rastreamento", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    await user.click(screen.getByRole("button", { name: /Pausar/ }));
    expect(screen.getByText("Pausado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Retomar/ }));
    expect(screen.getByText("Ao vivo")).toBeInTheDocument();
  });

  it("atualiza manualmente", async () => {
    const user = userEvent.setup();
    const fn = mockIssFetch();
    await renderLoaded();
    const before = fn.mock.calls.filter((c) => !String(c[0]).includes("/positions")).length;
    await user.click(screen.getByRole("button", { name: /Atualizar agora/ }));
    await waitFor(() =>
      expect(fn.mock.calls.filter((c) => !String(c[0]).includes("/positions")).length).toBeGreaterThan(before),
    );
  });

  it("salva preferências no localStorage", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    await user.selectOptions(screen.getByLabelText("Intervalo"), "30");
    await user.click(screen.getByLabelText("Lado noturno"));
    await waitFor(() => {
      const prefs = JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY) ?? "{}");
      expect(prefs.intervalSec).toBe(30);
      expect(prefs.showNight).toBe(false);
    });
  });

  it("restaura preferências salvas e ignora valores inválidos", async () => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ intervalSec: 60, showNight: false, showFootprint: false }));
    await renderLoaded();
    expect(screen.getByLabelText("Intervalo")).toHaveValue("60");
    expect(screen.getByLabelText("Área de visibilidade")).not.toBeChecked();
  });

  it("usa padrão quando preferências são inválidas", async () => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ intervalSec: 7 }));
    await renderLoaded();
    expect(screen.getByLabelText("Intervalo")).toHaveValue("5");
  });

  it("alterna a área de visibilidade no mapa", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    expect(document.querySelector(".footprint")).not.toBeNull();
    await user.click(screen.getByLabelText("Área de visibilidade"));
    expect(document.querySelector(".footprint")).toBeNull();
  });

  it("limpa o histórico mantendo a leitura atual", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    await waitFor(() => expect(screen.getAllByTestId("history-row").length).toBeGreaterThan(1));
    await user.click(screen.getByRole("button", { name: "Limpar histórico" }));
    expect(screen.getAllByTestId("history-row")).toHaveLength(1);
  });

  it("mantém a última telemetria quando uma atualização falha", async () => {
    const user = userEvent.setup();
    let fail = false;
    mockIssFetch(() => (fail ? jsonResponse({}, 500) : jsonResponse(rawPosition())));
    await renderLoaded();
    fail = true;
    await user.click(screen.getByRole("button", { name: /Atualizar agora/ }));
    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("Mantendo a última telemetria");
    expect(screen.getAllByTestId("telemetry-card")).toHaveLength(6);
  });

  it("faz polling automático no intervalo configurado", async () => {
    vi.useFakeTimers();
    try {
      const fn = mockIssFetch();
      render(<App />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      const count = () => fn.mock.calls.filter((c) => !String(c[0]).includes("/positions")).length;
      const before = count();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_500);
      });
      expect(count()).toBeGreaterThan(before);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("mergeHistory", () => {
  const p = (timestamp: number): IssPosition => ({
    latitude: 0,
    longitude: 0,
    altitude: 400,
    velocity: 27000,
    visibility: "daylight",
    footprint: 4500,
    solarLat: 0,
    solarLon: 0,
    timestamp,
  });
  it("remove duplicados por timestamp e ordena", () => {
    const merged = mergeHistory([p(3), p(1)], [p(2), p(3)]);
    expect(merged.map((x) => x.timestamp)).toEqual([1, 2, 3]);
  });
  it("limita o tamanho do histórico", () => {
    const many = Array.from({ length: 300 }, (_, i) => p(i));
    expect(mergeHistory([], many)).toHaveLength(240);
  });
});

describe("tabela", () => {
  it("mostra estatísticas do histórico", async () => {
    await renderLoaded();
    const history = screen.getByRole("region", { name: "Histórico de telemetria" });
    await waitFor(() => expect(within(history).getByText("Altitude média")).toBeInTheDocument());
  });
});
