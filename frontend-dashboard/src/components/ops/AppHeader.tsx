import React from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { UserProfile } from '../../types/telemetry';

export const TABS = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'traces', label: 'Traces' },
  { id: 'service-map', label: 'Mapa' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'jvm', label: 'JVM' },
  { id: 'alerts', label: 'Alertas' },
  { id: 'synthetic', label: 'Sintéticos' },
  { id: 'api-keys', label: 'Chaves' },
  { id: 'design-system', label: 'Design system' }
] as const;

export type TabId = (typeof TABS)[number]['id'];

const REFRESH_OPTIONS = [
  { value: 5, label: 'A cada 5 s' },
  { value: 10, label: 'A cada 10 s' },
  { value: 30, label: 'A cada 30 s' },
  { value: 0, label: 'Pausado' }
];

interface AppHeaderProps {
  activeTab: TabId;
  onNavigate: (tab: TabId) => void;
  autoRefreshSec: number;
  onAutoRefreshChange: (sec: number) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  user: UserProfile;
  onLogout: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  onNavigate,
  autoRefreshSec,
  onAutoRefreshChange,
  isRefreshing,
  onRefresh,
  user,
  onLogout
}) => (
  <header className="ops-header">
    <div className="ops-brand">
      <span className="ops-brand-mark" aria-hidden="true" />
      PULSE/OPS
    </div>

    <nav className="ops-tabs" aria-label="Seções">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className="ops-tab"
          aria-current={activeTab === tab.id ? 'page' : undefined}
          onClick={() => onNavigate(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>

    <div className="ops-header-tools">
      <label htmlFor="auto-refresh" className="ops-sr-only">Atualização automática</label>
      <select
        id="auto-refresh"
        className="ops-select ops-hide-sm"
        value={autoRefreshSec}
        onChange={(e) => onAutoRefreshChange(Number(e.target.value))}
      >
        {REFRESH_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <button
        type="button"
        className="ops-icon-btn"
        aria-label="Atualizar agora"
        onClick={onRefresh}
        disabled={isRefreshing}
      >
        <RefreshCw size={16} aria-hidden="true" className={isRefreshing ? 'ops-spin' : undefined} />
      </button>
      <span className="ops-user ops-hide-sm">
        <strong>{user.username}</strong> {user.role}
      </span>
      <button type="button" className="ops-icon-btn" aria-label="Sair" title="Sair" onClick={onLogout}>
        <LogOut size={16} aria-hidden="true" />
      </button>
    </div>
  </header>
);
