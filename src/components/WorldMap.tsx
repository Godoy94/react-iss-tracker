import { useMemo } from "react";
import { LAND_PATH } from "../data/worldLand";
import type { IssPosition } from "../types/iss";
import { MAP_HEIGHT, MAP_WIDTH, footprintRadiusDeg, project, segmentToPath, splitTrack } from "../utils/geo";

interface Props {
  current: IssPosition | null;
  track: IssPosition[];
  showNight: boolean;
  showFootprint: boolean;
}

const MERIDIANS = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
const PARALLELS = [-60, -30, 0, 30, 60];

export function WorldMap({ current, track, showNight, showFootprint }: Props) {
  const segments = useMemo(() => splitTrack(track), [track]);
  const iss = current ? project(current.longitude, current.latitude) : null;
  const sun = current ? project(current.solarLon > 180 ? current.solarLon - 360 : current.solarLon, current.solarLat) : null;
  const footprint = current ? (footprintRadiusDeg(current.footprint) / 180) * MAP_HEIGHT : 0;

  return (
    <figure className="map-figure">
      <svg
        className="world-map"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label={
          current
            ? `Mapa-múndi com a posição atual da ISS em latitude ${current.latitude.toFixed(1)} e longitude ${current.longitude.toFixed(1)}`
            : "Mapa-múndi aguardando a posição da ISS"
        }
      >
        <defs>
          <radialGradient id="ocean" cx="50%" cy="40%" r="75%">
            <stop offset="0%" stopColor="#0d2a4a" />
            <stop offset="100%" stopColor="#061427" />
          </radialGradient>
          <radialGradient id="night" cx="50%" cy="50%" r="50%">
            <stop offset="60%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
          </radialGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#ocean)" />
        <g className="graticule" aria-hidden="true">
          {MERIDIANS.map((lon) => {
            const { x } = project(lon, 0);
            return <line key={`m${lon}`} x1={x} y1={0} x2={x} y2={MAP_HEIGHT} />;
          })}
          {PARALLELS.map((lat) => {
            const { y } = project(0, lat);
            return <line key={`p${lat}`} x1={0} y1={y} x2={MAP_WIDTH} y2={y} className={lat === 0 ? "equator" : ""} />;
          })}
        </g>
        <path className="land" d={LAND_PATH} aria-hidden="true" />
        {showNight && sun && (
          <g aria-hidden="true" className="night-side">
            {/* lado noturno: círculo centrado no ponto antissolar */}
            <NightOverlay sunX={sun.x} sunY={sun.y} />
          </g>
        )}
        <g className="track" aria-hidden="true">
          {segments.map((seg, i) => (
            <path key={i} d={segmentToPath(seg)} />
          ))}
        </g>
        {current && iss && (
          <g className="iss-marker">
            {showFootprint && footprint > 0 && (
              <ellipse className="footprint" cx={iss.x} cy={iss.y} rx={footprint * 1.05} ry={footprint} />
            )}
            <circle className="iss-pulse" cx={iss.x} cy={iss.y} r={14} />
            <circle className="iss-dot" cx={iss.x} cy={iss.y} r={6} filter="url(#glow)" />
            <text className="iss-label" x={iss.x + 12} y={iss.y - 10}>ISS</text>
          </g>
        )}
        {sun && (
          <g className="sun-marker" aria-hidden="true">
            <circle cx={sun.x} cy={sun.y} r={7} />
            <text x={sun.x + 10} y={sun.y + 4}>☀</text>
          </g>
        )}
      </svg>
      <figcaption className="map-legend">
        <span><i className="legend-dot iss" /> ISS</span>
        <span><i className="legend-line" /> Trilha orbital (~90 min)</span>
        <span><i className="legend-dot sun" /> Ponto subsolar</span>
        {showFootprint && <span><i className="legend-ring" /> Área de visibilidade</span>}
      </figcaption>
    </figure>
  );
}

function NightOverlay({ sunX, sunY }: { sunX: number; sunY: number }) {
  // O hemisfério noturno é o oposto ao ponto subsolar. Aproximação visual: máscara com círculo iluminado.
  return (
    <>
      <defs>
        <mask id="day-mask">
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="white" />
          {[sunX - MAP_WIDTH, sunX, sunX + MAP_WIDTH].map((cx) => (
            <ellipse key={cx} cx={cx} cy={MAP_HEIGHT - sunY} rx={MAP_WIDTH / 2} ry={MAP_HEIGHT / 2} fill="black" opacity={0} />
          ))}
          {[sunX - MAP_WIDTH, sunX, sunX + MAP_WIDTH].map((cx) => (
            <ellipse key={`d${cx}`} cx={cx} cy={sunY} rx={MAP_WIDTH / 4} ry={MAP_HEIGHT / 2} fill="black" />
          ))}
        </mask>
      </defs>
      <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="rgba(2, 6, 20, 0.5)" mask="url(#day-mask)" />
    </>
  );
}
