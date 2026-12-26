import type { IssPosition } from "../types/iss";
import { formatLat, formatLon, formatNumber, hemisphere, visibilityLabel } from "../utils/geo";

export function TelemetryCards({ position }: { position: IssPosition }) {
  const items = [
    { label: "Latitude", value: formatLat(position.latitude), hint: hemisphere(position.latitude, position.longitude), icon: "🌐" },
    { label: "Longitude", value: formatLon(position.longitude), hint: "Meridiano de Greenwich como referência", icon: "🧭" },
    { label: "Altitude", value: `${formatNumber(position.altitude, 1)} km`, hint: "Acima do nível do mar", icon: "📏" },
    { label: "Velocidade", value: `${formatNumber(position.velocity)} km/h`, hint: `${formatNumber(position.velocity / 3600, 2)} km/s`, icon: "🚀" },
    {
      label: "Visibilidade",
      value: visibilityLabel(position.visibility),
      hint: position.visibility === "eclipsed" ? "Sem luz solar direta" : "Recebendo luz solar",
      icon: position.visibility === "eclipsed" ? "🌑" : "☀️",
    },
    { label: "Área visível", value: `${formatNumber(position.footprint)} km`, hint: "Diâmetro da pegada no solo", icon: "👁️" },
  ];
  return (
    <div className="telemetry-grid" aria-label="Telemetria atual da ISS">
      {items.map((item) => (
        <article key={item.label} className="telemetry-card" data-testid="telemetry-card">
          <span className="telemetry-icon" aria-hidden="true">{item.icon}</span>
          <span className="telemetry-label">{item.label}</span>
          <strong className="telemetry-value">{item.value}</strong>
          <span className="telemetry-hint">{item.hint}</span>
        </article>
      ))}
    </div>
  );
}
