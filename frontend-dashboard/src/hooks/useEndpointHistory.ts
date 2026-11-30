import { useEffect, useRef, useState } from 'react';
import { EndpointMetric } from '../types/telemetry';

export type MinuteStatus = 'ok' | 'slow' | 'error' | 'none';

export const HISTORY_MINUTES = 30;

const SEVERITY: Record<Exclude<MinuteStatus, 'none'>, number> = { ok: 0, slow: 1, error: 2 };

function toMinuteStatus(status: EndpointMetric['status']): Exclude<MinuteStatus, 'none'> {
  if (status === 'CRITICAL') return 'error';
  if (status === 'WARNING') return 'slow';
  return 'ok';
}

export function endpointKey(e: Pick<EndpointMetric, 'method' | 'path'>): string {
  return `${e.method} ${e.path}`;
}

type Buckets = Map<string, Map<number, Exclude<MinuteStatus, 'none'>>>;

/**
 * A API só devolve o status atual de cada endpoint. Este hook guarda, em memória,
 * o pior status visto em cada minuto desde que a página abriu, e expõe os últimos
 * 30 minutos (minutos sem amostra viram 'none').
 */
export function useEndpointHistory(endpoints: EndpointMetric[] | undefined): Record<string, MinuteStatus[]> {
  const buckets = useRef<Buckets>(new Map());
  const [history, setHistory] = useState<Record<string, MinuteStatus[]>>({});

  useEffect(() => {
    if (!endpoints) return;
    const nowMinute = Math.floor(Date.now() / 60_000);
    const oldest = nowMinute - HISTORY_MINUTES + 1;

    for (const e of endpoints) {
      const key = endpointKey(e);
      let perMinute = buckets.current.get(key);
      if (!perMinute) {
        perMinute = new Map();
        buckets.current.set(key, perMinute);
      }
      const next = toMinuteStatus(e.status);
      const prev = perMinute.get(nowMinute);
      if (!prev || SEVERITY[next] > SEVERITY[prev]) perMinute.set(nowMinute, next);
      for (const m of perMinute.keys()) if (m < oldest) perMinute.delete(m);
    }

    const snapshot: Record<string, MinuteStatus[]> = {};
    for (const [key, perMinute] of buckets.current) {
      snapshot[key] = Array.from({ length: HISTORY_MINUTES }, (_, i) => perMinute.get(oldest + i) ?? 'none');
    }
    setHistory(snapshot);
  }, [endpoints]);

  return history;
}
