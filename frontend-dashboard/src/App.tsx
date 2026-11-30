import React, { useState } from 'react';
import { AppHeader, TabId } from './components/ops/AppHeader';
import { ViewErrorBoundary } from './components/ops/ViewErrorBoundary';
import { useTelemetry } from './hooks/useTelemetry';
import { clearSession, loadSession, Session } from './lib/session';
import { OverviewView } from './views/OverviewView';
import { AlertsView } from './views/AlertsView';
import { LoginView } from './views/LoginView';
import { HardwareView } from './views/HardwareView';
import { JvmView } from './views/JvmView';
import { SyntheticView } from './views/SyntheticView';
import { ApiKeysView } from './views/ApiKeysView';
import { TracesLogsView } from './views/TracesLogsView';
import { ServiceMapView } from './views/ServiceMapView';
import { DesignSystemView } from './views/DesignSystemView';

interface DashboardProps {
  session: Session;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ session, onLogout }) => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [autoRefreshSec, setAutoRefreshSec] = useState(5);
  const { data, errors, isRefreshing, lastUpdatedAt, refresh } = useTelemetry(autoRefreshSec);

  return (
    <div className="app-container">
      <AppHeader
        activeTab={activeTab}
        onNavigate={setActiveTab}
        autoRefreshSec={autoRefreshSec}
        onAutoRefreshChange={setAutoRefreshSec}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        user={session.user}
        onLogout={onLogout}
      />

      <main className="main-content">
        <ViewErrorBoundary key={activeTab}>
        {activeTab === 'overview' && (
          <OverviewView
            data={data.apiHealth}
            alerts={data.alerts?.alerts ?? []}
            error={errors.apiHealth}
            lastUpdatedAt={lastUpdatedAt}
            onRetry={refresh}
            onOpenAlerts={() => setActiveTab('alerts')}
          />
        )}
        {activeTab === 'alerts' && (
          <AlertsView
            data={data.alerts}
            error={errors.alerts}
            onRetry={refresh}
            onOpenTraces={() => setActiveTab('traces')}
          />
        )}
        {activeTab === 'hardware' && <HardwareView data={data.hardware} error={errors.hardware} onRetry={refresh} />}
        {activeTab === 'jvm' && <JvmView data={data.jvm} error={errors.jvm} onRetry={refresh} />}
        {activeTab === 'synthetic' && <SyntheticView data={data.synthetic} error={errors.synthetic} onRetry={refresh} />}
        {activeTab === 'api-keys' && <ApiKeysView />}
        {activeTab === 'traces' && <TracesLogsView />}
        {activeTab === 'service-map' && <ServiceMapView />}
        {activeTab === 'design-system' && <DesignSystemView />}
        </ViewErrorBoundary>
      </main>
    </div>
  );
};

export function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());

  if (!session) return <LoginView onLogin={setSession} />;

  return (
    <Dashboard
      session={session}
      onLogout={() => {
        clearSession();
        setSession(null);
      }}
    />
  );
}

export default App;
