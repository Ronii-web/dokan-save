import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SqliteEngine } from '../db/sqliteEngine';
import { WarehouseRepository } from '../db/repository';
import { ensureStarterDefaults, seedDemoWarehouseData } from '../db/seed';
import { getTranslations, type Translations } from '../i18n/translations';
import type {
  AppLanguage,
  BackupHistoryRow,
  CustomFieldDefinition,
  Item,
  MovementType,
  Party,
  RackBin,
  StockHealthStatus,
  StockMovement,
  Topic,
  UnitDef,
  WarehouseProfile,
  WarehouseSettings,
} from '../types/warehouse';
import {
  getCurrentCloudUser,
  shouldRunDailyBackup,
  uploadDailyCloudBackup,
} from '../services/supabaseBackup';

export type NavTab =
  | 'dashboard'
  | 'items'
  | 'movements'
  | 'parties'
  | 'analytics'
  | 'customize'
  | 'settings';

export interface MovementModalState {
  open: boolean;
  type: Exclude<MovementType, 'reversal'>;
  preselectedItemId?: string;
}

interface WarehouseContextValue {
  ready: boolean;
  initError: string | null;
  repo: WarehouseRepository | null;
  version: number;
  refresh: () => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  itemHealthFilter: StockHealthStatus | 'all';
  setItemHealthFilter: (status: StockHealthStatus | 'all') => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: Translations;
  profile: WarehouseProfile | null;
  settings: WarehouseSettings | null;
  topics: Topic[];
  units: UnitDef[];
  racks: RackBin[];
  customFields: CustomFieldDefinition[];
  items: Item[];
  parties: Party[];
  movements: StockMovement[];
  backupHistory: BackupHistoryRow[];
  isOnline: boolean;
  toast: { message: string; kind: 'ok' | 'error' } | null;
  showToast: (message: string, kind?: 'ok' | 'error') => void;
  movementModal: MovementModalState;
  openMovementModal: (type: Exclude<MovementType, 'reversal'>, preselectedItemId?: string) => void;
  closeMovementModal: () => void;
  loadDemoData: () => void;
  resetAllData: () => Promise<void>;
  recoveryPassphrase: string;
  setRecoveryPassphrase: (pass: string) => void;
}

const WarehouseContext = createContext<WarehouseContextValue | null>(null);

const PASSPHRASE_SESSION_KEY = 'dokan_save_session_pass';

export const WarehouseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const repoRef = useRef<WarehouseRepository | null>(null);
  const [version, setVersion] = useState(0);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [itemHealthFilter, setItemHealthFilter] = useState<StockHealthStatus | 'all'>('all');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'error' } | null>(null);
  const [movementModal, setMovementModal] = useState<MovementModalState>({
    open: false,
    type: 'stock_in',
  });
  const [recoveryPassphrase, setRecoveryPassphraseState] = useState<string>(() => {
    try {
      return sessionStorage.getItem(PASSPHRASE_SESSION_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const setRecoveryPassphrase = useCallback((pass: string) => {
    setRecoveryPassphraseState(pass);
    try {
      if (pass) sessionStorage.setItem(PASSPHRASE_SESSION_KEY, pass);
      else sessionStorage.removeItem(PASSPHRASE_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const showToast = useCallback((message: string, kind: 'ok' | 'error' = 'ok') => {
    setToast({ message, kind });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  }, []);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const engine = await SqliteEngine.create({ persist: true });
        ensureStarterDefaults(engine);
        await engine.persistNow();
        if (!active) {
          engine.close();
          return;
        }
        repoRef.current = new WarehouseRepository(engine);
        setReady(true);
        setVersion((v) => v + 1);
      } catch (err) {
        if (!active) return;
        setInitError(err instanceof Error ? err.message : 'Failed to initialize local SQLite database.');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Automatic daily cloud backup check when online and user has an active session + passphrase
  useEffect(() => {
    if (!ready || !isOnline || !recoveryPassphrase) return;
    const repo = repoRef.current;
    if (!repo) return;
    const settings = repo.getSettings();
    if (!settings.dailyBackupEnabled) return;

    let cancelled = false;
    const maybeBackup = async () => {
      try {
        const user = await getCurrentCloudUser();
        if (!user || cancelled) return;
        const lastOk = repo.listBackupHistory(20).find((b) => b.source === 'cloud' && b.status === 'ok');
        if (shouldRunDailyBackup(lastOk?.createdAt ?? null)) {
          await uploadDailyCloudBackup(repo, recoveryPassphrase);
          if (!cancelled) {
            refresh();
            showToast('Daily encrypted cloud backup completed');
          }
        }
      } catch {
        // silent background retry next cycle
      }
    };

    void maybeBackup();
    const timer = window.setInterval(() => {
      void maybeBackup();
    }, 4 * 60 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [ready, isOnline, recoveryPassphrase, refresh, showToast]);

  const snapshot = useMemo(() => {
    const repo = repoRef.current;
    if (!ready || !repo) {
      return {
        profile: null,
        settings: null,
        topics: [] as Topic[],
        units: [] as UnitDef[],
        racks: [] as RackBin[],
        customFields: [] as CustomFieldDefinition[],
        items: [] as Item[],
        parties: [] as Party[],
        movements: [] as StockMovement[],
        backupHistory: [] as BackupHistoryRow[],
      };
    }
    void version;
    return {
      profile: repo.getProfile(),
      settings: repo.getSettings(),
      topics: repo.listTopics(false),
      units: repo.listUnits(false),
      racks: repo.listRacks(false),
      customFields: repo.listCustomFields(undefined, false),
      items: repo.listItems(false),
      parties: repo.listParties(undefined, false),
      movements: repo.listMovements({ limit: 250 }),
      backupHistory: repo.listBackupHistory(20),
    };
  }, [ready, version]);

  const language: AppLanguage = snapshot.profile?.defaultLanguage ?? 'en';
  const t = useMemo(() => getTranslations(language), [language]);

  const setLanguage = useCallback(
    (lang: AppLanguage) => {
      const repo = repoRef.current;
      if (!repo) return;
      repo.updateProfile({ defaultLanguage: lang });
      refresh();
    },
    [refresh],
  );

  const openMovementModal = useCallback(
    (type: Exclude<MovementType, 'reversal'>, preselectedItemId?: string) => {
      setMovementModal({ open: true, type, preselectedItemId });
    },
    [],
  );

  const closeMovementModal = useCallback(() => {
    setMovementModal((prev) => ({ ...prev, open: false, preselectedItemId: undefined }));
  }, []);

  const loadDemoData = useCallback(() => {
    const repo = repoRef.current;
    if (!repo) return;
    seedDemoWarehouseData(repo);
    refresh();
    showToast('Demo shop & warehouse data loaded!');
  }, [refresh, showToast]);

  const resetAllData = useCallback(async () => {
    const repo = repoRef.current;
    if (!repo) return;
    await repo.engine.resetDatabase();
    ensureStarterDefaults(repo.engine);
    await repo.engine.persistNow();
    refresh();
    showToast('All local data reset to fresh defaults');
  }, [refresh, showToast]);

  const value: WarehouseContextValue = {
    ready,
    initError,
    repo: repoRef.current,
    version,
    refresh,
    activeTab,
    setActiveTab,
    globalSearch,
    setGlobalSearch,
    itemHealthFilter,
    setItemHealthFilter,
    language,
    setLanguage,
    t,
    ...snapshot,
    isOnline,
    toast,
    showToast,
    movementModal,
    openMovementModal,
    closeMovementModal,
    loadDemoData,
    resetAllData,
    recoveryPassphrase,
    setRecoveryPassphrase,
  };

  return <WarehouseContext.Provider value={value}>{children}</WarehouseContext.Provider>;
};

export function useWarehouse(): WarehouseContextValue {
  const ctx = useContext(WarehouseContext);
  if (!ctx) throw new Error('useWarehouse must be used inside WarehouseProvider');
  return ctx;
}
