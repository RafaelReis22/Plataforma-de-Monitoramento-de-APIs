import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { ApiKey } from '../types/telemetry';
import { ErrorPanel, LoadingPanel } from '../components/ops/StatePanel';
import { PageHeader } from '../components/ops/Primitives';

type Sdk = 'spring' | 'express' | 'fastapi';

const SDK_LABEL: Record<Sdk, string> = { spring: 'Spring Boot', express: 'Node.js (Express)', fastapi: 'Python (FastAPI)' };
const PLACEHOLDER_KEY = 'ak_demo_prod_EXAMPLE...';
const ENDPOINT = '/api/v1/auth/api-keys';

function snippetFor(sdk: Sdk, key: string): string {
  if (sdk === 'spring') {
    return `// Registrar o interceptor de métricas no Spring Boot
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Autowired
    private HttpMetricsInterceptor metricsInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(metricsInterceptor)
                .addPathPatterns("/api/**");
    }
}

// Cabeçalho de autenticação da telemetria:
// X-API-KEY: ${key}`;
  }
  if (sdk === 'express') {
    return `// Middleware Express
const TELEMETRY_KEY = '${key}';

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    fetch('http://localhost:8085/api/v1/telemetry/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': TELEMETRY_KEY },
      body: JSON.stringify({
        path: req.path,
        method: req.method,
        statusCode: res.statusCode,
        durationMs: Date.now() - start
      })
    }).catch(() => {});
  });
  next();
});`;
  }
  return `# Middleware FastAPI
import time, requests
from fastapi import FastAPI, Request

app = FastAPI()
TELEMETRY_KEY = "${key}"

@app.middleware("http")
async def monitor_telemetry(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    try:
        requests.post("http://localhost:8085/api/v1/telemetry/ingest", json={
            "path": request.url.path,
            "method": request.method,
            "statusCode": response.status_code,
            "durationMs": (time.time() - start) * 1000
        }, headers={"X-API-KEY": TELEMETRY_KEY}, timeout=0.5)
    except requests.RequestException:
        pass
    return response`;
}

export const ApiKeysView: React.FC = () => {
  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [sdk, setSdk] = useState<Sdk>('spring');

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const res = await fetch(ENDPOINT);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setKeys(await res.json());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Falha desconhecida');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    setCreateError('');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = (await res.json()) as ApiKey;
      setKeys((prev) => [...(prev ?? []), created]);
      setNewName('');
    } catch (err) {
      setCreateError(`Não foi possível gerar a chave (${err instanceof Error ? err.message : 'erro'}).`);
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied((c) => (c === value ? null : c)), 2000);
    } catch {
      // Sem permissão de clipboard: o valor continua visível para copiar à mão.
    }
  };

  return (
    <div className="ops-page">
      <PageHeader
        eyebrow="Chaves de API"
        title="Conecte uma aplicação à plataforma."
        description="Gere uma chave para cada aplicação e envie a telemetria com o cabeçalho X-API-KEY."
      />

      <div className="ops-layout">
        <div className="ops-main ops-stack">
          <h2 className="ops-h2">Chaves cadastradas</h2>
          {keys === null && !loadError && <LoadingPanel label="Carregando chaves" rows={2} />}
          {loadError && <ErrorPanel title="Não foi possível carregar as chaves." detail={`Detalhe: ${loadError}`} onRetry={load} />}
          {keys && (keys.length === 0 ? (
            <p className="ops-hint">Nenhuma chave cadastrada ainda.</p>
          ) : (
            <div className="ops-table-wrap">
              <table className="ops-table">
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Chave</th>
                    <th scope="col">Criada em</th>
                    <th scope="col"><span className="ops-sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((k) => (
                    <tr key={k.apiKey}>
                      <td className="ops-cell-title">{k.name}</td>
                      <td><code className="ops-code-inline">{k.apiKey}</code></td>
                      <td className="ops-cell-sub">{k.createdAt}</td>
                      <td>
                        <button
                          type="button"
                          className="ops-btn ops-btn--outline ops-btn--sm"
                          onClick={() => handleCopy(k.apiKey)}
                          aria-label={`Copiar chave ${k.name}`}
                        >
                          {copied === k.apiKey ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                          {copied === k.apiKey ? 'Copiada' : 'Copiar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        <aside className="ops-aside">
          <form className="ops-form" onSubmit={handleCreate} aria-labelledby="new-key-title">
            <h2 id="new-key-title" className="ops-h2">Nova chave</h2>
            <div className="ops-field">
              <label htmlFor="key-name" className="ops-label">Nome da aplicação</label>
              <input
                id="key-name"
                className="ops-input"
                placeholder="Ex.: checkout-service produção"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
            </div>
            {createError && <div className="ops-banner" role="alert">{createError}</div>}
            <button type="submit" className="ops-btn ops-btn--primary" disabled={creating || !newName.trim()}>
              {creating ? 'Gerando…' : 'Gerar chave'}
            </button>
          </form>
        </aside>
      </div>

      <section className="ops-stack" aria-labelledby="sdk-title">
        <div className="ops-section-head">
          <h2 id="sdk-title" className="ops-h2">Instrumentação rápida</h2>
          <div className="ops-toolbar" role="group" aria-label="Linguagem">
            {(Object.keys(SDK_LABEL) as Sdk[]).map((s) => (
              <button key={s} type="button" className="ops-chip" aria-pressed={sdk === s} onClick={() => setSdk(s)}>
                {SDK_LABEL[s]}
              </button>
            ))}
          </div>
        </div>
        <pre className="code-box">{snippetFor(sdk, keys?.[0]?.apiKey ?? PLACEHOLDER_KEY)}</pre>
      </section>
    </div>
  );
};
