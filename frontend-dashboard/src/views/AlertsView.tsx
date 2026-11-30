import React, { useMemo, useState } from 'react';
import { AlertItem, AlertsResponse } from '../types/telemetry';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { formatRelative, parseBackendDate } from '../lib/format';

type Severity = AlertItem['severity'];
type DisplayStatus = AlertItem['status'] | 'SILENCED';
type Filter = 'ALL' | DisplayStatus;

interface DisplayAlert extends AlertItem {
  displayStatus: DisplayStatus;
  isLocal: boolean;
}

const SERVICES = [
  'api-gateway-interceptor',
  'monitoring-agent',
  'observability-pipeline',
  'storage-layer',
  'dashboard-service'
];

const METRICS = ['Taxa de erro', 'Latência P95', 'Latência P99', 'Heap da JVM', 'CPU'];
const WINDOWS = ['1 min', '5 min', '10 min', '15 min'];

const SEVERITY_LABEL: Record<Severity, string> = { CRITICAL: 'Crítico', WARNING: 'Aviso', INFO: 'Info' };
const STATUS_LABEL: Record<DisplayStatus, string> = { FIRING: 'Disparado', RESOLVED: 'Resolvido', SILENCED: 'Silenciado' };
const FILTER_LABEL: Record<Filter, string> = { ALL: 'Todos', FIRING: 'Disparados', RESOLVED: 'Resolvidos', SILENCED: 'Silenciados' };

interface AlertsViewProps {
  data: AlertsResponse | null;
  error?: string;
  onRetry: () => void;
  onOpenTraces: () => void;
}

function nowAsBackendDate(): string {
  // Mesmo formato do backend ("yyyy-MM-dd HH:mm:ss"), no horário local.
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const NewRuleForm: React.FC<{ onCreate: (alert: AlertItem) => void }> = ({ onCreate }) => {
  const [name, setName] = useState('');
  const [service, setService] = useState(SERVICES[0]);
  const [metric, setMetric] = useState(METRICS[0]);
  const [threshold, setThreshold] = useState('> 5%');
  const [timeWindow, setTimeWindow] = useState(WINDOWS[1]);
  const [severity, setSeverity] = useState<Severity>('WARNING');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !threshold.trim()) return;
    onCreate({
      id: `ALT-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      service,
      severity,
      status: 'FIRING',
      condition: `${metric} ${threshold.trim()} por ${timeWindow}`,
      currentValue: 'Manual',
      triggeredAt: nowAsBackendDate()
    });
    setName('');
  };

  return (
    <form className="ops-form" onSubmit={handleSubmit} aria-labelledby="rule-title">
      <h2 id="rule-title" className="ops-h2">Nova regra de alerta</h2>

      <div className="ops-field">
        <label htmlFor="rule-name" className="ops-label">Nome</label>
        <input id="rule-name" className="ops-input" placeholder="Ex.: Erro alto em pagamentos" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>

      <div className="ops-field">
        <label htmlFor="rule-service" className="ops-label">Serviço</label>
        <select id="rule-service" className="ops-select" value={service} onChange={(e) => setService(e.target.value)}>
          {SERVICES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="ops-field">
        <label htmlFor="rule-metric" className="ops-label">Métrica</label>
        <select id="rule-metric" className="ops-select" value={metric} onChange={(e) => setMetric(e.target.value)}>
          {METRICS.map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>

      <div className="ops-field">
        <label htmlFor="rule-threshold" className="ops-label">Limite</label>
        <input id="rule-threshold" className="ops-input" value={threshold} onChange={(e) => setThreshold(e.target.value)} required />
      </div>

      <div className="ops-field">
        <label htmlFor="rule-window" className="ops-label">Por quanto tempo</label>
        <select id="rule-window" className="ops-select" value={timeWindow} onChange={(e) => setTimeWindow(e.target.value)}>
          {WINDOWS.map((w) => <option key={w}>{w}</option>)}
        </select>
      </div>

      <fieldset className="ops-field ops-fieldset">
        <legend className="ops-label">Severidade</legend>
        <div className="ops-segmented">
          {(Object.keys(SEVERITY_LABEL) as Severity[]).map((s) => (
            <label key={s}>
              <input type="radio" name="severity" value={s} checked={severity === s} onChange={() => setSeverity(s)} />
              <span>{SEVERITY_LABEL[s]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="ops-btn ops-btn--primary">Criar regra</button>
      <p className="ops-hint">Ainda não há API para salvar regras: elas ficam só nesta sessão do navegador.</p>
    </form>
  );
};

export const AlertsView: React.FC<AlertsViewProps> = ({ data, error, onRetry, onOpenTraces }) => {
  const [localAlerts, setLocalAlerts] = useState<AlertItem[]>([]);
  const [silenced, setSilenced] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState<Filter>('ALL');

  const all: DisplayAlert[] = useMemo(() => {
    const server = data?.alerts ?? [];
    const localIds = new Set(localAlerts.map((a) => a.id));
    return [...localAlerts, ...server]
      .map((a) => ({
        ...a,
        isLocal: localIds.has(a.id),
        displayStatus: (a.status === 'FIRING' && silenced.has(a.id) ? 'SILENCED' : a.status) as DisplayStatus
      }))
      .sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt));
  }, [data, localAlerts, silenced]);

  const toggleSilence = (id: string) => {
    setSilenced((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  if (!data) {
    return error
      ? <ErrorPanel title="Não foi possível carregar os alertas." detail={`Detalhe: ${error}`} onRetry={onRetry} />
      : <LoadingPanel label="Carregando alertas" />;
  }

  const count = (pred: (a: DisplayAlert) => boolean) => all.filter(pred).length;
  const firing = count((a) => a.displayStatus === 'FIRING');
  const resolved = count((a) => a.displayStatus === 'RESOLVED');
  const firingCritical = count((a) => a.displayStatus === 'FIRING' && a.severity === 'CRITICAL');
  const firingWarning = count((a) => a.displayStatus === 'FIRING' && a.severity === 'WARNING');
  const visible = filter === 'ALL' ? all : all.filter((a) => a.displayStatus === filter);

  const headline = firing === 0
    ? 'Nenhum alerta disparado agora.'
    : `${firing} ${firing === 1 ? 'disparado' : 'disparados'} agora, ${resolved} ${resolved === 1 ? 'resolvido' : 'resolvidos'}.`;

  return (
    <div className="ops-page">
      <section className="ops-section-head" aria-label="Resumo de alertas">
        <div>
          <span className="ops-eyebrow">Alertas</span>
          <h1 className="ops-h1">{headline}</h1>
        </div>
        <div className="ops-counts">
          <div><span className="ops-count-value ops-tag--danger">{firingCritical}</span><span className="ops-signal-label">Crítico</span></div>
          <div><span className="ops-count-value ops-tag--warn">{firingWarning}</span><span className="ops-signal-label">Aviso</span></div>
          <div><span className="ops-count-value ops-tag--ok">{resolved}</span><span className="ops-signal-label">Resolvido</span></div>
        </div>
      </section>

      {error && <div className="ops-banner" role="status">Falha ao atualizar ({error}). Mostrando a última lista recebida.</div>}

      <div className="ops-layout">
        <div className="ops-main ops-stack">
          <div className="ops-toolbar" role="group" aria-label="Filtrar alertas">
            {(Object.keys(FILTER_LABEL) as Filter[]).map((f) => {
              const n = f === 'ALL' ? all.length : count((a) => a.displayStatus === f);
              return (
                <button key={f} type="button" className="ops-chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {FILTER_LABEL[f]} ({n})
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <p className="ops-hint">Nenhum alerta neste filtro.</p>
          ) : (
            <ul className="ops-alerts">
              {visible.map((a) => {
                const active = a.displayStatus === 'FIRING';
                const date = parseBackendDate(a.triggeredAt);
                const rowClass = active ? `ops-alert--${a.severity.toLowerCase()}` : 'ops-alert--quiet';
                return (
                  <li key={a.id} className={`ops-alert ${rowClass}`}>
                    <div className="ops-alert-body">
                      <div className="ops-alert-meta">
                        <span className={`ops-pill ops-pill--${a.severity.toLowerCase()}`}>{SEVERITY_LABEL[a.severity]}</span>
                        <span className={`ops-pill ops-pill--${a.displayStatus === 'FIRING' ? 'firing' : a.displayStatus.toLowerCase()}`}>
                          {STATUS_LABEL[a.displayStatus]}
                        </span>
                        {a.isLocal && <span className="ops-pill ops-pill--silenced">Local</span>}
                        <span>
                          {a.id} · <time dateTime={date?.toISOString()}>{date ? formatRelative(date) : a.triggeredAt}</time>
                        </span>
                      </div>
                      <h2 className="ops-h2">{a.name}</h2>
                      <span>{a.service} — {a.condition}</span>
                    </div>
                    <div className="ops-alert-side">
                      <span className="ops-alert-value">{a.currentValue}</span>
                      <div className="ops-toolbar">
                        {a.status === 'FIRING' && (
                          <button type="button" className="ops-btn ops-btn--outline ops-btn--sm" onClick={() => toggleSilence(a.id)}>
                            {a.displayStatus === 'SILENCED' ? 'Reativar' : 'Silenciar'}
                          </button>
                        )}
                        <button type="button" className="ops-btn ops-btn--outline ops-btn--sm" onClick={onOpenTraces}>
                          Ver traces
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="ops-aside">
          <NewRuleForm onCreate={(alert) => setLocalAlerts((prev) => [alert, ...prev])} />
        </aside>
      </div>
    </div>
  );
};
