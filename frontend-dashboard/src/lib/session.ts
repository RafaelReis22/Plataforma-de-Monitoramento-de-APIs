import { UserProfile } from '../types/telemetry';

export interface Session {
  token: string;
  user: UserProfile;
}

interface LoginResponse {
  token: string;
  username: string;
  role: string;
  tenantId: string;
}

const STORAGE_KEY = 'pulse-ops.session';

/** Lê a sessão salva na aba atual. Storage pode lançar (modo privado, iframe sandbox). */
export function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (typeof parsed.token !== 'string' || !parsed.user) return null;
    return parsed as Session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Sem storage a sessão vale só enquanto a página estiver aberta.
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // nada a limpar
  }
}

/** POST /api/v1/auth/login. Lança Error com a mensagem do backend quando falha. */
export async function login(username: string, password: string): Promise<Session> {
  let res: Response;
  try {
    res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Verifique se o dashboard-service está rodando.');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null) as { erro?: string } | null;
    throw new Error(body?.erro ?? 'Usuário ou senha inválidos.');
  }

  const data = await res.json() as LoginResponse;
  return {
    token: data.token,
    user: {
      username: data.username,
      role: data.role,
      tenantId: data.tenantId,
      email: `${data.username}@monitoring-platform.io`,
      organization: 'Enterprise Telemetry Corp'
    }
  };
}
