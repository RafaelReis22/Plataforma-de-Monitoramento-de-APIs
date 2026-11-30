import React from 'react';
import { HardwareMetrics } from '../types/telemetry';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { KeyValueGrid, Meter, PageHeader, Signal, Signals, usageTone } from '../components/ops/Primitives';
import { formatDecimal, formatInt } from '../lib/format';

interface HardwareViewProps {
  data: HardwareMetrics | null;
  error?: string;
  onRetry: () => void;
}

const fmtLoad = (v: number | undefined) => (v === undefined ? '—' : formatDecimal(v));

export const HardwareView: React.FC<HardwareViewProps> = ({ data, error, onRetry }) => {
  if (!data) {
    return error
      ? <ErrorPanel title="Não foi possível carregar a telemetria do host." detail={`Detalhe: ${error}`} onRetry={onRetry} />
      : <LoadingPanel label="Carregando telemetria do host" />;
  }

  const cores = data.cores ?? [];
  const busiest = cores.reduce<number | null>((max, c) => (max === null || c.usage > max ? c.usage : max), null);
  const cpuTone = usageTone(data.cpuUsagePercentage);
  const memTone = usageTone(data.memoryUsagePercentage);
  const diskTone = usageTone(data.diskUsagePercentage, 75, 90);

  const headline = [cpuTone, memTone, diskTone].includes('danger')
    ? 'O host está sob pressão.'
    : [cpuTone, memTone, diskTone].includes('warn')
      ? 'O host está ficando carregado.'
      : 'O host está com folga.';

  return (
    <div className="ops-page">
      {error && <div className="ops-banner" role="status">Falha ao atualizar ({error}). Mostrando os últimos dados recebidos.</div>}

      <PageHeader
        eyebrow="Hardware · host"
        title={headline}
        description="CPU, memória, disco e rede do servidor, coletados pelo agente OSHI."
      />

      <Signals label="Uso de recursos do host">
        <Signal
          label="CPU"
          value={formatDecimal(data.cpuUsagePercentage)}
          unit="%"
          tone={cpuTone}
          meter={{ value: data.cpuUsagePercentage, label: 'Uso de CPU' }}
        >
          {data.cpuCores} núcleos · load 1m {fmtLoad(data.cpuLoadAverage?.[0])} · 5m {fmtLoad(data.cpuLoadAverage?.[1])}
        </Signal>
        <Signal
          label="Memória"
          value={formatDecimal(data.memoryUsagePercentage)}
          unit="%"
          tone={memTone}
          meter={{ value: data.memoryUsagePercentage, label: 'Uso de memória' }}
        >
          {formatDecimal(data.memoryUsedGb)} de {formatDecimal(data.memoryTotalGb)} GB
        </Signal>
        <Signal
          label="Disco"
          value={formatDecimal(data.diskUsagePercentage)}
          unit="%"
          tone={diskTone}
          meter={{ value: data.diskUsagePercentage, label: 'Uso de disco' }}
        >
          {formatDecimal(data.diskTotalGb - data.diskUsedGb)} GB livres de {formatDecimal(data.diskTotalGb)} GB
        </Signal>
        <Signal label="Rede · entrada" value={formatInt(data.networkRxKbps)} unit="KB/s">
          Saída {formatInt(data.networkTxKbps)} KB/s
        </Signal>
      </Signals>

      <section className="ops-stack" aria-labelledby="cores-title">
        <div className="ops-section-head">
          <h2 id="cores-title" className="ops-h2">Carga por núcleo</h2>
          {busiest !== null && <span className="ops-hint">Núcleo mais ocupado: {formatDecimal(busiest)}%</span>}
        </div>
        {cores.length === 0 ? (
          <p className="ops-hint">O agente não enviou a carga por núcleo.</p>
        ) : (
          <ul className="ops-tiles">
            {cores.map((c) => (
              <li key={c.coreId} className="ops-tile">
                <div className="ops-tile-head">
                  <span>Núcleo {c.coreId}</span>
                  <span className="ops-num">{formatDecimal(c.usage)}%</span>
                </div>
                <Meter value={c.usage} tone={usageTone(c.usage)} label={`Uso do núcleo ${c.coreId}`} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ops-stack" aria-labelledby="mem-title">
        <h2 id="mem-title" className="ops-h2">Detalhes</h2>
        <KeyValueGrid
          items={[
            { label: 'Swap', value: `${formatDecimal(data.swapUsedGb)} / ${formatDecimal(data.swapTotalGb)} GB` },
            { label: 'Disco usado', value: `${formatDecimal(data.diskUsedGb)} GB` },
            { label: 'Load average 15m', value: fmtLoad(data.cpuLoadAverage?.[2]) }
          ]}
        />
      </section>
    </div>
  );
};
