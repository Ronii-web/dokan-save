import React from 'react';
import { Warehouse } from 'lucide-react';
import { useWarehouse } from './store/WarehouseContext';
import { LayoutShell } from './components/LayoutShell';
import { QuickMovementModal } from './components/QuickMovementModal';
import { DashboardPage } from './pages/DashboardPage';
import { ItemsPage } from './pages/ItemsPage';
import { MovementsPage } from './pages/MovementsPage';
import { PartiesPage } from './pages/PartiesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CustomizationPage } from './pages/CustomizationPage';
import { SettingsBackupPage } from './pages/SettingsBackupPage';

export const App: React.FC = () => {
  const { ready, initError, activeTab } = useWarehouse();

  if (initError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-rose-700">Failed to open local SQLite database</h1>
          <p className="mt-2 text-sm text-slate-600">{initError}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
        <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-teal-700 text-white shadow-md">
          <Warehouse className="h-6 w-6" />
        </div>
        <div className="text-sm font-semibold text-slate-600">Opening offline SQLite engine...</div>
      </div>
    );
  }

  return (
    <LayoutShell>
      {activeTab === 'dashboard' ? <DashboardPage /> : null}
      {activeTab === 'items' ? <ItemsPage /> : null}
      {activeTab === 'movements' ? <MovementsPage /> : null}
      {activeTab === 'parties' ? <PartiesPage /> : null}
      {activeTab === 'analytics' ? <AnalyticsPage /> : null}
      {activeTab === 'customize' ? <CustomizationPage /> : null}
      {activeTab === 'settings' ? <SettingsBackupPage /> : null}
      <QuickMovementModal />
    </LayoutShell>
  );
};
