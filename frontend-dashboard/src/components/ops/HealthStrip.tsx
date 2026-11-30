import React from 'react';
import { HISTORY_MINUTES, MinuteStatus } from '../../hooks/useEndpointHistory';

interface HealthStripProps {
  /** Rótulo do endpoint usado na descrição acessível. */
  label: string;
  minutes: MinuteStatus[] | undefined;
}

const EMPTY: MinuteStatus[] = Array.from({ length: HISTORY_MINUTES }, () => 'none');

function describe(label: string, minutes: MinuteStatus[]): string {
  const count = (s: MinuteStatus) => minutes.filter((m) => m === s).length;
  const sampled = minutes.length - count('none');
  if (sampled === 0) return `${label}: sem amostras ainda`;
  return `${label}: ${count('error')} min com erro, ${count('slow')} lentos e ${count('ok')} ok, em ${sampled} min com amostra`;
}

/** Uma barra com um quadrado por minuto (mais antigo à esquerda). */
export const HealthStrip: React.FC<HealthStripProps> = ({ label, minutes }) => {
  const cells = minutes ?? EMPTY;
  return (
    <div className="ops-strip" role="img" aria-label={describe(label, cells)}>
      {cells.map((status, i) => (
        <span key={i} className={`ops-cell--${status}`} />
      ))}
    </div>
  );
};

export const HealthLegend: React.FC = () => (
  <div className="ops-legend">
    <span><i className="ops-swatch ops-cell--ok" aria-hidden="true" />OK</span>
    <span><i className="ops-swatch ops-cell--slow" aria-hidden="true" />Lento</span>
    <span><i className="ops-swatch ops-cell--error" aria-hidden="true" />Erro</span>
    <span><i className="ops-swatch ops-cell--none" aria-hidden="true" />Sem dado</span>
  </div>
);
