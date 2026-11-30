import React, { useMemo, useState } from 'react';
import { AlertItem, ApiHealthMetrics, EndpointMetric } from '../types/telemetry';
import { endpointKey, useEndpointHistory } from '../hooks/useEndpointHistory';
import { HealthLegend, HealthStrip } from '../components/ops/HealthStrip';
import { EventFeed } from '../components/ops/EventFeed';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { formatDecimal, formatInt, formatPercent, formatTime } from '../lib/format';

/** Metas usadas nos indicadores (as mesmas exibidas na tela antiga). */
const P95_TARGET_MS = 100;
const ERROR_RATE_TARGET = 1.0;

interface OverviewViewProps {
  data: ApiHealthMetrics | null;
  alerts: AlertItem[];
  error?: string;
  lastUpdatedAt: Date | null;
  onRetry: () => void;
  onOpenAlerts: () => void;
}

function successShare(distribution: Record<string, number> | undefined): number | null {
  const entries = Object.entries(distribution ?? {});
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  if (total === 0) return null;
  const ok = entries.filter(([code]) => code.startsWith('2')).reduce((sum, [, n]) => sum + n, 0);
  return (ok / total) * 100;
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

const StatusBanner: React.FC<{ endpoints: EndpointMetric[]; onOpenAlerts: () => void }> = ({ endpoints, onOpenAlerts }) => {
  const critical = endpoints.filter((e) => e.status === 'CRITICAL').length;
  const degraded = endpoints.filter((e) => e.status !== 'HEALTHY').length;
  const tone = critical > 0 ? 'danger' : degraded > 0 ? 'warn' : 'ok';

  const title = degraded === 0
    ? 'Todos os endpoints operando normalmente.'
    : `${plural(degraded, 'endpoint degradado', 'endpoints degradados')}. O resto está operando normalmente.`;

  return (
    <section className={`ops-status ops-status--${tone}`} aria-label="Status geral">
      <div>
        <span className="ops-eyebrow">Status · agora</span>
        <h1 className="ops-h1">{title}</h1>
      </div>
      {degraded > 0 && (
        <button type="button" className={`ops-btn ${tone === 'warn' ? 'ops-btn--warn' : 'ops-btn--outline'}`} onClick={onOpenAlerts}>
          Ver alertas
        </button>
      )}
    </section>
  );
};

export const OverviewView: React.FC<OverviewViewProps> = ({ data, alerts, error, lastUpdatedAt, onRetry, onOpenAlerts }) => {
  const [query, setQuery] = useState('');
  const [onlyProblems, setOnlyProblems] = useState(false);
  const history = useEndpointHistory(data?.endpoints);

  const endpoints = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.endpoints
      .filter((e) => !onlyProblems || e.status !== 'HEALTHY')
      .filter((e) => !q || e.path.toLowerCase().includes(q) || e.method.toLowerCase().includes(q))
      // Problemas primeiro, depois por volume.
      .sort((a, b) => Number(b.status !== 'HEALTHY') - Number(a.status !== 'HEALTHY') || b.count - a.count);
  }, [data, query, onlyProblems]);

  if (!data) {
    return error
      ? <ErrorPanel title="Não foi possível carregar a telemetria de APIs." detail={`Detalhe: ${error}`} onRetry={onRetry} />
      : <LoadingPanel label="Carregando telemetria de APIs" rows={6} />;
  }

  const p95Ok = data.p95LatencyMs < P95_TARGET_MS;
  const errOk = data.errorRatePercentage < ERROR_RATE_TARGET;
  const share2xx = successShare(data.statusDistribution);

  return (
    <div className="ops-page">
      {error && lastUpdatedAt && (
        <div className="ops-banner" role="status">
          Falha ao atualizar ({error}). Mostrando os dados de {formatTime(lastUpdatedAt)}.
        </div>
      )}

      <StatusBanner endpoints={data.endpoints} onOpenAlerts={onOpenAlerts} />

      <div className="ops-layout">
        <div className="ops-main">
          <section className="ops-signals" aria-label="Sinais principais">
            <div className="ops-signal">
              <span className="ops-signal-label">Throughput</span>
              <span className="ops-signal-value">{formatInt(data.requestsPerSecond)} <span className="ops-signal-unit">req/s</span></span>
              <span className="ops-note ops-note--muted">{formatInt(data.totalRequests)} requisições no total</span>
            </div>
            <div className="ops-signal">
              <span className="ops-signal-label">Latência P95</span>
              <span className="ops-signal-value">{formatInt(data.p95LatencyMs)} <span className="ops-signal-unit">ms</span></span>
              <span className={`ops-note ${p95Ok ? '' : 'ops-note--warn'}`}>
                meta: &lt; {P95_TARGET_MS} ms · P99 {formatInt(data.p99LatencyMs)} ms
              </span>
            </div>
            <div className="ops-signal">
              <span className="ops-signal-label">Erros</span>
              <span className="ops-signal-value">{formatDecimal(data.errorRatePercentage)} <span className="ops-signal-unit">%</span></span>
              <span className={`ops-note ${errOk ? '' : 'ops-note--warn'}`}>
                {errOk ? 'dentro' : 'acima'} da meta de {formatDecimal(ERROR_RATE_TARGET)}%
              </span>
            </div>
            <div className="ops-signal">
              <span className="ops-signal-label">Respostas 2xx</span>
              <span className="ops-signal-value">
                {share2xx === null ? '—' : <>{formatDecimal(share2xx)} <span className="ops-signal-unit">%</span></>}
              </span>
              <span className="ops-note ops-note--muted">do total de respostas</span>
            </div>
          </section>

          <section aria-labelledby="health-title" className="ops-stack">
            <div className="ops-section-head">
              <h2 id="health-title" className="ops-h2">Saúde por endpoint · últimos 30 min</h2>
              <HealthLegend />
            </div>

            <div className="ops-toolbar">
              <label htmlFor="endpoint-search" className="ops-sr-only">Buscar endpoint</label>
              <input
                id="endpoint-search"
                className="ops-input"
                type="search"
                placeholder="Buscar rota…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="button"
                className="ops-chip"
                aria-pressed={onlyProblems}
                onClick={() => setOnlyProblems((v) => !v)}
              >
                Só com problema
              </button>
            </div>

            {endpoints.length === 0 ? (
              <p className="ops-hint">
                {data.endpoints.length === 0 ? 'Nenhum endpoint monitorado ainda.' : 'Nenhum endpoint corresponde ao filtro.'}
              </p>
            ) : (
              <ul className="ops-health">
                <li className="ops-health-row ops-health-head" aria-hidden="true">
                  <span>Método</span><span>Rota</span><span>Histórico</span>
                  <span className="ops-num">P95</span><span className="ops-num">Erros</span>
                </li>
                {endpoints.map((e) => {
                  const key = endpointKey(e);
                  const hot = e.errorRate > ERROR_RATE_TARGET;
                  return (
                    <li key={key} className="ops-health-row">
                      <span className={`ops-method ops-method--${e.method}`}>{e.method}</span>
                      <span className="ops-route">{e.path}</span>
                      <HealthStrip label={key} minutes={history[key]} />
                      <span className="ops-num ops-num--p95">{formatInt(e.p95Ms)} ms</span>
                      <span className={`ops-num ops-num--err ${hot ? 'ops-num--hot' : ''}`}>{formatPercent(e.errorRate)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="ops-hint">O histórico é montado a partir das atualizações desde que esta página foi aberta.</p>
          </section>
        </div>

        <aside className="ops-aside" aria-labelledby="feed-title">
          <h2 id="feed-title" className="ops-h2">Eventos recentes</h2>
          <EventFeed alerts={alerts} />
          <button type="button" className="ops-btn ops-btn--outline ops-btn--sm ops-self-start" onClick={onOpenAlerts}>
            Ver todos os alertas
          </button>
        </aside>
      </div>
    </div>
  );
};
