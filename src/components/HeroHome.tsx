import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clapperboard,
  ClipboardCheck,
  Compass,
  Film,
  Lock,
  Palette,
  Presentation,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  CharacterRecord,
  DiagnosisRecord,
  LearningStageId,
  ParticipantRecord,
  StoryboardRecord,
} from '../types/studio.ts';
import { LEARNING_STAGES, MISSION_BADGES, SPEAKER_MODULES } from '../data/curriculum.ts';

interface HeroHomeProps {
  participants: ParticipantRecord[];
  activeParticipant: ParticipantRecord | null;
  activeDiagnosis?: DiagnosisRecord | null;
  activeCharacter?: CharacterRecord | null;
  activeStoryboard?: StoryboardRecord | null;
  completedStages: LearningStageId[];
  onNavigateStage: (stage: LearningStageId) => void;
  onOpenMaterials: () => void;
}

const STAGE_ICONS: Record<LearningStageId, React.ComponentType<{ className?: string }>> = {
  diagnosis: ClipboardCheck,
  selfie_superhero: Sparkles,
  character_design: Palette,
  storyboard: Clapperboard,
  google_flow: Film,
  video_editing: Scissors,
  presentasi: Presentation,
  evaluasi: Award,
};

export const HeroHome: React.FC<HeroHomeProps> = ({
  participants,
  activeParticipant,
  activeDiagnosis,
  activeCharacter,
  activeStoryboard,
  completedStages,
  onNavigateStage,
  onOpenMaterials,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [dayFilter, setDayFilter] = useState<'all' | 'Hari 1' | 'Hari 2'>('all');

  const progressPct = Math.round((completedStages.length / LEARNING_STAGES.length) * 100);
  const nextStage =
    LEARNING_STAGES.find((s) => !completedStages.includes(s.id)) || LEARNING_STAGES[0];
  const filteredStages =
    dayFilter === 'all' ? LEARNING_STAGES : LEARNING_STAGES.filter((s) => s.hari === dayFilter);

  const studentDisplayName =
    activeDiagnosis?.namaSiswa ||
    (activeParticipant?.nama && !/^Peserta \d+$/i.test(activeParticipant.nama)
      ? activeParticipant.nama
      : 'Calon Sutradara Muda');
  const studentDisplaySchool =
    activeDiagnosis?.asalSekolah ||
    (activeParticipant?.sekolah &&
    activeParticipant.sekolah !== 'Holiday Learning Class Batch 2 · Banyuwangi'
      ? activeParticipant.sekolah
      : 'Isi namamu di Misi 01: Diagnosis');

  // SVG circular progress ring geometry (r = 38 -> circumference ≈ 238.76)
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completedStages.length / LEARNING_STAGES.length);

  return (
    <div className="space-y-10">
      {/* Widescreen Animated Cinema Hero Showcase */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#0B1120] min-h-[460px] lg:min-h-[530px] flex items-end"
      >
        {/* Full-bleed Hero Artwork with gentle cinematic drift */}
        <div className="absolute inset-0 overflow-hidden">
          {!heroImgError ? (
            <motion.img
              src="/src/assets/images/hero_ramadhan_banyuwangi_1797210466867.jpg"
              alt="Ilustrasi 3D siswa Indonesia berbusana santun berkolaborasi membuat animasi bersama robot AI dengan lentera Ramadhan dan alam Banyuwangi"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              animate={{ scale: [1.01, 1.05, 1.01] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full h-full object-cover object-center will-change-transform"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-sky-950 via-[#070B14] to-amber-950" />
          )}
          {/* Measured Multi-Stop Cinema Scrim */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#070B14]/95 via-[#070B14]/80 to-[#070B14]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/40 to-[#070B14]/25" />
        </div>

        {/* Gentle Floating Ramadhan Lantern & Crescent Accent (Top-Right) */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:block absolute top-6 right-8 z-10 pointer-events-none opacity-85"
        >
          <svg viewBox="0 0 64 80" className="w-12 h-16 text-amber-300" fill="none">
            <line x1="32" y1="0" x2="32" y2="14" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.6" />
            <path d="M24 18h16l4 8H20l4-8Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.6" />
            <rect x="20" y="26" width="24" height="28" rx="4" fill="#070B14" fillOpacity="0.65" stroke="currentColor" strokeWidth="1.8" />
            <path d="M34 32a8 8 0 1 0 6 13A7 7 0 1 1 34 32Z" fill="currentColor" />
            <polygon points="39,35 40,38 43,38 40.5,40 41.5,43 39,41 36.5,43 37.5,40 35,38 38,38" fill="currentColor" />
            <path d="M23 54h18l-5 8h-8l-5-8Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </motion.div>

        {/* Cinema Letterbox Content + Animated Student Mission Card */}
        <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 space-y-5">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium text-amber-300 tracking-wide"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 text-amber-300 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M14.5 3.5a7.5 7.5 0 1 0 6 12.1A6.5 6.5 0 0 1 14.5 3.5Z"
                  fill="currentColor"
                />
                <path
                  d="M18 5.2l.65 1.35L20 7.2l-1.35.65L18 9.2l-.65-1.35L16 7.2l1.35-.65L18 5.2Z"
                  fill="currentColor"
                />
              </svg>
              <span>
                Holiday Learning Class Batch 2 · Menyambut Ramadhan Penuh Kebaikan · Banyuwangi
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="text-3xl sm:text-5xl lg:text-[50px] font-bold tracking-tight text-white leading-[1.08] text-balance"
            >
              Studio Desain Grafis &amp; Animasi Digital Berbasis AI
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl"
            >
              Menyambut Ramadhan Penuh Kebaikan lewat Karya Animasi AI untuk 25 siswa Fase B &amp; C
              (kelas 5–9). Ayo racik perintah AI (prompt) sendiri—mulai dari karakter pahlawan
              santun 3D untuk Gemini Gambar &amp; Canvas, cerita kebaikan 5 adegan, sampai video di
              Google Flow!
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              className="flex flex-wrap items-center gap-3.5 pt-2"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigateStage(nextStage.id)}
                className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {completedStages.length === 0
                    ? 'Mulai Misi 01: Diagnosis'
                    : completedStages.length === LEARNING_STAGES.length
                    ? 'Lihat Kembali Karya & Evaluasi'
                    : `Lanjut Misi ${nextStage.nomor}: ${nextStage.judul}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenMaterials}
                className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 text-white border border-white/20 text-sm sm:text-base font-semibold hover:bg-white/15 backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Clapperboard className="w-4 h-4 text-sky-300" />
                <span>Buka Materi &amp; Lab Prompt</span>
              </motion.button>
            </motion.div>
          </div>

          {/* Interactive Live Student Director Ring Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            whileHover={{ y: -3 }}
            className="lg:col-span-5 bg-[#0F172A]/85 backdrop-blur-xl border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 96 96" className="w-24 h-24 -rotate-90" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="8"
                  />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#FBBF24"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    initial={{ strokeDashoffset: ringCircumference }}
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold text-white tabular-nums leading-none">
                    {completedStages.length}/8
                  </span>
                  <span className="text-[11px] font-medium text-amber-300 mt-1">Lencana</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-medium text-sky-300">Kartu Sutradara Muda</div>
                <div className="text-lg font-bold text-white truncate">{studentDisplayName}</div>
                <div className="text-xs sm:text-sm text-slate-300 truncate">{studentDisplaySchool}</div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Aman untuk Anak · Tanpa Foto atau Izin Wali</span>
              </span>
              <span className="font-mono font-bold text-amber-300 tabular-nums">{progressPct}%</span>
            </div>
          </motion.div>
        </div>
      </motion.section>

      {/* 4-Column Animated Production Slate Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Jadwal Belajar',
            value: '30–31 Des 2026',
            sub: '2 Hari Seru Liburan',
            color: 'text-white',
            Icon: CalendarDays,
            iconColor: 'text-amber-300',
            onClick: () => onNavigateStage('diagnosis'),
          },
          {
            label: 'Teman Sekelas',
            value: `${participants.length} Peserta`,
            sub: 'Siswa Kelas 5–9 Banyuwangi',
            color: 'text-white',
            Icon: Users,
            iconColor: 'text-sky-300',
            onClick: () => onNavigateStage('diagnosis'),
          },
          {
            label: 'Tokoh 3D Kamu',
            value: activeCharacter ? activeCharacter.namaKarakter : 'Belum Diracik',
            sub: activeCharacter ? activeCharacter.imajinasi : 'Klik untuk racik prompt',
            color: 'text-amber-300',
            Icon: Sparkles,
            iconColor: 'text-amber-300',
            onClick: () => onNavigateStage('selfie_superhero'),
          },
          {
            label: 'Judul Ceritamu',
            value: activeStoryboard ? activeStoryboard.judulCerita : '5 Adegan Seru',
            sub: activeStoryboard ? 'Storyboard siap tayangkan' : 'Klik untuk rancang cerita',
            color: 'text-sky-300',
            Icon: Compass,
            iconColor: 'text-emerald-300',
            onClick: () => onNavigateStage('storyboard'),
          },
        ].map((item, idx) => (
          <motion.button
            key={item.label}
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 * idx, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4, scale: 1.015 }}
            whileTap={{ scale: 0.985 }}
            onClick={item.onClick}
            className="group bg-[#0F172A]/90 border border-white/10 hover:border-amber-400/50 rounded-2xl p-5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm text-slate-300">{item.label}</div>
              <item.Icon
                className={`w-4 h-4 ${item.iconColor} group-hover:scale-110 group-hover:rotate-6 transition-transform shrink-0`}
              />
            </div>
            <div className={`text-lg sm:text-xl font-bold mt-1.5 tabular-nums truncate ${item.color}`}>
              {item.value}
            </div>
            <div className="text-xs sm:text-sm text-slate-400 mt-0.5 truncate">{item.sub}</div>
          </motion.button>
        ))}
      </section>

      {/* 8-Stage Interactive Animated Director Mission Map */}
      <section className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
              <motion.span
                animate={{ rotate: [-4, 4, -4] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <Trophy className="w-6 h-6 text-amber-400" />
              </motion.span>
              <span>Peta Misi Sutradara Muda (8 Lencana)</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 mt-1">
              Pilih hari belajar atau klik kartu misi mana saja untuk menyalakan seluruh lencanamu!
            </p>
          </div>

          {/* Interactive Day Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-white/10 rounded-xl">
            {(['all', 'Hari 1', 'Hari 2'] as const).map((tab) => {
              const active = dayFilter === tab;
              const label =
                tab === 'all' ? 'Semua (8)' : tab === 'Hari 1' ? 'Hari 1 · Ide & Tokoh' : 'Hari 2 · Video';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDayFilter(tab)}
                  className={`relative px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="missionDayFilterBg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-amber-400 rounded-lg"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* GPU-accelerated Animated Progress Track */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
            <span className="text-slate-300">Perjalanan Misi Kelas</span>
            <span className="text-amber-300 tabular-nums">
              {completedStages.length} / 8 Lencana Terkumpul ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: Math.max(0.04, completedStages.length / LEARNING_STAGES.length) }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="h-full w-full origin-left bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 rounded-full"
            />
          </div>
        </div>

        {/* Mission Grid with AnimatePresence */}
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredStages.map((stage, idx) => {
              const done = completedStages.includes(stage.id);
              const isNext = !done && nextStage.id === stage.id;
              const badgeTitle = MISSION_BADGES[stage.id];
              const StageIcon = STAGE_ICONS[stage.id];
              return (
                <motion.button
                  key={stage.id}
                  layout
                  type="button"
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25, delay: idx * 0.03 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigateStage(stage.id)}
                  className={`group min-h-[154px] flex flex-col justify-between gap-3 p-5 rounded-2xl border text-left transition-colors cursor-pointer ${
                    done
                      ? 'bg-emerald-500/15 border-emerald-400/50 hover:border-emerald-300'
                      : isNext
                      ? 'bg-amber-400/10 border-amber-400/70 hover:bg-amber-400/15'
                      : 'bg-[#070B14]/75 border-white/15 hover:bg-[#111A2E] hover:border-sky-400/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 group-hover:-rotate-3 ${
                          done
                            ? 'bg-emerald-400/20 text-emerald-300'
                            : isNext
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/10 text-sky-300'
                        }`}
                      >
                        <StageIcon className="w-4 h-4" />
                      </span>
                      <div className="text-xs font-mono font-semibold text-amber-300 tabular-nums">
                        Misi {stage.nomor} · {stage.hari}
                      </div>
                    </div>
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" aria-label="Lencana terbuka" />
                    ) : (
                      <Lock
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isNext ? 'text-amber-300' : 'text-slate-500 group-hover:text-sky-300'
                        }`}
                        aria-label="Misi siap dimulai"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
                      {stage.judul}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {stage.singkat}
                    </div>
                  </div>

                  <div
                    className={`text-xs font-semibold pt-2 border-t border-white/10 flex items-center justify-between ${
                      done
                        ? 'text-emerald-300'
                        : isNext
                        ? 'text-amber-300'
                        : 'text-slate-400 group-hover:text-sky-300'
                    }`}
                  >
                    <span>{isNext ? `Berikutnya · ${badgeTitle}` : `Lencana: ${badgeTitle}`}</span>
                    <motion.span
                      animate={isNext ? { x: [0, 4, 0] } : undefined}
                      transition={isNext ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
                      className="inline-flex"
                    >
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </motion.span>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* Interactive 4-Speaker Quick Launch Strip */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <span>Materi Seru 4 Kakak Pemateri (Klik untuk Latihan Prompt)</span>
          </h2>
          <button
            type="button"
            onClick={onOpenMaterials}
            className="text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>Lihat Semua Materi</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SPEAKER_MODULES.map((mod, idx) => (
            <motion.button
              key={mod.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.04 * idx }}
              whileHover={{ y: -4, scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              onClick={onOpenMaterials}
              className="group bg-[#0F172A]/90 border border-white/10 hover:border-sky-400/50 rounded-2xl p-5 text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-sky-300 tabular-nums">
                  {mod.durasiMenit} Menit · {mod.pemateri}
                </div>
                <div className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
                  {mod.judul}
                </div>
                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{mod.subjudul}</p>
              </div>
              <div className="text-xs font-semibold text-amber-300 inline-flex items-center gap-1 pt-2 border-t border-white/10">
                <span>Buka Lab Prompt</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
};
