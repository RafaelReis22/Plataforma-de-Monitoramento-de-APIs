import React from 'react';
import { SyntheticProbe, SyntheticResponse } from '../types/telemetry';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { PageHeader, Signal, Signals, Tone } from '../components/ops/Primitives';
import { formatDecimal, formatInt } from '../lib/format';

/** Meta de disponibilidade mensal usada para o error budget. */
const SLO_TARGET = 99.9;
const SLOW_PROBE_MS = 200;
const SSL_WARN_DAYS = 30;

interface SyntheticViewProps {
  data: SyntheticResponse | null;
  error?: string;
  onRetry: () => void;
}

const STATUS_LABEL: Record<SyntheticProbe['status'], string> = { UP: 'No ar', DEGRADED: 'Degradado', DOWN: 'Fora do ar' };
const STATUS_TONE: Record<SyntheticProbe['status'], Tone> = { UP: 'ok', DEGRADED: 'warn', DOWN: 'danger' };

export const SyntheticView: React.FC<SyntheticViewProps> = ({ data, error, onRetry }) => {
  if (!data) {
    return error
      ? <ErrorPanel title="Não foi possível carregar os testes sintéticos." detail={`Detalhe: ${error}`} onRetry={onRetry} />
      : <LoadingPanel label="Carregando testes sintéticos" />;
  }

  const probes = data.probes ?? [];
  const up = probes.filter((p) => p.status === 'UP').length;
  const notUp = probes.length - up;
  const sslSoon = probes.filter((p) => p.sslDaysRemaining < SSL_WARN_DAYS);
  const availabilityTone: Tone = data.overallAvailabilityPercentage >= SLO_TARGET ? 'ok' : 'danger';
  const budgetTone: Tone = data.errorBudgetRemainingPercentage < 25 ? 'danger' : data.errorBudgetRemainingPercentage < 50 ? 'warn' : 'ok';

  const headline = notUp === 0
    ? 'Todos os testes passando.'
    : `${notUp} de ${probes.length} testes com problema.`;

  return (
    <div className="ops-page">
      {error && <div className="ops-banner" role="status">Falha ao atualizar ({error}). Mostrando os últimos dados recebidos.</div>}

      <PageHeader
        eyebrow="Testes sintéticos"
        title={headline}
        description="Verificações ativas de disponibilidade, latência e validade do certificado TLS de cada endpoint."
      />

      <Signals label="Disponibilidade e SLO">
        <Signal
          label="Disponibilidade 30 dias"
          value={formatDecimal(data.overallAvailabilityPercentage)}
          unit="%"
          tone={availabilityTone}
        >
          meta: {formatDecimal(SLO_TARGET)}%
        </Signal>
        <Signal
          label="Error budget restante"
          value={formatDecimal(data.errorBudgetRemainingPercentage)}
          unit="%"
          tone={budgetTone}
          meter={{ value: data.errorBudgetRemainingPercentage, label: 'Error budget restante' }}
        >
          do mês atual
        </Signal>
        <Signal label="Testes no ar" value={`${up} / ${probes.length}`}>
          {notUp === 0 ? 'nenhum degradado' : `${notUp} degradado${notUp === 1 ? '' : 's'} ou fora do ar`}
        </Signal>
        <Signal label="Certificados vencendo" value={formatInt(sslSoon.length)} tone={sslSoon.length > 0 ? 'warn' : 'ok'}>
          em menos de {SSL_WARN_DAYS} dias
        </Signal>
      </Signals>

      <section className="ops-stack" aria-labelledby="probes-title">
        <h2 id="probes-title" className="ops-h2">Testes</h2>
        {probes.length === 0 ? (
          <p className="ops-hint">Nenhum teste sintético configurado.</p>
        ) : (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th scope="col">Teste</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="ops-num">Latência</th>
                  <th scope="col" className="ops-num">Certificado</th>
                  <th scope="col" className="ops-num">Uptime 30d</th>
                </tr>
              </thead>
              <tbody>
                {probes.map((p) => (
                  <tr key={p.url}>
                    <td>
                      <div className="ops-cell-title">{p.name}</div>
                      <div className="ops-cell-sub">{p.url}</div>
                    </td>
                    <td><span className={`ops-tag ops-tag--${STATUS_TONE[p.status]}`}>{STATUS_LABEL[p.status]}</span></td>
                    <td className={`ops-num ${p.latencyMs > SLOW_PROBE_MS ? 'ops-tag--warn' : ''}`}>{formatInt(p.latencyMs)} ms</td>
                    <td className={`ops-num ${p.sslDaysRemaining < SSL_WARN_DAYS ? 'ops-tag--warn' : ''}`}>{p.sslDaysRemaining} dias</td>
                    <td className="ops-num">{formatDecimal(p.uptime30d)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
