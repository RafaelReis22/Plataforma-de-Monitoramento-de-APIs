import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertsResponse, ApiHealthMetrics, HardwareMetrics, JvmMetrics } from '../types/telemetry';

const ENDPOINTS = {
  hardware: '/api/v1/telemetry/hardware',
  apiHealth: '/api/v1/telemetry/api-health',
  jvm: '/api/v1/telemetry/jvm',
  alerts: '/api/v1/telemetry/alerts',
  synthetic: '/api/v1/telemetry/synthetic'
} as const;

type ResourceKey = keyof typeof ENDPOINTS;

export interface TelemetryState {
  hardware: HardwareMetrics | null;
  apiHealth: ApiHealthMetrics | null;
  jvm: JvmMetrics | null;
  alerts: AlertsResponse | null;
  // A view de sintéticos ainda recebe o payload cru; tipar quando ela for migrada.
  synthetic: any | null;
}

export interface TelemetryResult {
  data: TelemetryState;
  /** Recursos cuja última busca falhou. O dado anterior é mantido em `data`. */
  errors: Partial<Record<ResourceKey, string>>;
  isRefreshing: boolean;
  lastUpdatedAt: Date | null;
  refresh: () => void;
}

const EMPTY: TelemetryState = { hardware: null, apiHealth: null, jvm: null, alerts: null, synthetic: null };

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Busca toda a telemetria em paralelo e repete a cada `intervalSec` (0 = pausado).
 * Uma falha num recurso não derruba os outros nem apaga o último valor bom.
 */
export function useTelemetry(intervalSec: number): TelemetryResult {
  const [data, setData] = useState<TelemetryState>(EMPTY);
  const [errors, setErrors] = useState<TelemetryResult['errors']>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setIsRefreshing(true);

    const keys = Object.keys(ENDPOINTS) as ResourceKey[];
    const results = await Promise.allSettled(keys.map((k) => fetchJson(ENDPOINTS[k])));

    const nextErrors: TelemetryResult['errors'] = {};
    const updates: Partial<TelemetryState> = {};
    results.forEach((r, i) => {
      const key = keys[i];
      if (r.status === 'fulfilled') {
        (updates as Record<ResourceKey, unknown>)[key] = r.value;
      } else {
        nextErrors[key] = r.reason instanceof Error ? r.reason.message : 'Falha desconhecida';
      }
    });

    setData((prev) => ({ ...prev, ...updates }));
    setErrors(nextErrors);
    if (Object.keys(updates).length > 0) setLastUpdatedAt(new Date());
    setIsRefreshing(false);
    inFlight.current = false;
  }, []);

  useEffect(() => {
    refresh();
    if (intervalSec <= 0) return;
    const id = setInterval(refresh, intervalSec * 1000);
    return () => clearInterval(id);
  }, [intervalSec, refresh]);

  return { data, errors, isRefreshing, lastUpdatedAt, refresh };
}
