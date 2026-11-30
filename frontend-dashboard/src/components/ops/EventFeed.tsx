import React from 'react';
import { AlertItem } from '../../types/telemetry';
import { formatRelative, parseBackendDate } from '../../lib/format';

interface EventFeedProps {
  alerts: AlertItem[];
  limit?: number;
}

function tagFor(alert: AlertItem): { label: string; tone: string } {
  if (alert.status === 'RESOLVED') return { label: 'Resolvido', tone: 'ok' };
  if (alert.severity === 'CRITICAL') return { label: 'Alerta crítico', tone: 'danger' };
  if (alert.severity === 'WARNING') return { label: 'Alerta', tone: 'warn' };
  return { label: 'Info', tone: 'info' };
}

/** Linha do tempo dos alertas mais recentes, do mais novo para o mais antigo. */
export const EventFeed: React.FC<EventFeedProps> = ({ alerts, limit = 5 }) => {
  const sorted = [...alerts]
    .sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt))
    .slice(0, limit);

  if (sorted.length === 0) {
    return <p className="ops-hint">Nenhum evento registrado.</p>;
  }

  return (
    <ol className="ops-feed">
      {sorted.map((a) => {
        const tag = tagFor(a);
        const date = parseBackendDate(a.triggeredAt);
        return (
          <li key={a.id}>
            <time className="ops-feed-time" dateTime={date?.toISOString()}>
              {a.triggeredAt}{date ? ` · ${formatRelative(date)}` : ''}
            </time>
            <span className={`ops-tag ops-tag--${tag.tone}`}>{tag.label}</span>
            <span className="ops-feed-text">{a.service}: {a.name}</span>
          </li>
        );
      })}
    </ol>
  );
};
