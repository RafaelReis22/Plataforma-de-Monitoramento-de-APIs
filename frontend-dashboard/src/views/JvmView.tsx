import React from 'react';
import { JvmMetrics } from '../types/telemetry';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { KeyValueGrid, PageHeader, Signal, Signals, usageTone } from '../components/ops/Primitives';
import { formatDecimal, formatInt } from '../lib/format';

interface JvmViewProps {
  data: JvmMetrics | null;
  error?: string;
  onRetry: () => void;
}

export const JvmView: React.FC<JvmViewProps> = ({ data, error, onRetry }) => {
  if (!data) {
    return error
      ? <ErrorPanel title="Não foi possível carregar as métricas da JVM." detail={`Detalhe: ${error}`} onRetry={onRetry} />
      : <LoadingPanel label="Carregando métricas da JVM" />;
  }

  const heapPct = data.heapMaxMb > 0 ? (data.heapUsedMb / data.heapMaxMb) * 100 : 0;
  const heapTone = usageTone(heapPct, 70, 85);
  const avgPause = data.gcCollectionsCount > 0 ? data.gcPauseTotalMs / data.gcCollectionsCount : null;

  const headline = heapTone === 'danger'
    ? 'Heap perto do limite.'
    : heapTone === 'warn'
      ? 'Heap acima de 70% — vale acompanhar.'
      : 'JVM estável.';

  return (
    <div className="ops-page">
      {error && <div className="ops-banner" role="status">Falha ao atualizar ({error}). Mostrando os últimos dados recebidos.</div>}

      <PageHeader
        eyebrow={`JVM · ${data.javaVersion}`}
        title={headline}
        description="Heap, threads, coleta de lixo e classes carregadas da aplicação Java."
      />

      <Signals label="Indicadores da JVM">
        <Signal
          label="Heap"
          value={formatInt(data.heapUsedMb)}
          unit={`de ${formatInt(data.heapMaxMb)} MB`}
          tone={heapTone}
          meter={{ value: heapPct, label: 'Uso do heap' }}
        >
          {formatDecimal(heapPct)}% usado · reservado {formatInt(data.heapCommittedMb)} MB
        </Signal>
        <Signal label="Non-heap" value={formatInt(data.nonHeapUsedMb)} unit="MB">
          Metaspace, class space e code cache
        </Signal>
        <Signal label="Threads ativas" value={formatInt(data.activeThreads)}>
          pico {formatInt(data.peakThreads)} · daemon {formatInt(data.daemonThreads)}
        </Signal>
        <Signal label="Pausa de GC" value={formatInt(data.gcPauseTotalMs)} unit="ms no total">
          {formatInt(data.gcCollectionsCount)} coletas{avgPause !== null && ` · média ${formatDecimal(avgPause)} ms`}
        </Signal>
      </Signals>

      <section className="ops-stack" aria-labelledby="runtime-title">
        <h2 id="runtime-title" className="ops-h2">Ambiente de execução</h2>
        <KeyValueGrid
          items={[
            { label: 'Versão do Java', value: data.javaVersion },
            { label: 'Uptime', value: `${formatDecimal(data.jvmUptimeHours)} h` },
            { label: 'Classes carregadas', value: formatInt(data.loadedClasses) }
          ]}
        />
      </section>
    </div>
  );
};
