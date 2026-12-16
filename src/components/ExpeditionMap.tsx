import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clapperboard,
  ClipboardCheck,
  Compass,
  Film,
  Flag,
  Lock,
  MapPin,
  Palette,
  Presentation,
  Scissors,
  Sparkles,
} from 'lucide-react';
import type { CharacterRecord, LearningStageId } from '../types/studio.ts';
import { isStageUnlocked, MISSION_BADGES } from '../data/curriculum.ts';

export interface StageSummary {
  id: LearningStageId;
  nomor: string;
  judul: string;
  singkat: string;
  hari: string;
}

interface ExpeditionMapProps {
  stages: StageSummary[];
  completedStages: LearningStageId[];
  nextStage: StageSummary;
  dayFilter: 'all' | 'Hari 1' | 'Hari 2';
  activeCharacter?: CharacterRecord | null;
  studentDisplayName: string;
  onNavigateStage: (stage: LearningStageId) => void;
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

const STAGE_LANDMARKS: Record<
  LearningStageId,
  { pos: string; terrain: string; lore: string }
> = {
  diagnosis: {
    pos: 'Pos 1 · Basecamp Diagnosis',
    terrain: 'Gerbang Awal Banyuwangi',
    lore: 'Ukur kemampuan awal & pilih minat kreasimu sebelum berangkat berpetualang.',
  },
  selfie_superhero: {
    pos: 'Pos 2 · Gerbang Pantai Boom',
    terrain: 'Pesisir Lentera Timur',
    lore: 'Racik prompt tokoh pahlawan santun 3D untuk dijalankan di Gemini.',
  },
  character_design: {
    pos: 'Pos 3 · Bengkel Tokoh 3D',
    terrain: 'Kawah Kreatif Ijen',
    lore: 'Kunci kostum, 3 warna inti, dan kalimat kunci tokohmu agar konsisten.',
  },
  storyboard: {
    pos: 'Pos 4 · Lembah Cerita',
    terrain: 'Hutan Ide Alas Purwo',
    lore: 'Susun petualangan 5 adegan penuh nilai kebaikan bersama tokoh utamamu.',
  },
  google_flow: {
    pos: 'Pos 5 · Menara Google Flow',
    terrain: 'Bukit Animasi Hari 2',
    lore: 'Ubah gambar dan prompt adegan menjadi klip video bergerak dengan kamera sinematik.',
  },
  video_editing: {
    pos: 'Pos 6 · Ruang Editing Klip',
    terrain: 'Studio Timeline Savana',
    lore: 'Rangkai 5 klip video, narasi suara, subtitel, dan musik latar yang harmonis.',
  },
  presentasi: {
    pos: 'Pos 7 · Panggung Layar Tancap',
    terrain: 'Alun-Alun Blambangan',
    lore: 'Siapkan skrip presentasi 2 menit untuk memamerkan film animasi karyamu.',
  },
  evaluasi: {
    pos: 'Pos 8 · Puncak Wisuda',
    terrain: 'Mercusuar Sutradara Muda',
    lore: 'Tuntaskan posttest & refleksi perjalanan untuk menyandang gelar Sutradara Utama.',
  },
};

// Coordinates on a 1000x520 parchment map canvas (Pos 1-4 top ridge left->right, Pos 5-8 southern islands right->left)
const MAP_COORDS: Record<LearningStageId, { x: number; y: number; xPct: string; yPct: string }> = {
  diagnosis: { x: 145, y: 135, xPct: '14.5%', yPct: '26%' },
  selfie_superhero: { x: 380, y: 95, xPct: '38%', yPct: '18.3%' },
  character_design: { x: 620, y: 140, xPct: '62%', yPct: '26.9%' },
  storyboard: { x: 855, y: 100, xPct: '85.5%', yPct: '19.2%' },
  google_flow: { x: 855, y: 365, xPct: '85.5%', yPct: '70.2%' },
  video_editing: { x: 620, y: 405, xPct: '62%', yPct: '77.9%' },
  presentasi: { x: 380, y: 360, xPct: '38%', yPct: '69.2%' },
  evaluasi: { x: 145, y: 395, xPct: '14.5%', yPct: '76%' },
};

const FULL_ROUTE_PATH =
  'M 145 135 C 235 78, 295 85, 380 95 C 465 105, 535 150, 620 140 C 705 130, 785 85, 855 100 C 940 118, 945 335, 855 365 C 775 392, 705 415, 620 405 C 535 395, 465 350, 380 360 C 295 370, 225 410, 145 395';

// Subtle golden sparkles near sky/sea margins on the parchment
const MAP_SPARKLES: { cx: number; cy: number; r: number; delay: number }[] = [
  { cx: 74, cy: 48, r: 2.0, delay: 0.2 },
  { cx: 265, cy: 42, r: 1.7, delay: 1.1 },
  { cx: 500, cy: 36, r: 2.2, delay: 0.6 },
  { cx: 735, cy: 44, r: 1.8, delay: 1.7 },
  { cx: 924, cy: 58, r: 2.0, delay: 0.9 },
];

export const ExpeditionMap: React.FC<ExpeditionMapProps> = ({
  stages,
  completedStages,
  nextStage,
  dayFilter,
  activeCharacter,
  studentDisplayName,
  onNavigateStage,
}) => {
  const [inspectedStageId, setInspectedStageId] = useState<LearningStageId>(nextStage.id);
  const [lockedNoticeStage, setLockedNoticeStage] = useState<StageSummary | null>(null);
  const [mapImgError, setMapImgError] = useState(false);

  useEffect(() => {
    setInspectedStageId(nextStage.id);
    setLockedNoticeStage(null);
  }, [nextStage.id]);

  const inspectedStage = useMemo(
    () => stages.find((s) => s.id === inspectedStageId) || nextStage,
    [stages, inspectedStageId, nextStage]
  );

  const explorerTargetId =
    completedStages.length >= stages.length ? 'evaluasi' : nextStage.id;
  const explorerCoord = MAP_COORDS[explorerTargetId];
  const explorerColor = activeCharacter?.paletWarna?.[0] || '#FBBF24';

  const routeProgress = useMemo(() => {
    if (completedStages.length === 0) return 0.04;
    if (completedStages.length >= stages.length) return 1;
    let furthestIndex = 0;
    stages.forEach((s, i) => {
      if (completedStages.includes(s.id)) furthestIndex = i;
    });
    return Math.min(1, Math.max(0.08, (furthestIndex + 0.5) / (stages.length - 1)));
  }, [completedStages, stages]);

  const inspectedLandmark = STAGE_LANDMARKS[inspectedStage.id];
  const inspectedDone = completedStages.includes(inspectedStage.id);
  const inspectedUnlocked = isStageUnlocked(inspectedStage.id, completedStages);
  const inspectedBadge = MISSION_BADGES[inspectedStage.id];

  const handleStageClick = (stage: StageSummary) => {
    if (!isStageUnlocked(stage.id, completedStages)) {
      setInspectedStageId(stage.id);
      setLockedNoticeStage(stage);
      return;
    }
    setLockedNoticeStage(null);
    onNavigateStage(stage.id);
  };

  return (
    <div className="space-y-4">
      {/* DESKTOP / TABLET REAL PARCHMENT PAPER EXPEDITION MAP (md+) */}
      <div className="hidden md:block rounded-2xl overflow-hidden border-2 border-[#7C5329]/70 bg-[#E6D3AE] shadow-[0_18px_50px_rgba(0,0,0,0.55)] select-none">
        <div className="relative h-[565px] overflow-hidden bg-gradient-to-br from-[#EFE1C4] via-[#E3CEA4] to-[#D4B987]">
          {/* Real Generated Vintage Parchment Paper Map Artwork */}
          {!mapImgError && (
            <img
              src="/src/assets/images/parchment_adventure_map_1797394997293.jpg"
              alt="Peta kertas perkamen petualangan kepulauan Banyuwangi"
              onError={() => setMapImgError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
            />
          )}

          {/* Subtle Paper Fold Creases & Aged Edge Vignette Overlays */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none shadow-[inset_0_0_55px_rgba(62,36,12,0.38)]"
          />
          {/* Realistic Horizontal & Vertical Paper Fold Creases */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-r from-[#3E240C]/20 via-white/25 to-[#3E240C]/15 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-1/4 w-[1px] bg-[#3E240C]/12 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-3/4 w-[1px] bg-[#3E240C]/12 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-gradient-to-b from-[#3E240C]/20 via-white/20 to-[#3E240C]/12 pointer-events-none"
          />

          {/* Interactive Sepia Ink Route, Sailboat, Waves, Lantern & Sparkles SVG */}
          <svg
            viewBox="0 0 1000 520"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <linearGradient id="inkRouteGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#047857" />
                <stop offset="55%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#9F1239" />
              </linearGradient>
              <radialGradient id="ijenInkGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0284C7" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="lanternPaperGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Subtle Sunbeam / Magic Sparkles on Parchment */}
            {MAP_SPARKLES.map((sp, idx) => (
              <motion.circle
                key={idx}
                cx={sp.cx}
                cy={sp.cy}
                r={sp.r}
                fill="#B45309"
                animate={{ opacity: [0.15, 0.65, 0.15], scale: [0.85, 1.25, 0.85] }}
                transition={{
                  duration: 3.4,
                  delay: sp.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}

            {/* Kawah Ijen Volcanic Peak Shimmer */}
            <motion.circle
              cx="638"
              cy="192"
              r="24"
              fill="url(#ijenInkGlow)"
              animate={{ opacity: [0.3, 0.75, 0.3], scale: [0.95, 1.15, 0.95] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Animated Ink Ripples & Sea Waves across Central Strait */}
            <motion.path
              d="M 215 276 Q 260 267 305 276 T 395 276 T 485 276 T 575 276"
              fill="none"
              stroke="rgba(30,64,95,0.35)"
              strokeWidth="1.8"
              strokeLinecap="round"
              animate={{ x: [0, 16, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.path
              d="M 435 292 Q 480 283 525 292 T 615 292 T 705 292 T 785 292"
              fill="none"
              stroke="rgba(30,64,95,0.28)"
              strokeWidth="1.8"
              strokeLinecap="round"
              animate={{ x: [0, -16, 0] }}
              transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Animated Nusantara Sailboat Gliding Across the Parchment Strait */}
            <motion.g
              animate={{ x: [235, 715, 235] }}
              transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
            >
              <motion.g
                animate={{ y: [280, 276, 280], rotate: [-2.5, 2.5, -2.5] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                {/* Water Wake Line */}
                <line
                  x1="-20"
                  y1="7"
                  x2="24"
                  y2="7"
                  stroke="rgba(30,58,95,0.55)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                {/* Wooden Phinisi Hull */}
                <path
                  d="M -13 0 L 15 0 L 10 6.5 L -9 6.5 Z"
                  fill="#78350F"
                  stroke="#3E1D07"
                  strokeWidth="1.1"
                />
                {/* Mast & Cloth Sails */}
                <line x1="1" y1="-17" x2="1" y2="0" stroke="#3E1D07" strokeWidth="1.5" />
                <path d="M 2 -16 L 13 -2 L 2 -2 Z" fill="#FFFBEB" stroke="#78350F" strokeWidth="0.8" />
                <path d="M 0 -13 L -9 -2 L 0 -2 Z" fill="#D97706" stroke="#78350F" strokeWidth="0.8" />
              </motion.g>
            </motion.g>

            {/* Cartographer Strait Banner Label */}
            <g opacity="0.82">
              <text
                x="500"
                y="254"
                textAnchor="middle"
                fill="#3E240C"
                fontSize="10.5"
                fontFamily="serif"
                fontStyle="italic"
                fontWeight="bold"
                letterSpacing="2.2"
              >
                SELAT BANYUWANGI · HARI I (POS 1–4) ✦ HARI II (POS 5–8)
              </text>
            </g>

            {/* Base Hand-Drawn Sepia Ink Dashed Trail */}
            <path
              d={FULL_ROUTE_PATH}
              fill="none"
              stroke="rgba(92,52,24,0.48)"
              strokeWidth="4.5"
              strokeDasharray="9 8"
              strokeLinecap="round"
            />

            {/* Animated Ink Progress Trail */}
            <motion.path
              d={FULL_ROUTE_PATH}
              fill="none"
              stroke="url(#inkRouteGrad)"
              strokeWidth="5.2"
              strokeLinecap="round"
              initial={{ pathLength: 0.04 }}
              animate={{ pathLength: routeProgress }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Travelling Ink Pulse */}
            <motion.path
              d={FULL_ROUTE_PATH}
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="2.2"
              strokeDasharray="10 140"
              strokeLinecap="round"
              animate={{ strokeDashoffset: [0, -300] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
              opacity={0.85}
            />

            {/* Swaying Ramadhan Paper Lantern on Right Margin */}
            <motion.g
              animate={{ y: [0, -3, 0], opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle cx="946" cy="252" r="24" fill="url(#lanternPaperGlow)" />
              <line x1="946" y1="222" x2="946" y2="236" stroke="#78350F" strokeWidth="1.4" />
              <rect x="939" y="236" width="14" height="19" rx="3" fill="#451A03" stroke="#D97706" strokeWidth="1.4" />
              <circle cx="946" cy="245" r="3.2" fill="#FDE68A" />
            </motion.g>
          </svg>

          {/* Animated Sepia Brass Compass Rose (Center-Left Watermark) */}
          <motion.div
            aria-hidden="true"
            animate={{ rotate: [0, 8, -5, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-6 top-1/2 -translate-y-1/2 pointer-events-none text-[#5C3418]/45"
          >
            <Compass className="w-14 h-14" />
          </motion.div>

          {/* Subtle Drifting Parchment Cloud Shadows */}
          <motion.div
            aria-hidden="true"
            animate={{ x: [-18, 22, -18], opacity: [0.14, 0.28, 0.14] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-6 left-1/4 w-40 h-8 rounded-full bg-white/60 blur-xl pointer-events-none"
          />
          <motion.div
            aria-hidden="true"
            animate={{ x: [18, -18, 18], opacity: [0.12, 0.24, 0.12] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute bottom-14 right-1/4 w-44 h-10 rounded-full bg-amber-100/60 blur-xl pointer-events-none"
          />

          {/* Red Wax Seal Cartographer Stamp (Bottom Right Corner inside Parchment) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex absolute bottom-3 right-4 z-10 w-12 h-12 rounded-full bg-gradient-to-br from-rose-700 to-red-900 border-2 border-red-950/60 shadow-md items-center justify-center text-amber-200 pointer-events-none rotate-12 opacity-85"
          >
            <Award className="w-5 h-5" />
          </div>

          {/* Animated Explorer Token Marker floating above the active mission */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              left: explorerCoord.xPct,
              top: explorerCoord.yPct,
            }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
          >
            <motion.div
              animate={{ y: [-35, -43, -35] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="flex flex-col items-center"
            >
              <div className="px-3 py-1 rounded-lg bg-[#2C1810]/95 border border-amber-400 text-xs font-bold text-amber-200 whitespace-nowrap shadow-lg flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0 border border-white/60"
                  style={{ backgroundColor: explorerColor }}
                />
                <span>
                  {activeCharacter?.namaKarakter || studentDisplayName.split(' ')[0]} · Di Sini
                </span>
              </div>
              <div className="w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-[#2C1810]/95" />
            </motion.div>
          </motion.div>

          {/* 8 Interactive Wax-Seal & Parchment Note Checkpoints */}
          {stages.map((stage, stageIdx) => {
            const coord = MAP_COORDS[stage.id];
            const done = completedStages.includes(stage.id);
            const unlocked = isStageUnlocked(stage.id, completedStages);
            const isNext = !done && nextStage.id === stage.id;
            const isInspected = inspectedStage.id === stage.id;
            const prevStage = stageIdx > 0 ? stages[stageIdx - 1] : null;
            const dimmed = dayFilter !== 'all' && stage.hari !== dayFilter;
            const StageIcon = STAGE_ICONS[stage.id];
            const landmark = STAGE_LANDMARKS[stage.id];

            return (
              <div
                key={stage.id}
                style={{ left: coord.xPct, top: coord.yPct }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 transition-opacity duration-300 ${
                  dimmed ? 'opacity-40 hover:opacity-95' : 'opacity-100'
                }`}
              >
                <motion.button
                  type="button"
                  onClick={() => handleStageClick(stage)}
                  onMouseEnter={() => setInspectedStageId(stage.id)}
                  onFocus={() => setInspectedStageId(stage.id)}
                  whileHover={unlocked ? { scale: 1.06, y: -3 } : { scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  aria-disabled={!unlocked}
                  className={`group relative flex flex-col items-center focus:outline-none ${
                    unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                  aria-label={`${landmark.pos}: ${stage.judul}${unlocked ? '' : ' (Terkunci)'}`}
                >
                  {/* Pulsing Golden Seal Halo for the Active Next Mission */}
                  {isNext && (
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.55, 1], opacity: [0.7, 0, 0.7] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                      className="absolute top-0 w-12 h-12 rounded-full border-2 border-amber-700 pointer-events-none"
                    />
                  )}

                  {/* Wax-Seal / Brass Pin Marker */}
                  <div
                    className={`relative w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-colors shadow-[0_6px_14px_rgba(44,24,16,0.35)] ${
                      done
                        ? 'bg-emerald-700 border-emerald-200 text-white'
                        : isNext
                        ? 'bg-amber-600 border-[#FFF7E6] text-white'
                        : !unlocked
                        ? 'bg-[#362C25]/90 border-[#A69278] text-[#D8C9B4]'
                        : isInspected
                        ? 'bg-sky-700 border-sky-200 text-white'
                        : 'bg-[#3B2313] border-[#E7CFA3] text-amber-200 group-hover:bg-[#5C3418]'
                    }`}
                  >
                    {unlocked ? <StageIcon className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                    <span
                      className={`absolute -top-2 -right-2 w-6 h-6 rounded-full text-xs font-mono font-bold flex items-center justify-center border shadow-sm ${
                        done
                          ? 'bg-emerald-950 border-emerald-200 text-emerald-200'
                          : isNext
                          ? 'bg-[#2C1810] border-amber-300 text-amber-200'
                          : !unlocked
                          ? 'bg-[#271F1A] border-[#A69278] text-[#E5D6C1]'
                          : 'bg-[#2C1810] border-[#D4B483] text-[#FDE68A]'
                      }`}
                    >
                      {stage.nomor}
                    </span>
                  </div>

                  {/* Crisp Warm Parchment Label Plaque with High-Contrast Espresso Ink */}
                  <div
                    className={`mt-2 w-[158px] lg:w-[204px] px-3 py-2.5 rounded-xl border backdrop-blur-sm text-center shadow-[0_6px_16px_rgba(44,24,16,0.22)] transition-colors ${
                      done
                        ? 'bg-[#ECFDF5]/95 border-emerald-700/60'
                        : isNext
                        ? 'bg-[#FFFBEB]/95 border-amber-700/80'
                        : !unlocked
                        ? 'bg-[#EAE0CE]/90 border-[#8C7A63]/65 opacity-90'
                        : isInspected
                        ? 'bg-[#F0F9FF]/95 border-sky-700/70'
                        : 'bg-[#FAF0DC]/95 border-[#8C5E34]/55 group-hover:border-[#5C3418]'
                    }`}
                  >
                    <div
                      className={`text-xs font-mono font-bold truncate ${
                        done ? 'text-emerald-800' : !unlocked ? 'text-[#6B4A2B]' : 'text-[#854D0E]'
                      }`}
                    >
                      {landmark.pos}
                    </div>
                    <div className="text-[13px] lg:text-sm font-bold text-[#29170B] truncate mt-0.5 group-hover:text-amber-800 transition-colors">
                      {stage.judul}
                    </div>
                    <div className="text-xs mt-0.5 flex items-center justify-center gap-1 truncate font-semibold">
                      {done ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="text-emerald-800">Lencana Terbuka</span>
                        </>
                      ) : isNext ? (
                        <span className="text-amber-800">Misi Berikutnya</span>
                      ) : !unlocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5 text-[#78350F] shrink-0" />
                          <span className="text-[#6B4423]">
                            Buka Pos {prevStage?.nomor || '01'} dulu
                          </span>
                        </>
                      ) : (
                        <span className="text-[#5C3418]">{stage.hari}</span>
                      )}
                    </div>
                  </div>
                </motion.button>
              </div>
            );
          })}
        </div>

        {/* Classic Parchment Cartography Map Legend Bar */}
        <div className="border-t border-[#8C5E34]/45 bg-[#DFC99B] px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#2C1810]">
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <span className="font-mono font-bold text-[#78350F] uppercase tracking-wider">
              Legenda Peta
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-md bg-emerald-700 border border-emerald-200 inline-block" />
              <span>Pos Selesai</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-md bg-amber-600 border border-white inline-block" />
              <span>Pos Aktif</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#5C3418]" />
              <span>Terkunci (Urut dari Pos 01)</span>
            </span>
          </div>
          <div className="font-mono font-semibold text-xs text-[#5C3418]">
            Wajib berurutan: Pos 01 Basecamp → Pos 08 Puncak Wisuda
          </div>
        </div>
      </div>

      {/* MOBILE PARCHMENT PAPER WINDING TRAIL MAP (< md) */}
      <div className="md:hidden relative rounded-2xl p-4 pl-8 space-y-3 border-2 border-[#8C5E34]/60 bg-gradient-to-b from-[#EFE1C4] via-[#E5D1A7] to-[#D8BF8E] shadow-lg">
        <div
          aria-hidden="true"
          className="absolute left-5 top-6 bottom-6 w-0.5 bg-[#8C5E34]/35"
        />
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: routeProgress }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-5 top-6 bottom-6 w-0.5 origin-top bg-gradient-to-b from-emerald-700 via-amber-700 to-rose-800"
        />

        {stages
          .filter((s) => dayFilter === 'all' || s.hari === dayFilter)
          .map((stage) => {
            const done = completedStages.includes(stage.id);
            const unlocked = isStageUnlocked(stage.id, completedStages);
            const isNext = !done && nextStage.id === stage.id;
            const stageIdx = stages.findIndex((s) => s.id === stage.id);
            const prevStage = stageIdx > 0 ? stages[stageIdx - 1] : null;
            const StageIcon = STAGE_ICONS[stage.id];
            const landmark = STAGE_LANDMARKS[stage.id];
            const badgeTitle = MISSION_BADGES[stage.id];

            return (
              <motion.button
                key={stage.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => handleStageClick(stage)}
                aria-disabled={!unlocked}
                className={`relative w-full text-left rounded-2xl p-4 border transition-colors shadow-sm ${
                  done
                    ? 'bg-[#ECFDF5]/95 border-emerald-700/60 cursor-pointer'
                    : isNext
                    ? 'bg-[#FFFBEB]/95 border-amber-700/80 cursor-pointer'
                    : !unlocked
                    ? 'bg-[#E9DEC8]/85 border-[#8C7A63]/50 opacity-85 cursor-not-allowed'
                    : 'bg-[#FAF0DC]/95 border-[#8C5E34]/45 cursor-pointer'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[20px] top-6 w-4 h-4 rounded-full border-2 ${
                    done
                      ? 'bg-emerald-700 border-emerald-100'
                      : isNext
                      ? 'bg-amber-600 border-white'
                      : 'bg-[#3B2313] border-[#E7CFA3]'
                  }`}
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-emerald-700 text-white'
                          : isNext
                          ? 'bg-amber-600 text-white'
                          : !unlocked
                          ? 'bg-[#4B3B31] text-[#D8C9B4]'
                          : 'bg-[#3B2313] text-amber-200'
                      }`}
                    >
                      {unlocked ? <StageIcon className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-bold text-[#854D0E]">
                        {landmark.pos} · {stage.hari}
                      </div>
                      <div className="text-base font-bold text-[#29170B] mt-0.5">{stage.judul}</div>
                      <p className="text-xs sm:text-sm text-[#4A2D16] mt-1 leading-relaxed">{landmark.lore}</p>
                      <div className="text-xs font-bold mt-1.5 flex items-center gap-1.5">
                        {!unlocked ? (
                          <span className="text-[#78350F] inline-flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>Terkunci · Selesaikan Pos {prevStage?.nomor || '01'} terlebih dahulu</span>
                          </span>
                        ) : (
                          <span className="text-emerald-800">Lencana: {badgeTitle}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {unlocked ? (
                    <ArrowRight className="w-4 h-4 text-[#78350F] shrink-0 mt-1" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#78350F] shrink-0 mt-1" />
                  )}
                </div>
              </motion.button>
            );
          })}
      </div>

      {/* Inline Guided Sequential Notice when clicking a locked Pos */}
      {lockedNoticeStage && (
        <div
          role="status"
          className="rounded-2xl bg-amber-500/15 border border-amber-400/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 text-xs sm:text-sm text-amber-100">
            <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-300">
                Pos {lockedNoticeStage.nomor} ({lockedNoticeStage.judul}) masih terkunci!
              </span>{' '}
              Petualangan harus berjalan berurutan mulai dari Pos 01. Yuk selesaikan{' '}
              <span className="font-bold text-white">
                Pos {nextStage.nomor}: {nextStage.judul}
              </span>{' '}
              terlebih dahulu.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateStage(nextStage.id)}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Mulai Pos {nextStage.nomor}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Map Inspector Banner (Desktop & Tablet quick preview of hovered/active checkpoint) */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#070B14] border border-white/15 px-5 py-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              !inspectedUnlocked
                ? 'bg-slate-800/80 border-slate-600 text-slate-300'
                : 'bg-amber-400/15 border-amber-400/30 text-amber-300'
            }`}
          >
            {!inspectedUnlocked ? (
              <Lock className="w-5 h-5 text-amber-300" />
            ) : inspectedDone ? (
              <Flag className="w-5 h-5 text-emerald-300" />
            ) : (
              <MapPin className="w-5 h-5" />
            )}
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-mono text-amber-300 flex flex-wrap items-center gap-2">
              <span>{inspectedLandmark.pos}</span>
              <span className="text-slate-500">·</span>
              <span className="text-sky-300">{inspectedLandmark.terrain}</span>
              <span className="text-slate-500">·</span>
              <span className={inspectedDone ? 'text-emerald-300' : 'text-slate-300'}>
                Lencana: {inspectedBadge}
              </span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white">
              Misi {inspectedStage.nomor}: {inspectedStage.judul}
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              {!inspectedUnlocked
                ? `Terkunci — selesaikan Pos ${nextStage.nomor} (${nextStage.judul}) terlebih dahulu untuk membuka pos ini.`
                : inspectedLandmark.lore}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            inspectedUnlocked ? onNavigateStage(inspectedStage.id) : onNavigateStage(nextStage.id)
          }
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>
            {!inspectedUnlocked
              ? `Mulai Pos ${nextStage.nomor}: ${nextStage.judul}`
              : inspectedDone
              ? 'Buka Kembali Pos Ini'
              : 'Berangkat ke Pos Ini'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
