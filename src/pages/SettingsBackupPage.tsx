import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Download,
  HardDriveDownload,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import type { AppLanguage } from '../types/warehouse';
import { createEncryptedBackup, decryptAndVerifyBackup } from '../services/cryptoBackup';
import { triggerFileDownload } from '../services/exporters';
import {
  type CloudBackupRecord,
  getCurrentCloudUser,
  getSavedSupabaseConfig,
  getSupabaseClient,
  listCloudBackups,
  restoreCloudBackup,
  saveSupabaseConfig,
  uploadDailyCloudBackup,
} from '../services/supabaseBackup';

export const SettingsBackupPage: React.FC = () => {
  const {
    repo,
    profile,
    settings,
    language,
    setLanguage,
    backupHistory,
    refresh,
    showToast,
    loadDemoData,
    resetAllData,
    recoveryPassphrase,
    setRecoveryPassphrase,
    t,
  } = useWarehouse();

  const [shopName, setShopName] = useState(profile?.name ?? '');
  const [ownerName, setOwnerName] = useState(profile?.ownerName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');

  // Supabase config & auth
  const initialCfg = getSavedSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(initialCfg?.url ?? '');
  const [sbKey, setSbKey] = useState(initialCfg?.anonKey ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cloudEmail, setCloudEmail] = useState<string | null>(null);
  const [cloudList, setCloudList] = useState<CloudBackupRecord[]>([]);
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setShopName(profile?.name ?? '');
    setOwnerName(profile?.ownerName ?? '');
    setPhone(profile?.phone ?? '');
    setAddress(profile?.address ?? '');
  }, [profile]);

  const refreshCloud = async () => {
    try {
      const user = await getCurrentCloudUser();
      setCloudEmail(user?.email ?? null);
      if (user) {
        const list = await listCloudBackups();
        setCloudList(list);
      } else {
        setCloudList([]);
      }
    } catch {
      setCloudList([]);
    }
  };

  useEffect(() => {
    void refreshCloud();
  }, []);

  if (!repo || !profile || !settings) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    repo.updateProfile({ name: shopName, ownerName, phone, address });
    refresh();
    showToast('Shop / warehouse profile saved');
  };

  const handleOfflineExport = async () => {
    if (!recoveryPassphrase || recoveryPassphrase.trim().length < 4) {
      showToast('Enter a recovery passphrase (min 4 chars) first', 'error');
      return;
    }
    setBusy(true);
    try {
      const counts = repo.getSummaryCounts();
      const dbBytes = repo.engine.exportBytes();
      const { payload, manifest } = await createEncryptedBackup(dbBytes, recoveryPassphrase, {
        warehouseId: profile.id,
        warehouseName: profile.name,
        itemCount: counts.items,
        movementCount: counts.movements,
        createdAt: Date.now(),
        osPlatform: navigator.platform || 'web',
      });
      const filename = `dokan-save-${new Date().toISOString().slice(0, 10)}.dsbak`;
      triggerFileDownload(
        filename,
        new Uint8Array(payload),
        'application/octet-stream',
      );
      repo.recordBackupLog({
        storagePath: filename,
        sha256Hash: manifest.sha256,
        sizeBytes: payload.byteLength,
        itemCount: counts.items,
        movementCount: counts.movements,
        source: 'local_file',
        status: 'ok',
        errorMessage: null,
      });
      refresh();
      showToast(`Exported encrypted backup: ${filename}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOfflineRestoreFile = async (file: File) => {
    if (!recoveryPassphrase || recoveryPassphrase.trim().length < 4) {
      showToast('Enter the recovery passphrase used for this backup first', 'error');
      return;
    }
    setBusy(true);
    try {
      const payload = new Uint8Array(await file.arrayBuffer());
      const { dbBytes, manifest } = await decryptAndVerifyBackup(payload, recoveryPassphrase);
      await repo.engine.replaceDatabase(dbBytes);
      refresh();
      showToast(`Restored ${manifest.warehouseName} (${manifest.itemCount} items)!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Restore failed', 'error');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCloudAuth = async (mode: 'signin' | 'signup') => {
    const client = getSupabaseClient();
    if (!client) {
      showToast('Save your Supabase URL and Anon Key first', 'error');
      return;
    }
    setBusy(true);
    try {
      const res =
        mode === 'signin'
          ? await client.auth.signInWithPassword({ email, password })
          : await client.auth.signUp({ email, password });
      if (res.error) throw res.error;
      showToast(mode === 'signin' ? 'Signed in!' : 'Account created! Check email if confirmation is enabled.');
      await refreshCloud();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Auth failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCloudBackupNow = async () => {
    if (!recoveryPassphrase || recoveryPassphrase.trim().length < 4) {
      showToast('Enter your recovery passphrase (min 4 chars) first', 'error');
      return;
    }
    setBusy(true);
    try {
      await uploadDailyCloudBackup(repo, recoveryPassphrase);
      refresh();
      await refreshCloud();
      showToast('Encrypted cloud backup uploaded!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloud backup failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-xl font-extrabold text-slate-900">{t.navSettings}</h1>

      {/* Profile & Language */}
      <section className="card-surface p-5">
        <h2 className="mb-3 text-sm font-bold text-slate-900">{t.settingsProfile}</h2>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Shop / Warehouse Name"
            className="input-field"
          />
          <input
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="Owner Name"
            className="input-field"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="input-field"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Address"
            className="input-field"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span>{t.language}:</span>
              {(['en', 'bn', 'hi'] as AppLanguage[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    language === code
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {code === 'en' ? 'English' : code === 'bn' ? 'বাংলা' : 'हिन्दी'}
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary">
              {t.save}
            </button>
          </div>
        </form>

        <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={settings.allowNegativeStock}
            onChange={(e) => {
              repo.updateSettings({ allowNegativeStock: e.target.checked });
              refresh();
            }}
            className="rounded text-teal-700"
          />
          {t.negativeStockToggle}
        </label>
      </section>

      {/* Recovery Passphrase */}
      <section className="card-surface border-teal-200 bg-teal-50/40 p-5">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-bold text-teal-900">
          <ShieldCheck className="h-4 w-4 text-teal-700" />
          AES-256-GCM Recovery Passphrase
        </h2>
        <p className="mb-3 text-xs text-teal-800/80">
          Your SQLite database is compressed &amp; encrypted on-device before leaving your phone or PC. Remember this passphrase to restore on a new device.
        </p>
        <input
          type="password"
          value={recoveryPassphrase}
          onChange={(e) => setRecoveryPassphrase(e.target.value)}
          placeholder="Enter recovery passphrase (min 4 characters)"
          className="input-field max-w-md"
        />
      </section>

      {/* Offline Encrypted Backup & Restore */}
      <section className="card-surface p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <HardDriveDownload className="h-4 w-4 text-teal-700" />
          {t.offlineBackupTitle}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleOfflineExport()}
            className="btn-primary"
          >
            <Download className="h-4 w-4" />
            {t.downloadBackup}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary"
          >
            <Upload className="h-4 w-4" />
            {t.restoreFile}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".dsbak,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleOfflineRestoreFile(f);
            }}
          />
        </div>
      </section>

      {/* Daily Cloud Backup (Supabase) */}
      <section className="card-surface space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Cloud className="h-4 w-4 text-teal-700" />
            {t.cloudBackupTitle}
          </h2>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={settings.dailyBackupEnabled}
              onChange={(e) => {
                repo.updateSettings({ dailyBackupEnabled: e.target.checked });
                refresh();
              }}
              className="rounded text-teal-700"
            />
            Daily auto-backup
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={sbUrl}
            onChange={(e) => setSbUrl(e.target.value)}
            placeholder="Supabase Project URL"
            className="input-field"
          />
          <input
            type="password"
            value={sbKey}
            onChange={(e) => setSbKey(e.target.value)}
            placeholder="Supabase Anon Key"
            className="input-field"
          />
          <button
            type="button"
            onClick={() => {
              saveSupabaseConfig({ url: sbUrl, anonKey: sbKey });
              showToast('Supabase config saved');
              void refreshCloud();
            }}
            className="btn-secondary"
          >
            Save Cloud Config
          </button>
        </div>

        {cloudEmail ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-emerald-900">
                Signed in as <strong>{cloudEmail}</strong>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCloudBackupNow()}
                  className="btn-primary py-2 text-xs"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  {t.backupNow}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await getSupabaseClient()?.auth.signOut();
                    await refreshCloud();
                    showToast('Signed out');
                  }}
                  className="btn-secondary py-2 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.signOut}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">
                Cloud Snapshots ({cloudList.length})
              </div>
              {cloudList.length === 0 ? (
                <div className="text-xs text-slate-500">No cloud snapshots yet.</div>
              ) : (
                cloudList.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-sm"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {new Date(snap.created_at).toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {snap.item_count} items · {snap.movement_count} movements ·{' '}
                        {Math.round(snap.size_bytes / 1024)} KB · {snap.os_platform || 'device'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (!recoveryPassphrase) {
                          showToast('Enter recovery passphrase first', 'error');
                          return;
                        }
                        setBusy(true);
                        try {
                          await restoreCloudBackup(snap, recoveryPassphrase, repo);
                          refresh();
                          showToast('Cloud backup restored successfully!');
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : 'Restore failed', 'error');
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Account Email"
              className="input-field"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Account Password"
              className="input-field"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCloudAuth('signin')}
              className="btn-primary"
            >
              {t.signIn}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCloudAuth('signup')}
              className="btn-secondary"
            >
              {t.signUp}
            </button>
          </div>
        )}
      </section>

      {/* Local Backup History */}
      <section className="card-surface p-5">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Recent Backup Activity</h2>
        {backupHistory.length === 0 ? (
          <div className="text-xs text-slate-400">No backups recorded yet.</div>
        ) : (
          <div className="space-y-2">
            {backupHistory.slice(0, 8).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-800">{b.storagePath}</span>
                  <span className="ml-2 text-slate-500">
                    {new Date(b.createdAt).toLocaleString('en-IN')} · {Math.round(b.sizeBytes / 1024)} KB
                  </span>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                    b.status === 'ok'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Demo / Reset */}
      <section className="card-surface flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Demo Data &amp; Reset</h2>
          <p className="text-xs text-slate-500">
            Load sample Indian shop/warehouse records or start fresh with an empty SQLite database.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={loadDemoData} className="btn-secondary">
            <Sparkles className="h-4 w-4 text-teal-700" />
            {t.loadDemoData}
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all local data to a clean default database?')) {
                void resetAllData();
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" />
            {t.resetDemo}
          </button>
        </div>
      </section>
    </div>
  );
};
