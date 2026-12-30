import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  Rocket,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CharacterRecord,
  DiagnosisRecord,
  FinalEvaluationRecord,
  LearningProgressRecord,
  ParticipantRecord,
  StoryboardRecord,
  StudioDatabase,
} from '../types/studio.ts';
import { CODE_GS_TEMPLATE, SETUP_GUIDES, STANDALONE_INDEX_HTML } from '../data/gasTemplates.ts';
import { SPEAKER_MODULES } from '../data/curriculum.ts';
import { GoogleSheetsSyncPanel } from './GoogleSheetsSyncPanel.tsx';
import { removeParticipantFromLocalCache } from '../lib/localCache.ts';

interface FacilitatorDashboardProps {
  db: StudioDatabase;
  onRefresh: () => void;
}

type MasteryLevel = 'Sudah Expert' | 'Medium' | 'Belum Paham';

function getMasteryInfo(
  diag?: DiagnosisRecord,
  evalRec?: FinalEvaluationRecord
): {
  label: MasteryLevel;
  sourceLabel: string;
  score: number;
  textClass: string;
  badgeClass: string;
} {
  const hasPost = Boolean(evalRec);
  const score = hasPost ? (evalRec?.skorPosttest ?? 0) : (diag?.skorPengetahuan ?? 0);
  const sourceLabel = hasPost ? `Posttest ${score}%` : `Pretest ${score}%`;

  if (score >= 80) {
    return {
      label: 'Sudah Expert',
      sourceLabel,
      score,
      textClass: 'text-emerald-300',
      badgeClass: 'bg-emerald-500/15 border border-emerald-400/35 text-emerald-300',
    };
  }
  if (score >= 50) {
    return {
      label: 'Medium',
      sourceLabel,
      score,
      textClass: 'text-amber-300',
      badgeClass: 'bg-amber-500/15 border border-amber-400/35 text-amber-300',
    };
  }
  return {
    label: 'Belum Paham',
    sourceLabel,
    score,
    textClass: 'text-rose-300',
    badgeClass: 'bg-rose-500/15 border border-rose-400/35 text-rose-300',
  };
}

interface FacilitatorRow {
  participant: ParticipantRecord;
  diag?: DiagnosisRecord;
  char?: CharacterRecord;
  story?: StoryboardRecord;
  prog?: LearningProgressRecord;
  evalRec?: FinalEvaluationRecord;
  mastery: ReturnType<typeof getMasteryInfo> | null;
}

export const FacilitatorDashboard: React.FC<FacilitatorDashboardProps> = ({ db, onRefresh }) => {
  const [subTab, setSubTab] = useState<'analytics' | 'gas_kit'>('analytics');
  const [copiedId, setCopiedId] = useState<string>('');
  const [focusedCategory, setFocusedCategory] = useState<string | null>(null);
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryLevel>('all');
  const [showFullRoster, setShowFullRoster] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<FacilitatorRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteFeedback, setDeleteFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const allRosterRows: FacilitatorRow[] = db.PESERTA.map((p) => {
    const diag = db.DIAGNOSIS_AWAL.find((d) => d.participantId === p.participantId);
    const char = db.KARAKTER_AI.find((c) => c.participantId === p.participantId);
    const story = db.STORYBOARD.find((s) => s.participantId === p.participantId);
    const prog = db.PROGRES_BELAJAR.find((pr) => pr.participantId === p.participantId);
    const evalRec = db.EVALUASI_AKHIR.find((ev) => ev.participantId === p.participantId);
    return {
      participant: p,
      diag,
      char,
      story,
      prog,
      evalRec,
      mastery: diag || evalRec ? getMasteryInfo(diag, evalRec) : null,
    };
  });

  const activeRows = allRosterRows.filter((row) =>
    Boolean(
      row.diag ||
        row.evalRec ||
        row.prog?.sumarliFlipbookLink ||
        row.prog?.sumarliMoralValue ||
        row.prog?.materiSelesai?.includes('sumarli')
    )
  );
  const flipbookRows = allRosterRows.filter((row) =>
    Boolean(row.prog?.sumarliFlipbookLink || row.prog?.sumarliMoralValue)
  );
  const baseRows = showFullRoster ? allRosterRows : activeRows;

  const filteredRows =
    masteryFilter === 'all'
      ? baseRows
      : baseRows.filter((row) => row.mastery?.label === masteryFilter);

  const totalPeserta = db.PESERTA.length;
  const totalDiagnosis = db.DIAGNOSIS_AWAL.length;
  const totalKarakter = db.KARAKTER_AI.length;
  const totalStoryboard = db.STORYBOARD.length;
  const totalVideoSelesai = db.PROGRES_BELAJAR.filter((p) => p.videoConfig?.videoSelesai).length;
  const totalPosttest = db.EVALUASI_AKHIR.length;

  const avgPretest =
    totalDiagnosis > 0
      ? Math.round(db.DIAGNOSIS_AWAL.reduce((sum, d) => sum + d.skorPengetahuan, 0) / totalDiagnosis)
      : 0;

  const avgPosttest =
    totalPosttest > 0
      ? Math.round(db.EVALUASI_AKHIR.reduce((sum, e) => sum + e.skorPosttest, 0) / totalPosttest)
      : 0;

  const categoryCounts = {
    'Pemula Eksploratif': db.DIAGNOSIS_AWAL.filter((d) => d.kategoriKemampuan === 'Pemula Eksploratif').length,
    'Kreator Berkembang': db.DIAGNOSIS_AWAL.filter((d) => d.kategoriKemampuan === 'Kreator Berkembang').length,
    'Animator Muda Siap Produksi': db.DIAGNOSIS_AWAL.filter(
      (d) => d.kategoriKemampuan === 'Animator Muda Siap Produksi'
    ).length,
  };

  const handleExportCsv = () => {
    const headers = [
      'ID Peserta',
      'Nama Siswa',
      'Asal Sekolah',
      'Kelas',
      'Skor Pretest',
      'Kategori Awal',
      'Materi Selesai',
      'Moral Value Flipbook',
      'Tautan Flipbook Gemini',
      'Karakter AI',
      'Judul Storyboard',
      'Video Selesai',
      'Skor Posttest',
      'Peningkatan',
      'Status Pemahaman',
    ];

    const rows = activeRows.map(({ participant: p, diag, char, story, prog, evalRec, mastery }) => {
      const nama = diag?.namaSiswa || p.nama;
      const sekolah = diag?.asalSekolah || p.sekolah;

      return [
        p.participantId,
        nama,
        sekolah,
        p.kelas,
        diag ? String(diag.skorPengetahuan) : '-',
        diag ? diag.kategoriKemampuan : '-',
        prog ? `${prog.materiSelesai.length}/4` : '0/4',
        prog?.sumarliMoralValue || '-',
        prog?.sumarliFlipbookLink || '-',
        char ? char.namaKarakter : '-',
        story ? story.judulCerita : '-',
        prog?.videoConfig?.videoSelesai ? 'Ya' : 'Belum',
        evalRec ? String(evalRec.skorPosttest) : '-',
        evalRec ? String(evalRec.peningkatanSkor) : '-',
        mastery ? mastery.label : '-',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan_holiday_learning_class_batch2_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      setCopiedId('');
    }
  };

  const handleDownloadTextFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmDeleteParticipant = async () => {
    if (!deleteTarget) return;
    const { participant, diag } = deleteTarget;
    const targetId = participant.participantId;
    const displayName = diag?.namaSiswa || participant.nama;

    setDeletingId(targetId);
    setDeleteFeedback(null);

    try {
      const res = await fetch(`/api/participants/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Gagal menghapus data peserta dari studio.');
      }

      const webhookSync = json.webhookSync as
        | { configured?: boolean; ok?: boolean; result?: { deletedCount?: number }; error?: string }
        | undefined;

      removeParticipantFromLocalCache(targetId);
      setDeleteTarget(null);
      onRefresh();

      if (webhookSync?.configured) {
        if (webhookSync.ok) {
          const deletedCount = Number(webhookSync.result?.deletedCount ?? 0);
          setDeleteFeedback({
            type: 'success',
            text:
              deletedCount > 0
                ? `Data ${displayName} (${targetId}) berhasil dihapus dari studio dan ${deletedCount} baris di Google Sheets melalui Apps Script.`
                : `Data ${displayName} (${targetId}) dihapus dari studio dan permintaan hapus telah diproses oleh Apps Script.`,
          });
        } else {
          setDeleteFeedback({
            type: 'error',
            text: `Data ${displayName} (${targetId}) sudah dihapus dari studio, namun Apps Script gagal menghapus baris di Sheet (${webhookSync.error || 'periksa deployment Code.gs terbaru pada tab Code.gs & Panduan Sheets'}).`,
          });
        }
      } else {
        setDeleteFeedback({
          type: 'success',
          text: `Data ${displayName} (${targetId}) berhasil dihapus dari database studio.`,
        });
      }
    } catch (err) {
      setDeleteTarget(null);
      setDeleteFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus data peserta.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Switcher */}
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-amber-300 tracking-wide">
            Panel Fasilitator &amp; Arsitektur Google Apps Script
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Dashboard Fasilitator &amp; Paket Deployment
          </h2>
          <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
            Pantau capaian seluruh 25 peserta kelas 5–9 secara langsung, ekspor CSV, atau unduh
            kode lengkap <span className="font-mono text-sky-300">Code.gs</span> dan{' '}
            <span className="font-mono text-sky-300">index.html</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setSubTab('analytics')}
              className={`relative px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'analytics' ? 'text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {subTab === 'analytics' && (
                <motion.span
                  layoutId="facSubTabHighlight"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-amber-400 rounded-lg shadow-sm"
                />
              )}
              <span className="relative z-10">Analitik Kelas</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('gas_kit')}
              className={`relative px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                subTab === 'gas_kit' ? 'text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {subTab === 'gas_kit' && (
                <motion.span
                  layoutId="facSubTabHighlight"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-amber-400 rounded-lg shadow-sm"
                />
              )}
              <span className="relative z-10">Code.gs &amp; Panduan Sheets</span>
            </button>
          </div>
          {subTab === 'analytics' && (
            <>
              <button
                type="button"
                onClick={onRefresh}
                className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs sm:text-sm font-semibold text-white hover:bg-white/10 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                Segarkan Data
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-amber-300 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor CSV</span>
              </button>
            </>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
      {subTab === 'analytics' ? (
        <motion.div
          key="analytics"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-8"
        >
          {/* Live Google Sheets Integration */}
          <GoogleSheetsSyncPanel db={db} onRefresh={onRefresh} />

          {/* KPI Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Siswa Mengerjakan', value: `${activeRows.length} / ${totalPeserta}`, color: 'text-white' },
              { label: 'Rata-rata Pretest', value: `${avgPretest}%`, color: 'text-white' },
              { label: 'Rata-rata Posttest', value: `${avgPosttest}%`, color: 'text-sky-300' },
              { label: 'Karakter AI', value: `${totalKarakter}`, color: 'text-amber-300' },
              { label: 'Storyboard', value: `${totalStoryboard}`, color: 'text-white' },
              { label: 'Video Selesai', value: `${totalVideoSelesai}`, color: 'text-emerald-300' },
            ].map((kpi, idx) => (
              <motion.div
                key={kpi.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                whileHover={{ y: -3, scale: 1.02 }}
                className="bg-[#0F172A]/90 border border-white/10 hover:border-amber-400/40 rounded-2xl p-4 transition-colors"
              >
                <div className="text-xs text-slate-400">{kpi.label}</div>
                <div className={`text-2xl font-bold mt-1 tabular-nums ${kpi.color}`}>{kpi.value}</div>
              </motion.div>
            ))}
          </div>

          {/* Progress Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-400" />
                  <span>Distribusi Kategori Kemampuan Diagnosis Awal</span>
                </h3>
                <span className="text-xs text-slate-400 tabular-nums">
                  {totalDiagnosis} / {totalPeserta} siswa terdata
                </span>
              </div>

              {(() => {
                const tiers = [
                  {
                    label: 'Pemula Eksploratif',
                    range: 'Skor 0–49',
                    color: '#38BDF8',
                    textClass: 'text-sky-300',
                    barClass: 'bg-sky-400',
                    bgActive: 'bg-sky-500/15 border-sky-400/50',
                    Icon: Compass,
                    count: categoryCounts['Pemula Eksploratif'],
                  },
                  {
                    label: 'Kreator Berkembang',
                    range: 'Skor 50–79',
                    color: '#FBBF24',
                    textClass: 'text-amber-300',
                    barClass: 'bg-amber-400',
                    bgActive: 'bg-amber-500/15 border-amber-400/50',
                    Icon: Sparkles,
                    count: categoryCounts['Kreator Berkembang'],
                  },
                  {
                    label: 'Animator Muda Siap Produksi',
                    range: 'Skor 80–100',
                    color: '#34D399',
                    textClass: 'text-emerald-300',
                    barClass: 'bg-emerald-400',
                    bgActive: 'bg-emerald-500/15 border-emerald-400/50',
                    Icon: Rocket,
                    count: categoryCounts['Animator Muda Siap Produksi'],
                  },
                ];

                const radius = 64;
                const circumference = 2 * Math.PI * radius;
                const nonZeroCount = tiers.filter((t) => t.count > 0).length;
                const gapLen = nonZeroCount > 1 ? 5 : 0;
                let cumulativeFrac = 0;

                const activeTier = tiers.find((t) => t.label === focusedCategory) || null;
                const activePct =
                  activeTier && totalDiagnosis > 0
                    ? Math.round((activeTier.count / totalDiagnosis) * 100)
                    : 0;

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                    {/* Interactive Animated SVG Donut Chart */}
                    <div className="sm:col-span-5 flex flex-col items-center justify-center">
                      <div className="relative w-44 h-44 flex items-center justify-center">
                        <svg viewBox="0 0 176 176" className="w-44 h-44" role="img" aria-label="Grafik Distribusi Kategori Kemampuan Diagnosis Awal">
                          <circle
                            cx="88"
                            cy="88"
                            r={radius}
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="22"
                          />
                          {totalDiagnosis > 0 &&
                            tiers.map((tier, idx) => {
                              if (tier.count <= 0) return null;
                              const frac = tier.count / totalDiagnosis;
                              const segLen = Math.max(0, frac * circumference - gapLen);
                              const startAngle = -90 + cumulativeFrac * 360;
                              cumulativeFrac += frac;
                              const isFocused = focusedCategory === tier.label;
                              const isDimmed = focusedCategory !== null && !isFocused;

                              return (
                                <g key={tier.label} transform={`rotate(${startAngle} 88 88)`}>
                                  <motion.circle
                                    cx="88"
                                    cy="88"
                                    r={radius}
                                    fill="none"
                                    stroke={tier.color}
                                    strokeWidth={isFocused ? 26 : 22}
                                    strokeLinecap="round"
                                    strokeDasharray={`${segLen} ${circumference}`}
                                    initial={{ strokeDashoffset: segLen, opacity: 0.3 }}
                                    animate={{
                                      strokeDashoffset: 0,
                                      opacity: isDimmed ? 0.35 : 1,
                                    }}
                                    transition={{
                                      strokeDashoffset: { duration: 0.85, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] },
                                      opacity: { duration: 0.2 },
                                    }}
                                    onMouseEnter={() => setFocusedCategory(tier.label)}
                                    onMouseLeave={() => setFocusedCategory(null)}
                                    onClick={() =>
                                      setFocusedCategory((prev) => (prev === tier.label ? null : tier.label))
                                    }
                                    className="cursor-pointer transition-all"
                                  />
                                </g>
                              );
                            })}
                        </svg>

                        {/* Center Live Readout */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-5">
                          <AnimatePresence mode="wait">
                            {activeTier ? (
                              <motion.div
                                key={activeTier.label}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.15 }}
                                className="space-y-0.5"
                              >
                                <div className={`text-2xl font-bold tabular-nums leading-none ${activeTier.textClass}`}>
                                  {activePct}%
                                </div>
                                <div className="text-xs font-semibold text-white tabular-nums">
                                  {activeTier.count} siswa
                                </div>
                              </motion.div>
                            ) : (
                              <motion.div
                                key="summary"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.15 }}
                                className="space-y-0.5"
                              >
                                <div className="text-2xl font-bold text-white tabular-nums leading-none">
                                  {totalDiagnosis}
                                </div>
                                <div className="text-xs font-medium text-slate-300">
                                  {totalDiagnosis === 0 ? 'Belum Pretest' : 'Siswa Terdata'}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Tier Cards */}
                    <div className="sm:col-span-7 space-y-2.5">
                      {tiers.map((tier, idx) => {
                        const pct = totalDiagnosis > 0 ? Math.round((tier.count / totalDiagnosis) * 100) : 0;
                        const active = focusedCategory === tier.label;
                        const Icon = tier.Icon;
                        return (
                          <motion.button
                            key={tier.label}
                            type="button"
                            initial={{ opacity: 0, x: 8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.28, delay: 0.06 * idx }}
                            whileHover={{ x: 3 }}
                            onMouseEnter={() => setFocusedCategory(tier.label)}
                            onMouseLeave={() => setFocusedCategory(null)}
                            onClick={() =>
                              setFocusedCategory((prev) => (prev === tier.label ? null : tier.label))
                            }
                            className={`w-full p-3 rounded-2xl border text-left transition-colors cursor-pointer space-y-2 ${
                              active
                                ? tier.bgActive
                                : 'bg-[#070B14]/75 border-white/10 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Icon className={`w-4 h-4 shrink-0 ${tier.textClass}`} />
                                <span className="text-xs sm:text-sm font-bold text-white truncate">
                                  {tier.label}
                                </span>
                              </div>
                              <span className={`text-xs font-bold tabular-nums shrink-0 ${tier.textClass}`}>
                                {tier.count} siswa · {pct}%
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: pct / 100 }}
                                  transition={{ duration: 0.7, delay: 0.08 * idx, ease: [0.16, 1, 0.3, 1] }}
                                  className={`h-full w-full origin-left rounded-full ${tier.barClass}`}
                                />
                              </div>
                              <span className="text-xs font-mono text-slate-400 shrink-0">
                                {tier.range}
                              </span>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="lg:col-span-6 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white">Progres Penyelesaian Materi 4 Pemateri</h3>
              <div className="space-y-3.5 pt-2">
                {SPEAKER_MODULES.map((m, idx) => {
                  const count = db.PROGRES_BELAJAR.filter((p) => p.materiSelesai.includes(m.id)).length;
                  const pct = totalPeserta > 0 ? Math.round((count / totalPeserta) * 100) : 0;
                  return (
                    <div key={m.id}>
                      <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                        <span>
                          {m.pemateri} ({m.judul})
                        </span>
                        <span className="tabular-nums font-semibold text-white">
                          {count} / {totalPeserta} ({pct}%)
                        </span>
                      </div>
                      <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: pct / 100 }}
                          transition={{ duration: 0.65, delay: 0.08 * idx, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full w-full origin-left bg-emerald-400 rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Flipbook Gemini Karya Siswa (Materi Pak Sumarli) */}
          <div className="bg-[#0F172A]/90 border border-emerald-400/25 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Karya Flipbook Gemini Siswa (Materi Pak Sumarli)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Daftar tautan Flipbook Gemini &amp; Moral Value yang dikirim siswa dari kartu Ayo Kita Praktik.
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-3 py-1.5 rounded-xl tabular-nums">
                {flipbookRows.length} karya masuk
              </div>
            </div>

            {flipbookRows.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[#070B14]/70 border border-white/10 text-xs sm:text-sm text-slate-300">
                Belum ada siswa yang mengirim tautan Flipbook Gemini atau catatan Moral Value. Karya akan otomatis tampil di sini setelah siswa menekan{' '}
                <strong className="text-white">Tandai Materi Pak Sumarli Selesai</strong>.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {flipbookRows.map(({ participant: p, diag, prog }) => {
                  const displayName = diag?.namaSiswa || p.nama;
                  const displaySchool = diag?.asalSekolah || p.sekolah;
                  const validUrl =
                    prog?.sumarliFlipbookLink && /^https?:\/\/\S+/i.test(prog.sumarliFlipbookLink)
                      ? prog.sumarliFlipbookLink
                      : '';
                  return (
                    <div
                      key={p.participantId}
                      className="p-4 rounded-2xl bg-[#070B14]/80 border border-white/10 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">{displayName}</div>
                            <div className="text-xs text-slate-400 truncate">{displaySchool}</div>
                          </div>
                          <span className="font-mono text-xs text-amber-300 shrink-0">
                            {p.participantId}
                          </span>
                        </div>
                        {prog?.sumarliMoralValue ? (
                          <p className="text-xs text-slate-200 leading-relaxed line-clamp-3">
                            “{prog.sumarliMoralValue}”
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 italic">Tanpa catatan moral value.</p>
                        )}
                      </div>
                      {validUrl ? (
                        <a
                          href={validUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 transition-colors"
                        >
                          <span>Buka Flipbook Gemini</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ) : (
                        <div className="text-xs text-slate-400 py-1">Tautan Flipbook belum dilampirkan.</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Participant Progress Table */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Rekap Data 6 Tabel Peserta</h3>
                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                  {showFullRoster
                    ? `Menampilkan ${filteredRows.length} dari ${allRosterRows.length} seluruh peserta terdaftar`
                    : `Menampilkan ${filteredRows.length} dari ${activeRows.length} siswa yang sudah mengerjakan Diagnosis Awal / Posttest`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFullRoster((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    showFullRoster
                      ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                      : 'border-white/15 bg-[#070B14] text-slate-300 hover:text-white hover:border-white/25'
                  }`}
                >
                  {showFullRoster
                    ? `Hanya Siswa Aktif (${activeRows.length})`
                    : `Semua Roster (${allRosterRows.length})`}
                </button>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#070B14] border border-white/10 rounded-xl">
                  {(['all', 'Sudah Expert', 'Medium', 'Belum Paham'] as const).map((level) => {
                    const active = masteryFilter === level;
                    const label = level === 'all' ? 'Semua' : level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setMasteryFilter(level)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {deleteFeedback && (
              <div
                role="status"
                className={`mx-6 mt-4 px-4 py-3 rounded-2xl border text-xs sm:text-sm flex items-start justify-between gap-3 ${
                  deleteFeedback.type === 'success'
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {deleteFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{deleteFeedback.text}</span>
                </div>
                <button
                  type="button"
                  aria-label="Tutup pemberitahuan"
                  onClick={() => setDeleteFeedback(null)}
                  className="p-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#070B14] text-slate-300 border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">ID</th>
                    <th className="py-3 px-4 font-semibold">Nama Siswa &amp; Sekolah</th>
                    <th className="py-3 px-4 font-semibold">Pretest</th>
                    <th className="py-3 px-4 font-semibold">Materi</th>
                    <th className="py-3 px-4 font-semibold">Flipbook (Sumarli)</th>
                    <th className="py-3 px-4 font-semibold">Karakter AI</th>
                    <th className="py-3 px-4 font-semibold">Storyboard</th>
                    <th className="py-3 px-4 font-semibold">Video</th>
                    <th className="py-3 px-4 font-semibold">Posttest</th>
                    <th className="py-3 px-4 font-semibold">Status Pemahaman</th>
                    <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-10 px-4 text-center text-sm text-slate-300">
                        {baseRows.length === 0
                          ? 'Belum ada siswa yang mengerjakan Diagnosis Awal atau Posttest. Data rekap otomatis tampil setelah peserta mengisi data dan mengirim jawaban.'
                          : `Belum ada peserta dengan label "${masteryFilter}".`}
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, idx) => {
                      const { participant: p, diag, char, story, prog, evalRec, mastery } = row;
                      const displayName = diag?.namaSiswa || p.nama;
                      const displaySchool = diag?.asalSekolah || p.sekolah;
                      const isDeletingThis = deletingId === p.participantId;
                      return (
                        <motion.tr
                          key={p.participantId}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.3) }}
                          className="hover:bg-white/[0.04] transition-colors"
                        >
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-amber-300 tabular-nums">
                            {p.participantId}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{displayName}</div>
                            <div className="text-xs text-slate-400">{displaySchool}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-200 tabular-nums">
                            {diag ? `${diag.skorPengetahuan}% (${diag.kategoriKemampuan})` : 'Belum'}
                          </td>
                          <td className="py-3 px-4 text-slate-200 tabular-nums">
                            {prog ? `${prog.materiSelesai.length}/4` : '0/4'}
                          </td>
                          <td className="py-3 px-4 text-slate-200">
                            {prog?.sumarliFlipbookLink && /^https?:\/\/\S+/i.test(prog.sumarliFlipbookLink) ? (
                              <a
                                href={prog.sumarliFlipbookLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap"
                              >
                                <span>Buka</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">Belum</span>
                            )}
                            {prog?.sumarliMoralValue && (
                              <div
                                title={prog.sumarliMoralValue}
                                className="text-xs text-slate-400 truncate max-w-[170px] mt-1"
                              >
                                {prog.sumarliMoralValue}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-200">{char ? char.namaKarakter : 'Belum'}</td>
                          <td className="py-3 px-4 text-slate-200">{story ? story.judulCerita : 'Belum'}</td>
                          <td className="py-3 px-4">
                            <span
                              className={
                                prog?.videoConfig?.videoSelesai
                                  ? 'text-emerald-300 font-semibold'
                                  : 'text-slate-400'
                              }
                            >
                              {prog?.videoConfig?.videoSelesai ? 'Selesai' : 'Proses'}
                            </span>
                          </td>
                          <td className="py-3 px-4 tabular-nums font-semibold text-sky-300">
                            {evalRec
                              ? `${evalRec.skorPosttest}% (${evalRec.peningkatanSkor >= 0 ? '+' : ''}${evalRec.peningkatanSkor})`
                              : 'Belum'}
                          </td>
                          <td className="py-3 px-4">
                            {mastery ? (
                              <div className="space-y-1">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${mastery.badgeClass}`}
                                >
                                  {mastery.label === 'Sudah Expert' ? (
                                    <Award className="w-3.5 h-3.5 shrink-0" />
                                  ) : mastery.label === 'Medium' ? (
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>{mastery.label}</span>
                                </span>
                                <div className="text-xs text-slate-400 tabular-nums">
                                  {mastery.sourceLabel}
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">Belum Pretest</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(row)}
                              disabled={isDeletingThis}
                              aria-label={`Hapus data ${displayName}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-300 text-xs font-semibold hover:bg-rose-500/20 hover:border-rose-400/50 disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{isDeletingThis ? 'Menghapus...' : 'Hapus'}</span>
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      ) : (
        /* GAS & SHEETS DEPLOYMENT KIT */
        <motion.div
          key="gas_kit"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-3">
              <h3 className="text-base font-bold text-white">1. Panduan Konfigurasi Gemini API</h3>
              <ol className="space-y-2 text-xs sm:text-sm text-slate-300 list-decimal list-inside">
                {SETUP_GUIDES.geminiApi.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-3">
              <h3 className="text-base font-bold text-white">2. Panduan Deployment Google Apps Script</h3>
              <ol className="space-y-2 text-xs sm:text-sm text-slate-300 list-decimal list-inside">
                {SETUP_GUIDES.appsScript.map((step, i) => (
                  <li key={i} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-3">
              <h3 className="text-base font-bold text-white">3. Struktur 6 Sheet Database Google Sheets</h3>
              <ul className="space-y-2 text-xs text-sky-200">
                {SETUP_GUIDES.googleSheets.map((item, i) => (
                  <li key={i} className="p-2.5 rounded-xl bg-[#070B14] border border-white/10 font-mono break-words">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Code.gs viewer & download */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-sky-400" />
                <h3 className="text-lg font-bold text-white">Code.gs Lengkap (Google Apps Script)</h3>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCode('codegs', CODE_GS_TEMPLATE)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer transition-colors"
                >
                  {copiedId === 'codegs' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedId === 'codegs' ? 'Tersalin' : 'Salin Code.gs'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTextFile('Code.gs', CODE_GS_TEMPLATE, 'text/plain;charset=utf-8')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Code.gs</span>
                </button>
              </div>
            </div>
            <pre className="p-4 rounded-2xl bg-[#070B14] border border-white/10 text-sky-200 font-mono text-xs overflow-x-auto max-h-96">
              {CODE_GS_TEMPLATE}
            </pre>
          </div>

          {/* Standalone index.html viewer & download */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-lg font-bold text-white">
                  index.html Lengkap (Siap Tempel di Google Apps Script)
                </h3>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCode('indexhtml', STANDALONE_INDEX_HTML)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer transition-colors"
                >
                  {copiedId === 'indexhtml' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedId === 'indexhtml' ? 'Tersalin' : 'Salin index.html'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTextFile('index.html', STANDALONE_INDEX_HTML, 'text/html;charset=utf-8')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh index.html</span>
                </button>
              </div>
            </div>
            <pre className="p-4 rounded-2xl bg-[#070B14] border border-white/10 text-sky-200 font-mono text-xs overflow-x-auto max-h-96">
              {STANDALONE_INDEX_HTML}
            </pre>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Delete Participant Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-participant-title"
        >
          <div className="w-full max-w-lg bg-[#0F172A] border border-rose-400/30 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0 text-rose-300">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 id="confirm-delete-participant-title" className="text-lg font-bold text-white">
                    Hapus Data Peserta &amp; Google Sheets?
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    Tindakan ini menghapus data peserta secara permanen dari seluruh 6 tabel studio.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog hapus"
                disabled={deletingId !== null}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#070B14] border border-white/10 rounded-2xl p-4 space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">ID Peserta</span>
                <span className="font-mono font-bold text-amber-300">
                  {deleteTarget.participant.participantId}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Nama Siswa</span>
                <span className="font-semibold text-white text-right">
                  {deleteTarget.diag?.namaSiswa || deleteTarget.participant.nama}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Asal Sekolah</span>
                <span className="text-slate-200 text-right">
                  {deleteTarget.diag?.asalSekolah || deleteTarget.participant.sekolah}
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 text-xs text-slate-300 flex flex-wrap gap-2">
                <span>Data terkait:</span>
                <span className="font-semibold text-sky-300">
                  {[
                    deleteTarget.diag ? 'Diagnosis' : null,
                    deleteTarget.char ? 'Karakter AI' : null,
                    deleteTarget.story ? 'Storyboard' : null,
                    deleteTarget.prog ? 'Progres' : null,
                    deleteTarget.evalRec ? 'Evaluasi' : null,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Profil Roster'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-2xl p-3.5">
              <FileSpreadsheet className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Data peserta akan dihapus dari aplikasi dan otomatis diteruskan ke{' '}
                <strong className="text-white">Google Apps Script</strong> agar baris terkait di
                Google Sheets ikut terhapus.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deletingId !== null}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleConfirmDeleteParticipant}
                disabled={deletingId !== null}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500 text-white text-xs sm:text-sm font-bold hover:bg-rose-400 disabled:opacity-60 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {deletingId ? 'Menghapus...' : 'Ya, Hapus dari Aplikasi & Sheet'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
