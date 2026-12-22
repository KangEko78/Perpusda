import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Backpack,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Film,
  Flag,
  Layers,
  ListChecks,
  Palette,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { DiagnosisRecord, ExperienceSurvey, LearningStageId, ParticipantRecord } from '../types/studio.ts';
import { PRETEST_QUESTIONS } from '../data/curriculum.ts';
import { PassportCeremonyModal } from './PassportCeremonyModal.tsx';

interface DiagnosisSectionProps {
  participant: ParticipantRecord | null;
  existingDiagnosis: DiagnosisRecord | null;
  completedStages?: LearningStageId[];
  onSaved: (record: DiagnosisRecord, updatedParticipant?: ParticipantRecord) => void;
  onGoNext: () => void;
  onNavigateStage?: (stage: LearningStageId) => void;
}

function getInitialName(participant: ParticipantRecord | null, existingDiagnosis: DiagnosisRecord | null): string {
  if (existingDiagnosis?.namaSiswa) return existingDiagnosis.namaSiswa;
  if (participant?.nama && !/^Peserta \d+$/i.test(participant.nama.trim())) return participant.nama;
  return '';
}

function getInitialSchool(participant: ParticipantRecord | null, existingDiagnosis: DiagnosisRecord | null): string {
  if (existingDiagnosis?.asalSekolah) return existingDiagnosis.asalSekolah;
  if (participant?.sekolah && participant.sekolah !== 'Holiday Learning Class Batch 2 · Banyuwangi') {
    return participant.sekolah;
  }
  return '';
}

const AI_EXP_OPTIONS: { value: ExperienceSurvey['pernahPakaiAI']; hint: string }[] = [
  { value: 'Belum pernah', hint: 'Baru pertama kali menjelajah AI' },
  { value: 'Pernah 1–3 kali', hint: 'Pernah menyapa ChatGPT / Gemini' },
  { value: 'Sering mencoba', hint: 'Sudah akrab meracik prompt AI' },
];

const DESIGN_EXP_OPTIONS: { value: ExperienceSurvey['pengalamanDesain']; hint: string }[] = [
  { value: 'Belum pernah', hint: 'Siap belajar dari nol bersama mentor' },
  { value: 'Menggambar manual/Canva dasar', hint: 'Suka menggambar atau tata letak ringan' },
  { value: 'Sudah sering desain digital', hint: 'Terbiasa menyusun warna & karakter' },
];

const VIDEO_EXP_OPTIONS: { value: ExperienceSurvey['pengalamanVideo']; hint: string }[] = [
  { value: 'Belum pernah', hint: 'Film pertamamu akan dibuat di kelas ini' },
  { value: 'Pernah potong video di HP', hint: 'Pernah gabung klip atau tambah musik' },
  { value: 'Sudah terbiasa edit video', hint: 'Siap naik level menjadi sutradara AI' },
];

export const DiagnosisSection: React.FC<DiagnosisSectionProps> = ({
  participant,
  existingDiagnosis,
  completedStages = [],
  onSaved,
  onGoNext,
  onNavigateStage,
}) => {
  const [namaSiswa, setNamaSiswa] = useState<string>(() =>
    getInitialName(participant, existingDiagnosis)
  );
  const [asalSekolah, setAsalSekolah] = useState<string>(() =>
    getInitialSchool(participant, existingDiagnosis)
  );
  const [answers, setAnswers] = useState<(number | null)[]>(
    existingDiagnosis?.jawabanPengetahuan ?? Array(PRETEST_QUESTIONS.length).fill(null)
  );
  const [pengalaman, setPengalaman] = useState<ExperienceSurvey>(
    existingDiagnosis?.pengalaman ?? {
      pernahPakaiAI: 'Belum pernah',
      pengalamanDesain: 'Belum pernah',
      pengalamanVideo: 'Belum pernah',
    }
  );
  const [quizViewMode, setQuizViewMode] = useState<'quest' | 'all'>('quest');
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [retakeMode, setRetakeMode] = useState(!existingDiagnosis);
  const [showPassportCeremony, setShowPassportCeremony] = useState(false);
  const [passportModalMode, setPassportModalMode] = useState<'ceremony' | 'book'>('ceremony');
  const [ceremonyRecord, setCeremonyRecord] = useState<DiagnosisRecord | null>(null);

  useEffect(() => {
    if (existingDiagnosis) {
      setNamaSiswa(getInitialName(participant, existingDiagnosis));
      setAsalSekolah(getInitialSchool(participant, existingDiagnosis));
    }
  }, [existingDiagnosis, participant]);

  const answeredCount = answers.filter((a) => a !== null).length;
  const currentQuestion = PRETEST_QUESTIONS[activeQuestionIdx];

  const handleSelectAnswer = (qIdx: number, optIdx: number) => {
    const next = [...answers];
    next[qIdx] = optIdx;
    setAnswers(next);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!participant) {
      setErrorMsg('Sesi peserta belum siap. Muat ulang halaman sebentar.');
      return;
    }
    if (!namaSiswa.trim()) {
      setErrorMsg('Tuliskan nama lengkapmu terlebih dahulu di Paspor Penjelajah.');
      return;
    }
    if (!asalSekolah.trim()) {
      setErrorMsg('Tuliskan asal sekolahmu terlebih dahulu di Paspor Penjelajah.');
      return;
    }
    const firstMissingIdx = answers.findIndex((a) => a === null);
    if (firstMissingIdx !== -1) {
      setActiveQuestionIdx(firstMissingIdx);
      setErrorMsg(
        `Masih ada ${PRETEST_QUESTIONS.length - answeredCount} teka-teki pengetahuan yang belum dipilih (cek Pos Teka-Teki ${String(firstMissingIdx + 1).padStart(2, '0')}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/diagnosis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant.participantId,
          namaSiswa: namaSiswa.trim(),
          asalSekolah: asalSekolah.trim(),
          jawabanPengetahuan: answers,
          pengalaman,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Gagal menyimpan hasil diagnosis.');
      } else {
        onSaved(json.diagnosis, json.participant);
        setCeremonyRecord(json.diagnosis);
        setPassportModalMode('ceremony');
        setShowPassportCeremony(true);
        setRetakeMode(false);
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Basecamp Adventure Briefing Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#131F3A] to-[#0B1120] border border-amber-400/25 rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
              <Compass className="w-4 h-4 shrink-0" />
              <span>Pos 1 · Basecamp Ekspedisi Banyuwangi · Cek Bekal Awal</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Gerbang Basecamp: Pendaftaran Penjelajah &amp; Teka-Teki Awal
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              Selamat datang sebelum berangkat! Tidak ada nilai jelek di basecamp ini—cukup lengkapi
              Paspor Penjelajah, pecahkan 10 teka-teki santai, dan pilih bekal pengalamanmu supaya
              kakak pemandu menyiapkan rute belajar paling seru.
            </p>
          </div>

          <div className="flex flex-col items-end gap-3">
            {existingDiagnosis && !retakeMode ? (
              <button
                type="button"
                onClick={() => setRetakeMode(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-amber-400/35 bg-amber-400/10 text-sm font-semibold text-amber-200 hover:bg-amber-400/20 cursor-pointer transition-colors whitespace-nowrap"
              >
                Perbarui Paspor &amp; Teka-Teki
              </button>
            ) : (
              <div className="rounded-2xl bg-[#070B14]/85 border border-white/10 px-4 py-3 text-xs space-y-1.5 min-w-[210px]">
                <div className="font-mono font-semibold text-amber-300">
                  Kesiapan Berangkat
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Identitas Paspor</span>
                  <span className={namaSiswa.trim() && asalSekolah.trim() ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                    {namaSiswa.trim() && asalSekolah.trim() ? 'Lengkap ✓' : 'Menunggu'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Teka-Teki Kompas</span>
                  <span className="font-mono font-bold text-amber-300 tabular-nums">
                    {answeredCount}/10
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Dashboard Hasil Diagnosis (Basecamp Graduation Pass) */}
      {existingDiagnosis && !retakeMode && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Explorer Basecamp Pass Card */}
            <div className="lg:col-span-5 bg-gradient-to-b from-[#0F172A] to-[#0B1222] border border-emerald-400/30 rounded-3xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Paspor Basecamp Disahkan</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCeremonyRecord(existingDiagnosis);
                      setPassportModalMode('book');
                      setShowPassportCeremony(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-400/30 text-[11px] font-semibold text-amber-200 hover:bg-amber-400/20 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Buku Paspor</span>
                  </button>
                  <span className="font-mono text-xs text-amber-300">Lencana 01/08</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#070B14]/90 border border-white/10 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-slate-300">Penjelajah Resmi</div>
                  <div className="text-base sm:text-lg font-bold text-white truncate">
                    {existingDiagnosis.namaSiswa || participant?.nama || '-'}
                  </div>
                  <div className="text-xs sm:text-sm text-sky-300 truncate">
                    {existingDiagnosis.asalSekolah || participant?.sekolah || '-'}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-amber-200/90">Skor Bekal Awal</div>
                  <div className="text-3xl sm:text-4xl font-bold text-white mt-0.5 tabular-nums">
                    {existingDiagnosis.skorPengetahuan}
                    <span className="text-base font-medium text-slate-300"> / 100</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono text-slate-300">Gelar Awal</div>
                  <div className="text-sm font-bold text-amber-300 mt-0.5">
                    {existingDiagnosis.kategoriKemampuan}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <div className="text-xs sm:text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <Backpack className="w-4 h-4 text-sky-300" />
                  <span>Bekal Awal yang Dibawa</span>
                </div>
                <div className="text-xs sm:text-sm text-slate-300 space-y-1.5">
                  <div>
                    <span className="text-slate-400">Kompas AI:</span>{' '}
                    <span className="font-semibold text-white">{existingDiagnosis.pengalaman.pernahPakaiAI}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Kuas Desain:</span>{' '}
                    <span className="font-semibold text-white">{existingDiagnosis.pengalaman.pengalamanDesain}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Lensa Video:</span>{' '}
                    <span className="font-semibold text-white">{existingDiagnosis.pengalaman.pengalamanVideo}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onGoNext}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <span>Berangkat ke Pos 2: Flipbook Tokoh Muslim</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Topic Radar & Mentor Route Guidance */}
            <div className="lg:col-span-7 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Compass className="w-5 h-5 text-sky-400" />
                  <span>Peta Kekuatan Awal per Topik</span>
                </h3>
                <div className="mt-4 space-y-3.5">
                  {Object.entries(existingDiagnosis.skorPerTopik).map(([topik, pct]) => (
                    <div key={topik}>
                      <div className="flex justify-between text-xs sm:text-sm font-medium text-slate-200 mb-1">
                        <span>{topik}</span>
                        <span className="tabular-nums font-bold text-amber-300">{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(6, pct)}%` }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          className={`h-full rounded-full ${
                            pct >= 80 ? 'bg-emerald-400' : pct >= 50 ? 'bg-sky-400' : 'bg-amber-400'
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                  <Flag className="w-4 h-4 text-emerald-400" />
                  <span>Arahan Rute Belajar dari Pemandu</span>
                </h3>
                <ul className="space-y-2.5">
                  {existingDiagnosis.rekomendasiBelajar.map((rec, i) => (
                    <li
                      key={i}
                      className="text-sm text-slate-200 bg-[#070B14]/70 border border-white/10 rounded-xl p-3 flex items-start gap-2.5"
                    >
                      <span className="font-mono text-xs text-amber-300 font-bold mt-0.5 shrink-0">
                        0{i + 1}.
                      </span>
                      <span className="leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* Adventure Questionnaire Form */}
      {retakeMode && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Explorer Passport Card */}
          <div className="bg-[#0F172A]/90 border border-amber-400/30 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono font-semibold text-amber-300">
                  Tahap 1 · Paspor Penjelajah
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2 mt-0.5">
                  <UserCheck className="w-5 h-5 text-amber-400" />
                  <span>Tulis Identitas Penjelajah Muda</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Namamu akan terukir di Paspor Petualang, Peta Ekspedisi, dan seluruh karya film AI.
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-xs text-emerald-300">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Aman &amp; Ramah Anak</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="diagnosis-nama-siswa"
                    className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5"
                  >
                    Nama Lengkap Penjelajah <span className="text-amber-300">*</span>
                  </label>
                  <input
                    id="diagnosis-nama-siswa"
                    type="text"
                    required
                    maxLength={80}
                    value={namaSiswa}
                    onChange={(e) => setNamaSiswa(e.target.value)}
                    placeholder="Contoh: Ahmad Naufal"
                    className="min-h-[48px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 focus:border-amber-400 focus:outline-none bg-[#070B14] text-slate-100 text-sm sm:text-base transition-colors"
                  />
                </div>
                <div>
                  <label
                    htmlFor="diagnosis-asal-sekolah"
                    className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5"
                  >
                    Asal Sekolah <span className="text-amber-300">*</span>
                  </label>
                  <input
                    id="diagnosis-asal-sekolah"
                    type="text"
                    required
                    maxLength={120}
                    value={asalSekolah}
                    onChange={(e) => setAsalSekolah(e.target.value)}
                    placeholder="Contoh: SDN 1 Banyuwangi / SMPN 1 Banyuwangi"
                    className="min-h-[48px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 focus:border-amber-400 focus:outline-none bg-[#070B14] text-slate-100 text-sm sm:text-base transition-colors"
                  />
                </div>
              </div>

              {/* Live Mini Passport Preview */}
              <div className="lg:col-span-4 rounded-2xl bg-[#070B14]/90 border border-amber-400/25 p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-amber-300">Kartu Paspor Resmi</div>
                  <div className="text-sm font-bold text-white truncate">
                    {namaSiswa.trim() || 'Nama Penjelajah...'}
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    {asalSekolah.trim() || 'Asal Sekolah...'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: 10 Adventure Compass Riddles (Interactive Checkpoint Mode + All Mode Toggle) */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/10">
              <div>
                <div className="text-xs font-mono font-semibold text-sky-300">
                  Tahap 2 · 10 Teka-Teki Kompas Penjelajah
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2 mt-0.5">
                  <ClipboardCheck className="w-5 h-5 text-amber-400" />
                  <span>Uji Bekal Pengetahuan AI &amp; Animasi</span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                  {answeredCount} / {PRETEST_QUESTIONS.length} Terpecahkan
                </span>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#070B14] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setQuizViewMode('quest')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                      quizViewMode === 'quest'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Satu per Satu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizViewMode('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                      quizViewMode === 'all'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    <span>Semua 10 Soal</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Animated Progress Bar */}
            <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden" aria-label="Progres teka-teki terjawab">
              <motion.div
                initial={false}
                animate={{
                  width: `${Math.max(4, Math.round((answeredCount / PRETEST_QUESTIONS.length) * 100))}%`,
                }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 rounded-full"
              />
            </div>

            {quizViewMode === 'quest' ? (
              <div className="space-y-5">
                {/* 10-Checkpoint Mini Trail Navigator */}
                <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Pos Teka-Teki 1 hingga 10">
                  {PRETEST_QUESTIONS.map((q, idx) => {
                    const isAnswered = answers[idx] !== null;
                    const isCurrent = idx === activeQuestionIdx;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveQuestionIdx(idx)}
                        className={`min-w-[40px] h-10 px-2.5 rounded-xl font-mono text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                          isCurrent
                            ? 'bg-amber-400 border-white text-slate-950'
                            : isAnswered
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/30'
                            : 'bg-[#070B14] border-white/15 text-slate-400 hover:border-sky-400/50 hover:text-white'
                        }`}
                        aria-label={`Teka-teki ${idx + 1}${isAnswered ? ' sudah dijawab' : ''}`}
                      >
                        <span>{String(idx + 1).padStart(2, '0')}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Single-Question Adventure Card */}
                <AnimatePresence mode="wait">
                  <motion.fieldset
                    key={currentQuestion.id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-2xl bg-[#070B14]/85 border border-white/15 p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-medium text-sky-300">
                      <span>
                        Pos Teka-Teki {String(activeQuestionIdx + 1).padStart(2, '0')} dari 10 ·{' '}
                        {currentQuestion.topik}
                      </span>
                      {answers[activeQuestionIdx] !== null && (
                        <span className="text-emerald-300 font-semibold">Pilihan terkunci ✓</span>
                      )}
                    </div>
                    <legend className="text-base sm:text-xl font-bold text-white leading-snug">
                      {currentQuestion.pertanyaan}
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {currentQuestion.pilihan.map((opt, optIdx) => {
                        const selected = answers[activeQuestionIdx] === optIdx;
                        return (
                          <motion.button
                            key={optIdx}
                            type="button"
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.985 }}
                            onClick={() => handleSelectAnswer(activeQuestionIdx, optIdx)}
                            className={`min-h-[58px] p-4 rounded-2xl border text-left text-sm sm:text-base transition-colors cursor-pointer flex items-center gap-3 ${
                              selected
                                ? 'bg-amber-400/20 border-amber-400 text-white font-semibold'
                                : 'bg-[#0F172A]/85 border-white/15 text-slate-200 hover:bg-white/5 hover:border-sky-400/50'
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                                selected ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="leading-snug">{opt}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.fieldset>
                </AnimatePresence>

                {/* Prev / Next Riddle Controls */}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={activeQuestionIdx === 0}
                    onClick={() => setActiveQuestionIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sm font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Teka-Teki Sebelumnya</span>
                  </button>

                  {activeQuestionIdx < PRETEST_QUESTIONS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveQuestionIdx((i) => Math.min(PRETEST_QUESTIONS.length - 1, i + 1))
                      }
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-500 text-slate-950 text-sm font-bold hover:bg-sky-400 inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <span>Teka-Teki Berikutnya</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <span className="text-xs sm:text-sm font-semibold text-emerald-300">
                      Teka-teki terakhir! Pilih bekal awal di bawah lalu kirim.
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Full 10-Question Scrollable List Mode */
              <div className="space-y-6">
                {PRETEST_QUESTIONS.map((q, qIdx) => (
                  <fieldset key={q.id} className="pb-6 border-b border-white/10 last:border-b-0 last:pb-0">
                    <div className="text-xs sm:text-sm font-medium text-sky-300 mb-1.5">
                      Teka-Teki {String(qIdx + 1).padStart(2, '0')} · {q.topik}
                    </div>
                    <legend className="text-base sm:text-lg font-semibold text-white mb-3.5 leading-snug">
                      {q.pertanyaan}
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {q.pilihan.map((opt, optIdx) => {
                        const selected = answers[qIdx] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleSelectAnswer(qIdx, optIdx)}
                            className={`min-h-[54px] p-4 rounded-2xl border text-left text-sm sm:text-base transition-colors cursor-pointer flex items-center gap-3 ${
                              selected
                                ? 'bg-amber-400/20 border-amber-400 text-white font-semibold'
                                : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5 hover:border-white/25'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                                selected ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                              }`}
                            >
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="leading-snug">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Adventure Gear / Experience Selector Cards */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
            <div>
              <div className="text-xs font-mono font-semibold text-emerald-300">
                Tahap 3 · Ransel Bekal Awal (Tidak Memengaruhi Nilai)
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2 mt-0.5">
                <Backpack className="w-5 h-5 text-emerald-400" />
                <span>Pilih Pengalaman yang Sudah Kamu Bawa</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Klik satu kartu pada tiap perlengkapan agar kakak pemandu tahu cara terbaik mendampingimu.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Gear 1: AI Experience */}
              <div className="rounded-2xl bg-[#070B14]/80 border border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>1. Kompas AI (ChatGPT / Gemini)</span>
                </div>
                <div className="space-y-2">
                  {AI_EXP_OPTIONS.map((opt) => {
                    const active = pengalaman.pernahPakaiAI === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setPengalaman({ ...pengalaman, pernahPakaiAI: opt.value })
                        }
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-400/20 border-amber-400 text-white'
                            : 'bg-[#0F172A]/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-bold">{opt.value}</div>
                        <div className="text-xs text-slate-300 mt-0.5">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gear 2: Graphic Design Experience */}
              <div className="rounded-2xl bg-[#070B14]/80 border border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
                  <Palette className="w-4 h-4 shrink-0" />
                  <span>2. Kuas Desain &amp; Menggambar</span>
                </div>
                <div className="space-y-2">
                  {DESIGN_EXP_OPTIONS.map((opt) => {
                    const active = pengalaman.pengalamanDesain === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setPengalaman({ ...pengalaman, pengalamanDesain: opt.value })
                        }
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-400/20 border-sky-400 text-white'
                            : 'bg-[#0F172A]/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-bold">{opt.value}</div>
                        <div className="text-xs text-slate-300 mt-0.5">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gear 3: Video Editing Experience */}
              <div className="rounded-2xl bg-[#070B14]/80 border border-white/10 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                  <Film className="w-4 h-4 shrink-0" />
                  <span>3. Lensa Video Editing</span>
                </div>
                <div className="space-y-2">
                  {VIDEO_EXP_OPTIONS.map((opt) => {
                    const active = pengalaman.pengalamanVideo === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setPengalaman({ ...pengalaman, pengalamanVideo: opt.value })
                        }
                        className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-400/20 border-emerald-400 text-white'
                            : 'bg-[#0F172A]/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-bold">{opt.value}</div>
                        <div className="text-xs text-slate-300 mt-0.5">{opt.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs sm:text-sm text-slate-300">
              Pastikan seluruh 10 teka-teki sudah terpilih sebelum mengesahkan Paspor Basecamp.
            </span>
            <button
              type="submit"
              disabled={submitting || !participant}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 disabled:opacity-50 inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>
                {submitting ? 'Menghitung & Menyimpan...' : 'Sahkan Paspor & Lihat Peta Bekal Awal'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      <PassportCeremonyModal
        open={showPassportCeremony}
        mode={passportModalMode}
        diagnosis={ceremonyRecord ?? existingDiagnosis}
        completedStages={completedStages}
        fallbackName={namaSiswa || participant?.nama || 'Penjelajah'}
        fallbackSchool={asalSekolah || participant?.sekolah || 'Banyuwangi'}
        onClose={() => setShowPassportCeremony(false)}
        onGoNext={onGoNext}
        onNavigateStage={onNavigateStage}
      />
    </div>
  );
};
