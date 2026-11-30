import React from 'react';
import { PageHeader, Meter } from '../components/ops/Primitives';
import { HealthLegend, HealthStrip } from '../components/ops/HealthStrip';
import { MinuteStatus } from '../hooks/useEndpointHistory';

const SWATCHES: Array<{ token: string; name: string; use: string }> = [
  { token: '--bg', name: 'Fundo', use: 'Página' },
  { token: '--card', name: 'Superfície', use: 'Campos e blocos' },
  { token: '--border', name: 'Borda', use: 'Divisórias' },
  { token: '--text', name: 'Texto', use: 'Conteúdo principal' },
  { token: '--text-muted', name: 'Texto secundário', use: 'Rótulos e dicas' },
  { token: '--accent', name: 'Destaque', use: 'Ação principal e aba ativa' },
  { token: '--ok', name: 'OK', use: 'Minuto saudável' },
  { token: '--warn', name: 'Atenção', use: 'Lento, aviso' },
  { token: '--danger', name: 'Erro', use: 'Crítico, falha' },
  { token: '--info-text', name: 'Info', use: 'GET, severidade info' }
];

const SAMPLE_STRIP: MinuteStatus[] = [
  ...Array<MinuteStatus>(18).fill('ok'), 'slow', 'slow', 'ok', 'error', 'error', 'slow', 'ok', 'ok', 'ok', 'ok', 'none', 'none'
];

export const DesignSystemView: React.FC = () => (
  <div className="ops-page">
    <PageHeader
      eyebrow="Design system"
      title="Os blocos de construção do console."
      description="Tokens e componentes usados em todas as telas. Fonte: index.css e styles/ops.css."
    />

    <section className="ops-stack" aria-labelledby="colors-title">
      <h2 id="colors-title" className="ops-h2">Cores</h2>
      <ul className="ops-tiles ops-tiles--wide">
        {SWATCHES.map((s) => (
          <li key={s.token} className="ops-tile">
            {/* A cor de cada amostra é o próprio dado exibido. */}
            <span className="ops-swatch-lg" style={{ background: `var(${s.token})` }} aria-hidden="true" />
            <span className="ops-cell-title">{s.name}</span>
            <span className="ops-cell-sub"><code>{s.token}</code> · {s.use}</span>
          </li>
        ))}
      </ul>
      <p className="ops-hint">Estados diferem também em luminosidade, não só em matiz, para quem não distingue vermelho e verde.</p>
    </section>

    <section className="ops-stack" aria-labelledby="type-title">
      <h2 id="type-title" className="ops-h2">Tipografia</h2>
      <dl className="ops-kv">
        <div><dt>Títulos · Space Grotesk</dt><dd className="ops-h1">Saúde por endpoint</dd></div>
        <div><dt>Texto e números · IBM Plex Mono</dt><dd>1.284 req/s · P95 212 ms</dd></div>
      </dl>
    </section>

    <section className="ops-stack" aria-labelledby="components-title">
      <h2 id="components-title" className="ops-h2">Componentes</h2>
      <div className="ops-toolbar">
        <button type="button" className="ops-btn ops-btn--primary">Primário</button>
        <button type="button" className="ops-btn ops-btn--outline">Secundário</button>
        <button type="button" className="ops-btn ops-btn--warn">Atenção</button>
        <button type="button" className="ops-chip" aria-pressed="true">Filtro ativo</button>
        <button type="button" className="ops-chip" aria-pressed="false">Filtro</button>
      </div>
      <div className="ops-toolbar">
        <span className="ops-pill ops-pill--critical">Crítico</span>
        <span className="ops-pill ops-pill--warning">Aviso</span>
        <span className="ops-pill ops-pill--info">Info</span>
        <span className="ops-pill ops-pill--firing">Disparado</span>
        <span className="ops-pill ops-pill--resolved">Resolvido</span>
        <span className="ops-pill ops-pill--silenced">Silenciado</span>
      </div>
      <dl className="ops-kv">
        <div><dt>Barra de uso</dt><dd><Meter value={42} label="Exemplo 42%" /></dd></div>
        <div><dt>Barra em atenção</dt><dd><Meter value={71} tone="warn" label="Exemplo 71%" /></dd></div>
        <div><dt>Barra crítica</dt><dd><Meter value={92} tone="danger" label="Exemplo 92%" /></dd></div>
      </dl>
      <div className="ops-stack">
        <HealthStrip label="Exemplo de mapa de saúde" minutes={SAMPLE_STRIP} />
        <HealthLegend />
      </div>
    </section>

    <section className="ops-stack" aria-labelledby="links-title">
      <h2 id="links-title" className="ops-h2">Endpoints de diagnóstico</h2>
      <div className="ops-toolbar">
        <a href="http://localhost:8085/actuator/health" target="_blank" rel="noreferrer" className="ops-btn ops-btn--outline ops-btn--sm">
          dashboard-service · health
        </a>
        <a href="http://localhost:8081/actuator/prometheus" target="_blank" rel="noreferrer" className="ops-btn ops-btn--outline ops-btn--sm">
          monitoring-agent · prometheus
        </a>
      </div>
    </section>
  </div>
);
