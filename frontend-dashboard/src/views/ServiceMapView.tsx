import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../components/ops/Primitives';
import { formatInt } from '../lib/format';

interface ServiceNode {
  id: string;
  name: string;
  type: string;
  rps: number;
  latencyMs: number;
}

interface ServiceEdge {
  from: string;
  to: string;
  rps: number;
  latencyMs: number;
}

// Ainda não existe endpoint de topologia: valores de referência da arquitetura.
const NODES: ServiceNode[] = [
  { id: 'gateway', name: 'api-gateway-interceptor', type: 'Gateway', rps: 1250, latencyMs: 12.4 },
  { id: 'pipeline', name: 'observability-pipeline', type: 'Pipeline', rps: 1250, latencyMs: 5.1 },
  { id: 'storage', name: 'storage-layer', type: 'Serviço', rps: 850, latencyMs: 24.5 },
  { id: 'agent', name: 'monitoring-agent', type: 'Agente', rps: 300, latencyMs: 2.1 },
  { id: 'dashboard', name: 'dashboard-service', type: 'Backend', rps: 450, latencyMs: 6.5 },
  { id: 'timescale', name: 'TimescaleDB', type: 'Banco de dados', rps: 850, latencyMs: 8.2 },
  { id: 'redis', name: 'Redis (cache L2 / streams)', type: 'Cache', rps: 2100, latencyMs: 1.8 }
];

const EDGES: ServiceEdge[] = [
  { from: 'gateway', to: 'pipeline', rps: 1250, latencyMs: 12.4 },
  { from: 'pipeline', to: 'storage', rps: 850, latencyMs: 24.5 },
  { from: 'storage', to: 'timescale', rps: 850, latencyMs: 8.2 }
];

const nameOf = (id: string) => NODES.find((n) => n.id === id)?.name ?? id;
const fmtMs = (ms: number) => `${ms.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ms`;

export const ServiceMapView: React.FC = () => (
  <div className="ops-page">
    <PageHeader
      eyebrow="Mapa de serviços"
      title="Como os serviços conversam entre si."
      description="Topologia da plataforma com vazão e latência de referência de cada componente."
    />

    <section className="ops-stack" aria-labelledby="flow-title">
      <h2 id="flow-title" className="ops-h2">Fluxo principal</h2>
      <ol className="ops-health">
        {EDGES.map((e) => (
          <li key={`${e.from}-${e.to}`} className="ops-flow-row">
            <span className="ops-route">{nameOf(e.from)}</span>
            <ArrowRight size={14} aria-label="envia para" className="ops-flow-arrow" />
            <span className="ops-route">{nameOf(e.to)}</span>
            <span className="ops-num">{formatInt(e.rps)} req/s · {fmtMs(e.latencyMs)}</span>
          </li>
        ))}
      </ol>
    </section>

    <section className="ops-stack" aria-labelledby="nodes-title">
      <h2 id="nodes-title" className="ops-h2">Componentes</h2>
      <ul className="ops-tiles ops-tiles--wide">
        {NODES.map((n) => (
          <li key={n.id} className="ops-tile">
            <span className="ops-signal-label">{n.type}</span>
            <span className="ops-cell-title">{n.name}</span>
            <span className="ops-cell-sub">{formatInt(n.rps)} req/s · {fmtMs(n.latencyMs)}</span>
          </li>
        ))}
      </ul>
      <p className="ops-hint">Valores de referência: a API ainda não expõe a topologia ao vivo.</p>
    </section>
  </div>
);
