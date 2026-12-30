import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { StudioDatabase } from '../types/studio.ts';

interface GoogleSheetsSyncPanelProps {
  db: StudioDatabase;
  onRefresh: () => void;
}

const DEFAULT_SHEET_ID =
  (import.meta.env.VITE_GOOGLE_SHEET_ID as string | undefined)?.trim() ||
  '1UL7alOG9L9E-SLARo4BkqTATUgdfIZvLU_F1yEiTZx8';

const STORAGE_KEY = 'hlc_apps_script_url';

function isValidAppsScriptUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      parsed.pathname.startsWith('/macros/s/')
    );
  } catch {
    return false;
  }
}

export const GoogleSheetsSyncPanel: React.FC<GoogleSheetsSyncPanelProps> = ({ db, onRefresh }) => {
  const [envConfigured, setEnvConfigured] = useState(false);
  const [scriptUrlInput, setScriptUrlInput] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [busyAction, setBusyAction] = useState<'pull' | 'push' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/apps-script/status')
      .then((res) => res.json())
      .then((json: { ok?: boolean; configured?: boolean }) => {
        if (active && json.ok) {
          setEnvConfigured(Boolean(json.configured));
        }
      })
      .catch(() => {
        // Biarkan pengguna memasukkan URL Web App secara manual jika status gagal dicek
      });
    return () => {
      active = false;
    };
  }, []);

  const handleScriptUrlChange = (val: string) => {
    setScriptUrlInput(val);
    setFeedback(null);
    try {
      if (val.trim()) window.localStorage.setItem(STORAGE_KEY, val.trim());
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan jika penyimpanan browser dibatasi
    }
  };

  const trimmedUrl = scriptUrlInput.trim();
  const hasReadyConnection = envConfigured || isValidAppsScriptUrl(trimmedUrl);
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(DEFAULT_SHEET_ID)}/edit`;

  const handlePullFromAppsScript = async () => {
    if (!envConfigured && !isValidAppsScriptUrl(trimmedUrl)) {
      setFeedback({
        type: 'error',
        text: 'Tempel URL Web App Google Apps Script terlebih dahulu (diawali https://script.google.com/macros/s/ dan diakhiri /exec).',
      });
      return;
    }

    setBusyAction('pull');
    setFeedback(null);
    try {
      const res = await fetch('/api/apps-script/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trimmedUrl ? { scriptUrl: trimmedUrl } : {}),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        counts?: {
          peserta: number;
          diagnosis: number;
          karakter: number;
          storyboard: number;
          evaluasi: number;
        };
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal memuat data dari Google Apps Script.');
      }

      onRefresh();
      const c = json.counts;
      const summaryText = c
        ? `${c.peserta} peserta, ${c.diagnosis} diagnosis, ${c.karakter} karakter, ${c.storyboard} storyboard, ${c.evaluasi} evaluasi`
        : 'data terbaru';
      setFeedback({
        type: 'success',
        text: `Berhasil memuat langsung dari Google Apps Script (tanpa login): ${summaryText}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenSyncConfirmation = () => {
    if (!envConfigured && !isValidAppsScriptUrl(trimmedUrl)) {
      setFeedback({
        type: 'error',
        text: 'Tempel URL Web App Google Apps Script terlebih dahulu (diawali https://script.google.com/macros/s/ dan diakhiri /exec).',
      });
      return;
    }
    setFeedback(null);
    setConfirmSyncOpen(true);
  };

  const handleConfirmedPush = async () => {
    setBusyAction('push');
    setFeedback(null);
    try {
      const res = await fetch('/api/apps-script/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trimmedUrl ? { scriptUrl: trimmedUrl } : {}),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        updatedRowsTotal?: number;
        note?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal mengirim data ke Google Apps Script.');
      }

      setConfirmSyncOpen(false);
      setFeedback({
        type: 'success',
        text: `Sinkronisasi selesai langsung ke Google Sheets tanpa login (${json.updatedRowsTotal ?? 0} data tersimpan).${
          json.note ? ` ${json.note}` : ''
        }`,
      });
    } catch (err) {
      setConfirmSyncOpen(false);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengirim data ke Google Apps Script.',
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

  return (
    <>
      <div className="bg-[#0F172A]/90 border border-emerald-400/25 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Integrasi Langsung Google Apps Script · Tanpa Login</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Sinkronisasi Database Studio ke Google Sheets
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Terhubung langsung ke 6 tab Google Sheets melalui URL Web App Google Apps Script —
              tanpa Firebase, tanpa popup login Google, dan bebas error otorisasi di Vercel.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
              envConfigured
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : hasReadyConnection
                ? 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
            }`}
          >
            {envConfigured ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Terhubung via APPS_SCRIPT_WEBHOOK_URL (Vercel)</span>
              </>
            ) : hasReadyConnection ? (
              <>
                <Link2 className="w-3.5 h-3.5" />
                <span>URL Web App Siap Digunakan</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Tempel URL Web App (/exec)</span>
              </>
            )}
          </div>
        </div>

        {/* Direct Apps Script URL & Action Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-6 space-y-1.5">
            <label htmlFor="appsScriptUrl" className="block text-xs font-semibold text-slate-300">
              URL Web App Google Apps Script{envConfigured ? ' (opsional — menimpa pengaturan Vercel)' : ''}
            </label>
            <input
              id="appsScriptUrl"
              type="url"
              value={scriptUrlInput}
              onChange={(e) => handleScriptUrlChange(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#070B14] border border-white/15 text-xs sm:text-sm font-mono text-sky-200 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="lg:col-span-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePullFromAppsScript}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-200 text-xs sm:text-sm font-semibold hover:bg-sky-500/25 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <CloudDownload className="w-4 h-4" />
              <span>{busyAction === 'pull' ? 'Memuat...' : 'Muat Data dari Sheet'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenSyncConfirmation}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-emerald-300 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{busyAction === 'push' ? 'Menyinkronkan...' : 'Sinkronkan ke Google Sheets'}</span>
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

        <div className="text-xs text-slate-300 bg-[#070B14]/70 border border-white/10 rounded-xl px-4 py-3 leading-relaxed">
          <strong className="text-amber-300">Cara menghubungkan (1x saja, tanpa login):</strong> Buka
          tab <strong>Kit Code.gs</strong> → salin ke <strong>Extensions → Apps Script</strong> di
          Google Sheets → klik <strong>Deploy → New deployment → Web app</strong> → pilih{' '}
          <strong className="text-white">Execute as: Me</strong> dan{' '}
          <strong className="text-white">Who has access: Anyone</strong> → tempel URL{' '}
          <span className="font-mono text-sky-300">/exec</span> di kolom atas (atau simpan ke{' '}
          <span className="font-mono text-emerald-300">APPS_SCRIPT_WEBHOOK_URL</span> di Vercel agar
          otomatis tersambung untuk semua peserta).
        </div>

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

      {/* Confirmation Modal Before Pushing to Apps Script */}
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
                  Konfirmasi Sinkronisasi via Apps Script
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Data 6 tabel berikut akan dikirim langsung ke Google Sheets Anda tanpa login.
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
              <div className="grid grid-cols-2 gap-2">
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
                disabled={busyAction === 'push'}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmedPush}
                disabled={busyAction === 'push'}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-emerald-300 disabled:opacity-60 cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{busyAction === 'push' ? 'Menyinkronkan...' : 'Ya, Sinkronkan Sekarang'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
