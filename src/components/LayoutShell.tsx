import React, { useEffect, useRef } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Cloud,
  CloudOff,
  History,
  LayoutDashboard,
  Package,
  Search,
  Settings,
  SlidersHorizontal,
  Users,
  Warehouse,
} from 'lucide-react';
import { useWarehouse, type NavTab } from '../store/WarehouseContext';
import type { AppLanguage } from '../types/warehouse';

export const LayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeTab,
    setActiveTab,
    t,
    profile,
    globalSearch,
    setGlobalSearch,
    language,
    setLanguage,
    openMovementModal,
    isOnline,
    backupHistory,
    toast,
  } = useWarehouse();

  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'i') {
        e.preventDefault();
        openMovementModal('stock_in');
      } else if (key === 'o') {
        e.preventDefault();
        openMovementModal('stock_out');
      } else if (key === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (key === 'b') {
        e.preventDefault();
        setActiveTab('settings');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openMovementModal, setActiveTab]);

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t.navDashboard, icon: <LayoutDashboard className="h-4.5 w-4.5" /> },
    { id: 'items', label: t.navItems, icon: <Package className="h-4.5 w-4.5" /> },
    { id: 'movements', label: t.navMovements, icon: <History className="h-4.5 w-4.5" /> },
    { id: 'parties', label: t.navParties, icon: <Users className="h-4.5 w-4.5" /> },
    { id: 'analytics', label: t.navAnalytics, icon: <BarChart3 className="h-4.5 w-4.5" /> },
    { id: 'customize', label: t.navCustomize, icon: <SlidersHorizontal className="h-4.5 w-4.5" /> },
    { id: 'settings', label: t.navSettings, icon: <Settings className="h-4.5 w-4.5" /> },
  ];

  const lastOkBackup = backupHistory.find((b) => b.status === 'ok');
  const backupAgeHours = lastOkBackup ? (Date.now() - lastOkBackup.createdAt) / 3600000 : null;
  const backupFresh = backupAgeHours !== null && backupAgeHours < 24;

  const langs: Array<{ code: AppLanguage; label: string }> = [
    { code: 'en', label: 'EN' },
    { code: 'bn', label: 'বাংলা' },
    { code: 'hi', label: 'हिन्दी' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Warehouse className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-base font-extrabold tracking-tight text-slate-900">
              {t.appName}
            </div>
            <div className="truncate text-xs text-slate-500">{profile?.name || t.tagline}</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-teal-50 text-teal-800 shadow-sm ring-1 ring-teal-200/70'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className={active ? 'text-teal-700' : 'text-slate-400'}>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
              backupFresh
                ? 'bg-emerald-50 text-emerald-800'
                : isOnline
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {isOnline ? (
              <Cloud className="h-4 w-4 shrink-0" />
            ) : (
              <CloudOff className="h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="truncate font-semibold">
                {backupFresh ? t.backedUp : isOnline ? t.backupPending : t.offlineReady}
              </div>
              <div className="truncate opacity-80">
                {lastOkBackup
                  ? new Date(lastOkBackup.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                    })
                  : 'SQLite local'}
              </div>
            </div>
          </button>
          <div className="mt-2 px-1 text-[11px] text-slate-400">
            Shortcuts: Ctrl+I · Ctrl+O · Ctrl+K · Ctrl+B
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] backdrop-blur md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white md:hidden">
              <Warehouse className="h-4 w-4" />
            </div>
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchRef}
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeTab !== 'items' && e.target.value.trim().length > 0) {
                    setActiveTab('items');
                  }
                }}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden rounded-xl border border-slate-200 bg-slate-50 p-0.5 sm:flex">
              {langs.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    language === l.code
                      ? 'bg-white text-teal-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openMovementModal('stock_in')}
              className="inline-flex h-10 min-w-[40px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 sm:text-sm"
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t.stockIn}</span>
            </button>
            <button
              type="button"
              onClick={() => openMovementModal('stock_out')}
              className="inline-flex h-10 min-w-[40px] items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 sm:text-sm"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span className="hidden sm:inline">{t.stockOut}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] pt-5 md:px-6 md:pb-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around border-t border-slate-200 bg-white px-1 pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))] pt-1.5 shadow-lg md:hidden">
        {navItems.slice(0, 5).concat([navItems[6]]).map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-[48px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold ${
                active ? 'text-teal-700' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span className="max-w-[58px] truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toast ? (
        <div
          className={`fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-lg md:bottom-6 ${
            toast.kind === 'error' ? 'bg-rose-600' : 'bg-slate-900'
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
};
