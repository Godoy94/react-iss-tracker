export function LoadingPanel() {
  return (
    <div className="loading-panel" role="status" aria-live="polite" aria-label="Carregando telemetria da ISS">
      <span className="sr-only">Carregando telemetria da ISS…</span>
      <div className="telemetry-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="telemetry-card skeleton" />)}
      </div>
      <div className="map-skeleton skeleton" aria-hidden="true" />
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state-box state-error" role="alert">
      <span className="state-icon" aria-hidden="true">📡</span>
      <h2>Não foi possível obter a telemetria da ISS</h2>
      <p>{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>↻ Tentar novamente</button>
    </div>
  );
}
