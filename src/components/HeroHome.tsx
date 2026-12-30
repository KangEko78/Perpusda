import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  Compass,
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
import { getNextUnlockedStage, isStageUnlocked, LEARNING_STAGES } from '../data/curriculum.ts';
import { ExpeditionMap } from './ExpeditionMap.tsx';
import { DispusipLogo } from './DispusipLogo.tsx';

function getAdventureRank(completedCount: number): string {
  if (completedCount >= 9) return 'Sutradara Utama Ramadhan';
  if (completedCount >= 6) return 'Kreator Film Petualang';
  if (completedCount >= 2) return 'Peracik Pahlawan Muda';
  return 'Penjelajah Pemula';
}

interface HeroHomeProps {
  participants: ParticipantRecord[];
  activeParticipant: ParticipantRecord | null;
  activeDiagnosis?: DiagnosisRecord | null;
  activeCharacter?: CharacterRecord | null;
  activeStoryboard?: StoryboardRecord | null;
  completedStages: LearningStageId[];
  onNavigateStage: (stage: LearningStageId) => void;
  onOpenMaterials?: () => void;
  onOpenPassport?: () => void;
}

export const HeroHome: React.FC<HeroHomeProps> = ({
  participants,
  activeParticipant,
  activeDiagnosis,
  activeCharacter,
  activeStoryboard,
  completedStages,
  onNavigateStage,
  onOpenPassport,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [dayFilter, setDayFilter] = useState<'all' | 'Hari 1' | 'Hari 2'>('all');

  const progressPct = Math.round((completedStages.length / LEARNING_STAGES.length) * 100);
  const nextStage = getNextUnlockedStage(completedStages);
  const heroUnlocked = isStageUnlocked('selfie_superhero', completedStages);
  const storyUnlocked = isStageUnlocked('storyboard', completedStages);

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
              className="flex flex-wrap items-center gap-3.5"
            >
              <DispusipLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-amber-400/55 shadow-[0_4px_20px_rgba(251,191,36,0.22)]" />
              <div className="space-y-0.5">
                <div className="text-xs sm:text-sm font-semibold text-white tracking-wide">
                  DISPUSIP Kabupaten Banyuwangi
                </div>
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 text-amber-300 shrink-0"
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
                    Holiday Learning Class Batch 2 · Menyambut Ramadhan Penuh Kebaikan
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="text-3xl sm:text-5xl lg:text-[48px] font-bold tracking-tight text-white leading-[1.08] text-balance flex items-start gap-3"
            >
              <motion.span
                aria-hidden="true"
                animate={{ rotate: [0, 10, -8, 0] }}
                transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:inline-flex mt-1 w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 items-center justify-center shrink-0"
              >
                <Compass className="w-6 h-6" />
              </motion.span>
              <span>Ekspedisi Kreator Muda: Studio Animasi AI Banyuwangi</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl"
            >
              Menyambut Ramadhan Penuh Kebaikan lewat karya animasi AI untuk 25 penjelajah Fase B &amp; C
              (kelas 5–9). Ayo taklukkan {LEARNING_STAGES.length} pos di peta kertas petualangan—mulai dari Gerbang Basecamp,
              Flipbook Tokoh Muslim, meracik tokoh pahlawan santun 3D, cerita 5 adegan, hingga
              film di Google Flow!
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25 }}
              className="pt-1 text-xs sm:text-sm font-medium text-amber-300 flex items-center gap-2"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>
                Pilih pos langsung pada Peta Kertas Petualangan di bawah untuk memulai perjalananmu
              </span>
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
                    {completedStages.length}/{LEARNING_STAGES.length}
                  </span>
                  <span className="text-xs font-medium text-amber-300 mt-1">Lencana</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-medium text-sky-300">
                  Paspor Petualang · {getAdventureRank(completedStages.length)}
                </div>
                <div className="text-lg font-bold text-white truncate">{studentDisplayName}</div>
                <div className="text-xs sm:text-sm text-slate-300 truncate">{studentDisplaySchool}</div>
                {activeCharacter && (
                  <div className="text-xs font-semibold text-amber-300 truncate pt-0.5 flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block shrink-0"
                      style={{ backgroundColor: activeCharacter.paletWarna?.[0] || '#F59E0B' }}
                      aria-hidden="true"
                    />
                    <span className="truncate">Tokoh: {activeCharacter.namaKarakter}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Aman untuk Anak · Tanpa Foto atau Izin Wali</span>
              </span>
              <div className="flex items-center gap-2.5">
                {onOpenPassport && (
                  <button
                    type="button"
                    onClick={onOpenPassport}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-200 hover:bg-amber-400/25 font-semibold transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Buku Paspor</span>
                  </button>
                )}
                <span className="font-mono font-bold text-amber-300 tabular-nums">{progressPct}%</span>
              </div>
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
            sub: activeCharacter
              ? activeCharacter.imajinasi
              : heroUnlocked
              ? 'Klik untuk racik prompt'
              : `Terkunci · Mulai Pos ${nextStage.nomor} dulu`,
            color: 'text-amber-300',
            Icon: Sparkles,
            iconColor: 'text-amber-300',
            onClick: () => onNavigateStage(heroUnlocked ? 'selfie_superhero' : nextStage.id),
          },
          {
            label: 'Judul Ceritamu',
            value: activeStoryboard ? activeStoryboard.judulCerita : '5 Adegan Seru',
            sub: activeStoryboard
              ? 'Storyboard siap tayangkan'
              : storyUnlocked
              ? 'Klik untuk rancang cerita'
              : `Terkunci · Mulai Pos ${nextStage.nomor} dulu`,
            color: 'text-sky-300',
            Icon: Compass,
            iconColor: 'text-emerald-300',
            onClick: () => onNavigateStage(storyUnlocked ? 'storyboard' : nextStage.id),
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

      {/* 9-Stage Interactive Animated Director Mission Map */}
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
              <span>Peta Misi Sutradara Muda ({LEARNING_STAGES.length} Lencana)</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 mt-1">
              Semua Pos 01–09 sudah terbuka — klik pos mana saja untuk langsung praktik dan kumpulkan lencanamu!
            </p>
          </div>

          {/* Interactive Day Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-white/10 rounded-xl">
            {(['all', 'Hari 1', 'Hari 2'] as const).map((tab) => {
              const active = dayFilter === tab;
              const label =
                tab === 'all' ? `Semua (${LEARNING_STAGES.length})` : tab === 'Hari 1' ? 'Hari 1 · Ide & Tokoh' : 'Hari 2 · Video';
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
              {completedStages.length} / {LEARNING_STAGES.length} Lencana Terkumpul ({progressPct}%)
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

        {/* Interactive Animated Topographic Expedition Map */}
        <ExpeditionMap
          participantId={activeParticipant?.participantId || 'default'}
          stages={LEARNING_STAGES}
          completedStages={completedStages}
          nextStage={nextStage}
          dayFilter={dayFilter}
          activeCharacter={activeCharacter}
          studentDisplayName={studentDisplayName}
          onNavigateStage={onNavigateStage}
        />
      </section>
    </div>
  );
};
