import type { IssPosition } from "../types/iss";
import { formatLat, formatLon, formatNumber, formatTime, telemetryStats, visibilityLabel } from "../utils/geo";

interface Props {
  history: IssPosition[];
  onClear: () => void;
}

export function HistoryTable({ history, onClear }: Props) {
  const stats = telemetryStats(history);
  const rows = [...history].reverse().slice(0, 30);

  return (
    <section className="panel history" aria-labelledby="history-heading">
      <div className="panel-head">
        <h2 id="history-heading">Histórico de telemetria</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear} disabled={history.length <= 1}>
          Limpar histórico
        </button>
      </div>
      {history.length === 0 ? (
        <p className="empty-inline" role="status">Nenhum registro de telemetria ainda. Os dados aparecem assim que a primeira leitura chegar.</p>
      ) : (
        <>
          <div className="stats-row">
            <div><span>Altitude média</span><strong>{stats.avgAltitude !== null ? `${formatNumber(stats.avgAltitude, 1)} km` : "—"}</strong></div>
            <div><span>Altitude mín./máx.</span><strong>{stats.minAltitude !== null && stats.maxAltitude !== null ? `${formatNumber(stats.minAltitude, 1)} / ${formatNumber(stats.maxAltitude, 1)} km` : "—"}</strong></div>
            <div><span>Velocidade média</span><strong>{stats.avgVelocity !== null ? `${formatNumber(stats.avgVelocity)} km/h` : "—"}</strong></div>
            <div><span>Registros</span><strong>{history.length}</strong></div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Horário</th>
                  <th scope="col">Latitude</th>
                  <th scope="col">Longitude</th>
                  <th scope="col">Altitude</th>
                  <th scope="col">Velocidade</th>
                  <th scope="col">Visibilidade</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((h) => (
                  <tr key={h.timestamp} data-testid="history-row">
                    <td>{formatTime(h.timestamp)}</td>
                    <td>{formatLat(h.latitude)}</td>
                    <td>{formatLon(h.longitude)}</td>
                    <td>{formatNumber(h.altitude, 1)} km</td>
                    <td>{formatNumber(h.velocity)} km/h</td>
                    <td><span className={`vis-pill ${h.visibility === "eclipsed" ? "eclipsed" : "daylight"}`}>{visibilityLabel(h.visibility)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {history.length > 30 && <p className="muted small">Mostrando os 30 registros mais recentes de {history.length}.</p>}
        </>
      )}
    </section>
  );
}
