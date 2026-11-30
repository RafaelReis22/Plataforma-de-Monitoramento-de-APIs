import React from 'react';

interface LoadingProps {
  /** Texto lido por leitores de tela enquanto carrega. */
  label: string;
  rows?: number;
}

export const LoadingPanel: React.FC<LoadingProps> = ({ label, rows = 4 }) => (
  <div className="ops-state" role="status" aria-live="polite">
    <span className="ops-sr-only">{label}</span>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="ops-skeleton" style={{ height: 18, width: `${90 - i * 12}%` }} aria-hidden="true" />
    ))}
  </div>
);

interface ErrorProps {
  title: string;
  detail?: string;
  onRetry?: () => void;
}

export const ErrorPanel: React.FC<ErrorProps> = ({ title, detail, onRetry }) => (
  <div className="ops-state ops-state--error" role="alert">
    <span className="ops-state-title">{title}</span>
    {detail && <span>{detail}</span>}
    {onRetry && (
      <button type="button" className="ops-btn ops-btn--outline ops-btn--sm" onClick={onRetry}>
        Tentar de novo
      </button>
    )}
  </div>
);

interface EmptyProps {
  title: string;
  detail?: string;
}

export const EmptyPanel: React.FC<EmptyProps> = ({ title, detail }) => (
  <div className="ops-state">
    <span className="ops-state-title">{title}</span>
    {detail && <span>{detail}</span>}
  </div>
);
