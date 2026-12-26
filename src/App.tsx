import { useState } from "react";
import { HistoryTable } from "./components/HistoryTable";
import { ErrorState, LoadingPanel } from "./components/StatusViews";
import { TelemetryCards } from "./components/TelemetryCards";
import { WorldMap } from "./components/WorldMap";
import { useIssTracker } from "./hooks/useIssTracker";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { DEFAULT_PREFS, INTERVAL_OPTIONS, PREFS_STORAGE_KEY, isPreferences, type Preferences } from "./utils/preferences";
import { ORBITAL_PERIOD_MIN, formatNumber, formatTime, orbitsPerDay } from "./utils/geo";

export function App() {
  const [prefs, setPrefs] = useLocalStorage<Preferences>(PREFS_STORAGE_KEY, DEFAULT_PREFS, isPreferences);
  const [paused, setPaused] = useState(false);
  const { current, history, status, error, lastUpdated, retry, refreshNow, clearHistory } = useIssTracker(
    prefs.intervalSec * 1000,
    paused,
  );

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">🛰️</span>
            <div>
              <h1>ISS Tracker</h1>
              <p>Acompanhe a Estação Espacial Internacional ao vivo: posição, altitude, velocidade e trilha orbital.</p>
            </div>
          </div>
          <div className={`live-badge ${paused ? "paused" : ""}`} role="status">
            <span className="live-dot" aria-hidden="true" />
            {paused ? "Pausado" : "Ao vivo"}
          </div>
        </div>
      </header>

      <main className="content">
        <section className="controls panel" aria-label="Controles do rastreador">
          <button type="button" className="btn btn-primary" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            {paused ? "▶ Retomar" : "⏸ Pausar"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void refreshNow()}>↻ Atualizar agora</button>
          <label className="control">
            <span>Intervalo</span>
            <select
              value={prefs.intervalSec}
              onChange={(e) => setPrefs((p) => ({ ...p, intervalSec: Number(e.target.value) }))}
            >
              {INTERVAL_OPTIONS.map((s) => <option key={s} value={s}>{s} s</option>)}
            </select>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={prefs.showNight} onChange={(e) => setPrefs((p) => ({ ...p, showNight: e.target.checked }))} />
            Lado noturno
          </label>
          <label className="toggle">
            <input type="checkbox" checked={prefs.showFootprint} onChange={(e) => setPrefs((p) => ({ ...p, showFootprint: e.target.checked }))} />
            Área de visibilidade
          </label>
          <span className="muted small updated">
            {lastUpdated ? `Última leitura: ${new Date(lastUpdated).toLocaleTimeString("pt-BR")}` : "Aguardando leitura…"}
          </span>
        </section>

        {error && current && (
          <div className="banner" role="alert">
            ⚠️ {error} Mantendo a última telemetria recebida.
          </div>
        )}

        {status === "loading" && !current && <LoadingPanel />}
        {status === "error" && !current && <ErrorState message={error} onRetry={retry} />}

        {current && (
          <>
            <TelemetryCards position={current} />
            <div className="map-layout">
              <section className="panel" aria-labelledby="map-heading">
                <div className="panel-head">
                  <h2 id="map-heading">Mapa orbital</h2>
                  <span className="muted small">Telemetria de {formatTime(current.timestamp)}</span>
                </div>
                <WorldMap current={current} track={history} showNight={prefs.showNight} showFootprint={prefs.showFootprint} />
              </section>
              <aside className="panel facts" aria-labelledby="facts-heading">
                <h2 id="facts-heading">Sobre a órbita</h2>
                <ul>
                  <li><span>Período orbital</span><strong>~{formatNumber(ORBITAL_PERIOD_MIN, 1)} min</strong></li>
                  <li><span>Voltas por dia</span><strong>~{formatNumber(orbitsPerDay(), 1)}</strong></li>
                  <li><span>Tripulação típica</span><strong>7 astronautas</strong></li>
                  <li><span>Inclinação orbital</span><strong>51,6°</strong></li>
                  <li><span>Ponto subsolar</span><strong>{formatNumber(current.solarLat, 1)}°, {formatNumber(current.solarLon, 1)}°</strong></li>
                </ul>
                <p className="muted small">
                  A ISS orbita a cerca de 400 km de altitude e completa uma volta na Terra em aproximadamente 93 minutos.
                </p>
              </aside>
            </div>
            <HistoryTable history={history} onClear={clearHistory} />
          </>
        )}
      </main>

      <footer className="footer">
        <p>
          Telemetria fornecida pela <a href="https://wheretheiss.at" target="_blank" rel="noreferrer">Where The ISS At API</a>.
          Mapa baseado em dados Natural Earth (domínio público).
        </p>
      </footer>
    </div>
  );
}
