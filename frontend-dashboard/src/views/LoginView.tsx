import React, { useState } from 'react';
import { login, saveSession, Session } from '../lib/session';

interface LoginViewProps {
  onLogin: (session: Session) => void;
}

// Padrão decorativo fixo (o = ok, s = lento, e = erro), no estilo do mapa de saúde.
const DECO_ROWS = [
  'oooooooooooooooooooooooooooooooooooooooo',
  'ooooooooooooooooooosssoooooooooooooooooo',
  'oooooooooooooooooooooooooooooooooooooooo',
  'ooooooooooooooooooooooooooeooooooooooooo'
];
const DECO_CLASS: Record<string, string> = { o: 'ops-cell--ok', s: 'ops-cell--slow', e: 'ops-cell--error' };

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login(username.trim(), password);
      saveSession(session);
      onLogin(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar.');
      setLoading(false);
    }
  };

  return (
    <div className="ops-login">
      <section className="ops-login-hero" aria-label="Sobre a plataforma">
        <div className="ops-brand">
          <span className="ops-brand-mark" aria-hidden="true" />
          PULSE/OPS
        </div>
        <div className="ops-stack">
          <span className="ops-eyebrow">Observabilidade de APIs</span>
          <h1 className="ops-login-title">Saiba o que quebrou antes do cliente perceber.</h1>
          <p className="ops-hint">Latência, erros, traces e alertas de todos os serviços num só lugar.</p>
          <div className="ops-stack" aria-hidden="true">
            {DECO_ROWS.map((row, r) => (
              <div key={r} className="ops-deco-grid">
                {row.split('').map((c, i) => <span key={i} className={DECO_CLASS[c]} />)}
              </div>
            ))}
          </div>
        </div>
        <span className="ops-hint">Ambiente de demonstração · dashboard-service</span>
      </section>

      <main className="ops-login-main">
        <form className="ops-login-form" onSubmit={handleSubmit}>
          <div>
            <h2 className="ops-h1">Entrar</h2>
            <p className="ops-hint">Use sua conta da plataforma.</p>
          </div>

          {error && <div className="ops-banner" role="alert">{error}</div>}

          <div className="ops-field">
            <label htmlFor="login-user" className="ops-label">Usuário</label>
            <input
              id="login-user"
              className="ops-input"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="ops-field">
            <label htmlFor="login-pass" className="ops-label">Senha</label>
            <input
              id="login-pass"
              className="ops-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="ops-btn ops-btn--primary" disabled={loading}>
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </main>
    </div>
  );
};
