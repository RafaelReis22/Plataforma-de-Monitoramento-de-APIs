const intFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const decFmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

export const formatInt = (n: number): string => intFmt.format(n);
export const formatDecimal = (n: number): string => decFmt.format(n);
export const formatPercent = (n: number): string => `${decFmt.format(n)}%`;

/** Converte "2026-09-14 16:02:10" (formato do backend) em Date local. */
export function parseBackendDate(value: string): Date | null {
  const d = new Date(value.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "há 5 min", "há 3 h", "há 2 dias" — para datas no passado. */
export function formatRelative(date: Date, now: Date = new Date()): string {
  const diffMin = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `há ${diffH} h`;
  const diffD = Math.round(diffH / 24);
  return `há ${diffD} ${diffD === 1 ? 'dia' : 'dias'}`;
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
