import React, { useCallback, useEffect, useState } from 'react';
import { LogEntry, TraceResponse } from '../types/telemetry';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { PageHeader, Tone } from '../components/ops/Primitives';
import { formatInt } from '../lib/format';

const DEFAULT_TRACE_ID = '4c9b809a128e45f9a012345678abcdef';

const LEVEL_TONE: Record<string, Tone> = { ERROR: 'danger', WARN: 'warn', INFO: 'ok', DEBUG: 'muted' };

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; trace: TraceResponse; logs: LogEntry[] };

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const TracesLogsView: React.FC = () => {
  const [traceIdInput, setTraceIdInput] = useState(DEFAULT_TRACE_ID);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const load = useCallback(async (traceId: string) => {
    setState({ status: 'loading' });
    const q = encodeURIComponent(traceId.trim());
    try {
      const [trace, logs] = await Promise.all([
        fetchJson<TraceResponse>(`/api/v1/telemetry/traces?traceId=${q}`),
        fetchJson<LogEntry[]>(`/api/v1/telemetry/logs?traceId=${q}`)
      ]);
      setState({ status: 'ready', trace, logs: Array.isArray(logs) ? logs : [] });
    } catch (e) {
      setState({ status: 'error', message: e instanceof Error ? e.message : 'Falha desconhecida' });
    }
  }, []);

  useEffect(() => {
    load(DEFAULT_TRACE_ID);
  }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (traceIdInput.trim()) load(traceIdInput);
  };

  const searchForm = (
    <form className="ops-toolbar" onSubmit={handleSearch} role="search">
      <label htmlFor="trace-id" className="ops-sr-only">TraceId</label>
      <input
        id="trace-id"
        className="ops-input ops-input--wide"
        value={traceIdInput}
        onChange={(e) => setTraceIdInput(e.target.value)}
        placeholder="TraceId (32 caracteres hex)"
        spellCheck={false}
        autoComplete="off"
      />
      <button type="submit" className="ops-btn ops-btn--primary ops-btn--sm" disabled={!traceIdInput.trim()}>Buscar trace</button>
    </form>
  );

  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Traces e logs"
        title="Siga uma requisição entre os serviços."
        description="Spans do OpenTelemetry e os logs correlacionados pelo mesmo TraceId."
        actions={searchForm}
      />

      {state.status === 'loading' && <LoadingPanel label="Carregando trace" />}
      {state.status === 'error' && (
        <ErrorPanel title="Não foi possível carregar o trace." detail={`Detalhe: ${state.message}`} onRetry={() => load(traceIdInput)} />
      )}

      {state.status === 'ready' && (
        <>
          <section className="ops-stack" aria-labelledby="spans-title">
            <div className="ops-section-head">
              <h2 id="spans-title" className="ops-h2">Duração por span</h2>
              <span className="ops-hint">
                <code>{state.trace.traceId}</code> · {formatInt(state.trace.totalDurationMs)} ms · {state.trace.servicesCount} serviços
              </span>
            </div>
            {state.trace.spans.length === 0 ? (
              <p className="ops-hint">Nenhum span encontrado para este TraceId.</p>
            ) : (
              <ul className="ops-health">
                {state.trace.spans.map((span) => {
                  const pct = state.trace.totalDurationMs > 0 ? (span.durationMs / state.trace.totalDurationMs) * 100 : 0;
                  return (
                    <li key={span.spanId} className="ops-span-row">
                      <div>
                        <div className="ops-cell-title">{span.name}</div>
                        <div className="ops-cell-sub">{span.service}</div>
                      </div>
                      <div className="ops-meter ops-meter--tall" aria-hidden="true">
                        <span
                          className={`ops-meter-fill ops-meter-fill--${span.statusCode === 'OK' ? 'ok' : 'danger'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <span className="ops-num">{formatInt(span.durationMs)} ms</span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="ops-hint">A barra mostra a fração do tempo total do trace; a API ainda não envia o instante de início de cada span.</p>
          </section>

          <section className="ops-stack" aria-labelledby="logs-title">
            <h2 id="logs-title" className="ops-h2">Logs correlacionados</h2>
            {state.logs.length === 0 ? (
              <p className="ops-hint">Nenhum log com este TraceId.</p>
            ) : (
              <div className="ops-table-wrap">
                <table className="ops-table">
                  <thead>
                    <tr>
                      <th scope="col">Horário</th>
                      <th scope="col">Nível</th>
                      <th scope="col">Serviço</th>
                      <th scope="col">Mensagem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.logs.map((log, i) => (
                      <tr key={`${log.timestamp}-${i}`}>
                        <td className="ops-cell-sub">{log.timestamp}</td>
                        <td><span className={`ops-tag ops-tag--${LEVEL_TONE[log.level] ?? 'muted'}`}>{log.level}</span></td>
                        <td>{log.service}</td>
                        <td>{log.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
