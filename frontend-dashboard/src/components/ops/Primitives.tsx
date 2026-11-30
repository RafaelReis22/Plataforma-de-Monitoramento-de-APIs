import React from 'react';

export type Tone = 'ok' | 'warn' | 'danger' | 'muted';

/** Tom padrão para porcentagens de uso: acima de 80% é crítico, acima de 60% pede atenção. */
export function usageTone(pct: number, warnAt = 60, dangerAt = 80): Tone {
  if (pct >= dangerAt) return 'danger';
  if (pct >= warnAt) return 'warn';
  return 'ok';
}

interface PageHeaderProps {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ eyebrow, title, description, actions }) => (
  <header className="ops-section-head">
    <div>
      <span className="ops-eyebrow">{eyebrow}</span>
      <h1 className="ops-h1">{title}</h1>
      {description && <p className="ops-hint">{description}</p>}
    </div>
    {actions}
  </header>
);

interface MeterProps {
  /** 0–100. Valores fora do intervalo são limitados. */
  value: number;
  tone?: Tone;
  label: string;
}

/** Barra de uso. A largura é o único estilo dinâmico; a cor vem da classe de tom. */
export const Meter: React.FC<MeterProps> = ({ value, tone = 'ok', label }) => {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="ops-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <span className={`ops-meter-fill ops-meter-fill--${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
};

interface SignalProps {
  label: string;
  value: React.ReactNode;
  unit?: string;
  tone?: Tone;
  meter?: { value: number; label: string };
  children?: React.ReactNode;
}

/** Um indicador dentro de `.ops-signals`. `children` vira a linha de nota abaixo do valor. */
export const Signal: React.FC<SignalProps> = ({ label, value, unit, tone, meter, children }) => (
  <div className="ops-signal">
    <span className="ops-signal-label">{label}</span>
    <span className={`ops-signal-value ${tone === 'danger' ? 'ops-tag--danger' : ''}`}>
      {value}
      {unit && <> <span className="ops-signal-unit">{unit}</span></>}
    </span>
    {meter && <Meter value={meter.value} label={meter.label} tone={tone} />}
    {children && <span className="ops-note ops-note--muted">{children}</span>}
  </div>
);

export const Signals: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <section className="ops-signals" aria-label={label}>{children}</section>
);

interface KeyValueProps {
  items: Array<{ label: string; value: React.ReactNode }>;
}

export const KeyValueGrid: React.FC<KeyValueProps> = ({ items }) => (
  <dl className="ops-kv">
    {items.map((item) => (
      <div key={item.label}>
        <dt>{item.label}</dt>
        <dd>{item.value}</dd>
      </div>
    ))}
  </dl>
);
