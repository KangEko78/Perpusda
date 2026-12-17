import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { StudioDatabase } from '../types/studio.ts';
import {
  DEFAULT_GOOGLE_SHEET_ID,
  extractSpreadsheetId,
  getCachedSheetsAccessToken,
  getSpreadsheetOverview,
  loadStudioDataFromSheet,
  signInWithGoogleForSheets,
  signOutGoogleSheets,
  subscribeGoogleAuth,
  syncStudioDatabaseToSheet,
  type SpreadsheetOverview,
} from '../lib/googleSheets.ts';

interface GoogleSheetsSyncPanelProps {
  db: StudioDatabase;
  onRefresh: () => void;
  sheetId?: string;
  onSheetIdChange?: (nextId: string) => void;
  onTokenChange?: (token: string | null) => void;
}

export const GoogleSheetsSyncPanel: React.FC<GoogleSheetsSyncPanelProps> = ({
  db,
  onRefresh,
  sheetId,
  onSheetIdChange,
  onTokenChange,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getCachedSheetsAccessToken());
  const [internalSheetId, setInternalSheetId] = useState<string>(DEFAULT_GOOGLE_SHEET_ID);
  const sheetIdInput = sheetId !== undefined ? sheetId : internalSheetId;
  const setSheetIdInput = (nextVal: string) => {
    if (onSheetIdChange) onSheetIdChange(nextVal);
    else setInternalSheetId(nextVal);
  };
  const [overview, setOverview] = useState<SpreadsheetOverview | null>(null);
  const [busyAction, setBusyAction] = useState<'auth' | 'load' | 'prepare_sync' | 'sync' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);

  const syncTokenState = (nextToken: string | null) => {
    setAccessToken(nextToken);
    onTokenChange?.(nextToken);
  };

  useEffect(() => {
    const unsub = subscribeGoogleAuth((nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        syncTokenState(null);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cleanSheetId = extractSpreadsheetId(sheetIdInput) || DEFAULT_GOOGLE_SHEET_ID;
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanSheetId)}/edit`;

  const ensureToken = async (): Promise<string> => {
    const existing = accessToken || getCachedSheetsAccessToken();
    if (existing) {
      if (!accessToken) syncTokenState(existing);
      return existing;
    }
    const { user: signedUser, accessToken: freshToken } = await signInWithGoogleForSheets();
    setUser(signedUser);
    syncTokenState(freshToken);
    return freshToken;
  };

  const handleSignIn = async () => {
    setBusyAction('auth');
    setFeedback(null);
    try {
      const { user: signedUser, accessToken: freshToken } = await signInWithGoogleForSheets();
      setUser(signedUser);
      syncTokenState(freshToken);

      try {
        const meta = await getSpreadsheetOverview(cleanSheetId, freshToken);
        setOverview(meta);
        setFeedback({
          type: 'success',
          text: `Terhubung ke Google Sheets "${meta.title}" (${meta.sheetNames.length} tab ditemukan).`,
        });
      } catch (metaErr) {
        setFeedback({
          type: 'error',
          text: metaErr instanceof Error ? metaErr.message : 'Berhasil masuk, tetapi spreadsheet belum dapat dibaca.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal masuk dengan Google.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleSheets();
    syncTokenState(null);
    setOverview(null);
    setFeedback(null);
  };

  const handleLoadFromSheet = async () => {
    setBusyAction('load');
    setFeedback(null);
    try {
      const token = await ensureToken();
      const summary = await loadStudioDataFromSheet(cleanSheetId, token);
      setOverview({
        spreadsheetId: summary.spreadsheetId,
        title: summary.title,
        sheetNames: summary.sheetNames,
      });

      const hasAnyData = Object.keys(summary.importedDb).length > 0;
      if (!hasAnyData) {
        setFeedback({
          type: 'success',
          text: `Spreadsheet "${summary.title}" terbaca (${summary.sheetNames.join(', ') || 'belum ada tab'}), belum ada baris data siswa yang dapat diimpor. Gunakan "Sinkronkan ke Google Sheets" untuk menyiapkan 6 tab studio.`,
        });
        return;
      }

      const res = await fetch('/api/studio/import-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importedDb: summary.importedDb }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menyimpan data impor ke studio.');
      }

      onRefresh();
      const parts: string[] = [];
      if (summary.counts.peserta > 0) parts.push(`${summary.counts.peserta} peserta`);
      if (summary.counts.diagnosis > 0) parts.push(`${summary.counts.diagnosis} diagnosis`);
      if (summary.counts.karakter > 0) parts.push(`${summary.counts.karakter} karakter`);
      if (summary.counts.storyboard > 0) parts.push(`${summary.counts.storyboard} storyboard`);
      if (summary.counts.evaluasi > 0) parts.push(`${summary.counts.evaluasi} evaluasi`);

      setFeedback({
        type: 'success',
        text: `Berhasil memuat dari "${summary.title}": ${parts.join(', ')}.`,
      });
    } catch (err) {
      if (err instanceof Error && err.message.includes('Sign in with Google')) {
        syncTokenState(null);
      }
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal membaca Google Sheets.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenSyncConfirmation = async () => {
    setBusyAction('prepare_sync');
    setFeedback(null);
    try {
      const token = await ensureToken();
      const meta = await getSpreadsheetOverview(cleanSheetId, token);
      setOverview(meta);
      setConfirmSyncOpen(true);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Sign in with Google')) {
        syncTokenState(null);
      }
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memeriksa metadata spreadsheet.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmedSync = async () => {
    setBusyAction('sync');
    setFeedback(null);
    try {
      const token = await ensureToken();
      const result = await syncStudioDatabaseToSheet(cleanSheetId, db, token);
      const createdNote =
        result.createdTabs.length > 0 ? ` Tab baru dibuat: ${result.createdTabs.join(', ')}.` : '';
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              title: result.title,
              sheetNames: Array.from(new Set([...prev.sheetNames, ...result.createdTabs])),
            }
          : prev
      );
      setConfirmSyncOpen(false);
      setFeedback({
        type: 'success',
        text: `Sinkronisasi selesai ke "${result.title}" (${result.updatedRowsTotal} baris data diperbarui pada 6 sheet).${createdNote}`,
      });
    } catch (err) {
      if (err instanceof Error && err.message.includes('Sign in with Google')) {
        syncTokenState(null);
      }
      setConfirmSyncOpen(false);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyinkronkan data ke Google Sheets.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const targetTabs = [
    { name: 'PESERTA', count: db.PESERTA.length },
    { name: 'DIAGNOSIS_AWAL', count: db.DIAGNOSIS_AWAL.length },
    { name: 'KARAKTER_AI', count: db.KARAKTER_AI.length },
    { name: 'STORYBOARD', count: db.STORYBOARD.length },
    { name: 'PROGRES_BELAJAR', count: db.PROGRES_BELAJAR.length },
    { name: 'EVALUASI_AKHIR', count: db.EVALUASI_AKHIR.length },
  ];

  const missingTabs = overview
    ? targetTabs.map((t) => t.name).filter((name) => !overview.sheetNames.includes(name))
    : [];

  return (
    <>
      <div className="bg-[#0F172A]/90 border border-emerald-400/25 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Integrasi Langsung Google Sheets</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Sinkronisasi Database Studio ke Google Sheets
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Hubungkan akun Google Anda untuk membaca daftar peserta atau menyinkronkan seluruh 6
              tabel studio secara langsung ke spreadsheet target.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!user || !accessToken ? (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={busyAction === 'auth'}
                className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white text-[#1F1F1F] border border-[#747775]/40 text-xs sm:text-sm font-semibold shadow-sm hover:bg-slate-100 disabled:opacity-60 cursor-pointer transition-colors"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{busyAction === 'auth' ? 'Menghubungkan...' : 'Sign in with Google'}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{user.email || user.displayName || 'Akun Google Terhubung'}</span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Spreadsheet ID & Action Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-6 space-y-1.5">
            <label htmlFor="targetSheetId" className="block text-xs font-semibold text-slate-300">
              ID / URL Google Spreadsheet Target
            </label>
            <input
              id="targetSheetId"
              type="text"
              value={sheetIdInput}
              onChange={(e) => setSheetIdInput(e.target.value)}
              placeholder={DEFAULT_GOOGLE_SHEET_ID}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B14] border border-white/15 text-xs sm:text-sm font-mono text-sky-200 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadFromSheet}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-200 text-xs sm:text-sm font-semibold hover:bg-sky-500/25 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <CloudDownload className="w-4 h-4" />
              <span>{busyAction === 'load' ? 'Memuat...' : 'Muat Data dari Sheet'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenSyncConfirmation}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-emerald-300 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {busyAction === 'prepare_sync' || busyAction === 'sync'
                  ? 'Menyinkronkan...'
                  : 'Sinkronkan ke Google Sheets'}
              </span>
            </button>

            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 text-slate-200 text-xs sm:text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              <span>Buka Sheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {overview && (
          <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1 bg-[#070B14]/75 border border-white/10 rounded-xl px-4 py-2.5">
            <span>
              File: <strong className="text-white">{overview.title}</strong>
            </span>
            <span>
              Tab tersedia:{' '}
              <span className="font-mono text-sky-300">
                {overview.sheetNames.length > 0 ? overview.sheetNames.join(', ') : 'Belum ada tab'}
              </span>
            </span>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-2xl border text-xs sm:text-sm flex items-start gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Confirmation Modal Before Writing to User Google Sheet */}
      {confirmSyncOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-sync-title"
        >
          <div className="w-full max-w-lg bg-[#0F172A] border border-white/15 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 id="confirm-sync-title" className="text-lg font-bold text-white">
                  Konfirmasi Sinkronisasi ke Google Sheets
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Data 6 tabel berikut akan diperbarui pada spreadsheet{' '}
                  <strong className="text-white">{overview?.title || cleanSheetId}</strong>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setConfirmSyncOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#070B14] border border-white/10 rounded-2xl p-4 space-y-2.5">
              <div className="text-[11px] font-mono text-sky-300 break-all">
                ID Spreadsheet: {cleanSheetId}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {targetTabs.map((tab) => (
                  <div
                    key={tab.name}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-xs"
                  >
                    <span className="font-mono text-slate-200">{tab.name}</span>
                    <span className="font-bold text-amber-300 tabular-nums">{tab.count} baris</span>
                  </div>
                ))}
              </div>
              {missingTabs.length > 0 && (
                <div className="text-xs text-amber-200 pt-1">
                  Tab yang belum ada akan dibuat otomatis: {missingTabs.join(', ')}.
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-400/25 rounded-xl p-3">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" />
              <span>
                Foto selfie mentah siswa tetap disimpan secara privat dan tidak pernah dikirim ke
                Google Sheets.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSyncOpen(false)}
                disabled={busyAction === 'sync'}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmedSync}
                disabled={busyAction === 'sync'}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-emerald-300 disabled:opacity-60 cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{busyAction === 'sync' ? 'Menyinkronkan...' : 'Ya, Sinkronkan Sekarang'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
