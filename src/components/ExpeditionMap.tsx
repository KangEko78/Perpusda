import React, { useMemo, useState } from 'react';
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
  MapPin,
  Palette,
  Presentation,
  Scissors,
  Sparkles,
} from 'lucide-react';
import type { CharacterRecord, LearningStageId } from '../types/studio.ts';
import { MISSION_BADGES } from '../data/curriculum.ts';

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

// Coordinates on a 1000x520 SVG map canvas (winding S-curve: Pos 1-4 top left->right, Pos 5-8 bottom right->left)
const MAP_COORDS: Record<LearningStageId, { x: number; y: number; xPct: string; yPct: string }> = {
  diagnosis: { x: 130, y: 135, xPct: '13%', yPct: '26%' },
  selfie_superhero: { x: 375, y: 95, xPct: '37.5%', yPct: '18.3%' },
  character_design: { x: 625, y: 140, xPct: '62.5%', yPct: '26.9%' },
  storyboard: { x: 870, y: 100, xPct: '87%', yPct: '19.2%' },
  google_flow: { x: 870, y: 365, xPct: '87%', yPct: '70.2%' },
  video_editing: { x: 625, y: 405, xPct: '62.5%', yPct: '77.9%' },
  presentasi: { x: 375, y: 360, xPct: '37.5%', yPct: '69.2%' },
  evaluasi: { x: 130, y: 395, xPct: '13%', yPct: '76%' },
};

const FULL_ROUTE_PATH =
  'M 130 135 C 225 75, 290 85, 375 95 C 465 105, 535 150, 625 140 C 715 130, 795 85, 870 100 C 960 118, 965 335, 870 365 C 785 392, 710 415, 625 405 C 535 395, 465 350, 375 360 C 285 370, 215 410, 130 395';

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

  const inspectedStage = useMemo(
    () => stages.find((s) => s.id === inspectedStageId) || nextStage,
    [stages, inspectedStageId, nextStage]
  );

  // Active target for the animated explorer marker on the map
  const explorerTargetId =
    completedStages.length >= stages.length ? 'evaluasi' : nextStage.id;
  const explorerCoord = MAP_COORDS[explorerTargetId];
  const explorerColor = activeCharacter?.paletWarna?.[0] || '#FBBF24';

  // Route progress fraction (0.04 min so start beacon shows, 1 when all 8 done)
  const routeProgress = useMemo(() => {
    if (completedStages.length === 0) return 0.04;
    if (completedStages.length >= stages.length) return 1;
    // Find furthest sequential/highest index reached
    let furthestIndex = 0;
    stages.forEach((s, i) => {
      if (completedStages.includes(s.id)) furthestIndex = i;
    });
    return Math.min(1, Math.max(0.08, (furthestIndex + 0.5) / (stages.length - 1)));
  }, [completedStages, stages]);

  const inspectedLandmark = STAGE_LANDMARKS[inspectedStage.id];
  const inspectedDone = completedStages.includes(inspectedStage.id);
  const inspectedBadge = MISSION_BADGES[inspectedStage.id];

  return (
    <div className="space-y-4">
      {/* DESKTOP / TABLET ANIMATED TOPOGRAPHIC EXPEDITION MAP (md+) */}
      <div className="hidden md:block relative rounded-2xl overflow-hidden border border-white/15 bg-[#070B14] h-[520px] select-none">
        {/* Background Topographic Cartography, Mountains, Ocean & Animated Route SVG */}
        <svg
          viewBox="0 0 1000 520"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <radialGradient id="mapOceanGlow" cx="50%" cy="50%" r="70%">
              <stop offset="0%" stopColor="#0F1F3D" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#081020" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#050811" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="routeActiveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
            <linearGradient id="mountainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1E3A5F" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0B1324" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Deep Ocean / Archipelago Canvas */}
          <rect width="1000" height="520" fill="url(#mapOceanGlow)" />

          {/* Subtle Nautical Latitude / Longitude Map Grid */}
          <g stroke="rgba(148,163,184,0.08)" strokeWidth="1">
            <line x1="0" y1="130" x2="1000" y2="130" />
            <line x1="0" y1="260" x2="1000" y2="260" />
            <line x1="0" y1="390" x2="1000" y2="390" />
            <line x1="250" y1="0" x2="250" y2="520" />
            <line x1="500" y1="0" x2="500" y2="520" />
            <line x1="750" y1="0" x2="750" y2="520" />
          </g>

          {/* Stylized Topographic Island Contours */}
          <path
            d="M 40 70 Q 220 20 430 60 T 910 55 Q 975 110 950 220 Q 920 310 960 410 Q 860 485 640 465 T 120 465 Q 35 420 50 280 Z"
            fill="#0D192E"
            fillOpacity="0.55"
            stroke="rgba(56,189,248,0.14)"
            strokeWidth="1.5"
          />
          <path
            d="M 85 105 Q 250 55 460 95 T 870 95 Q 915 155 895 245 Q 875 340 905 400 Q 790 445 580 435 T 155 430 Q 85 375 95 255 Z"
            fill="none"
            stroke="rgba(251,191,36,0.09)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />

          {/* Gunung Ijen / Mountain Ridge Silhouettes */}
          <path
            d="M 540 245 L 615 168 L 665 210 L 710 175 L 775 245 Z"
            fill="url(#mountainGrad)"
          />
          <path
            d="M 210 265 L 275 198 L 325 235 L 365 205 L 420 265 Z"
            fill="url(#mountainGrad)"
          />

          {/* Subtle Animated Sea Waves near Pantai Boom */}
          <motion.path
            d="M 280 285 Q 320 275 360 285 T 440 285 T 520 285"
            fill="none"
            stroke="rgba(56,189,248,0.22)"
            strokeWidth="2"
            strokeLinecap="round"
            animate={{ x: [0, 14, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M 550 272 Q 590 262 630 272 T 710 272"
            fill="none"
            stroke="rgba(52,211,153,0.18)"
            strokeWidth="2"
            strokeLinecap="round"
            animate={{ x: [0, -14, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Zone Divider Banner Label inside Map Center */}
          <g opacity="0.65">
            <text
              x="500"
              y="246"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="11"
              fontFamily="monospace"
              letterSpacing="2"
            >
              WILAYAH KREATIF BANYUWANGI · HARI 1 (POS 1–4) ▸ HARI 2 (POS 5–8)
            </text>
          </g>

          {/* Base Dashed Cartographer Trail */}
          <path
            d={FULL_ROUTE_PATH}
            fill="none"
            stroke="rgba(148,163,184,0.28)"
            strokeWidth="5"
            strokeDasharray="10 9"
            strokeLinecap="round"
          />

          {/* Animated Glowing Completed Progress Trail */}
          <motion.path
            d={FULL_ROUTE_PATH}
            fill="none"
            stroke="url(#routeActiveGrad)"
            strokeWidth="5.5"
            strokeLinecap="round"
            initial={{ pathLength: 0.04 }}
            animate={{ pathLength: routeProgress }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Animated Travelling Light Pulse along the path */}
          <motion.path
            d={FULL_ROUTE_PATH}
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2"
            strokeDasharray="12 140"
            strokeLinecap="round"
            animate={{ strokeDashoffset: [0, -304] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
            opacity={0.7}
          />
        </svg>

        {/* Animated Brass Compass Rose (Center-Left Watermark) */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: [0, 8, -5, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none opacity-25 text-amber-300"
        >
          <Compass className="w-16 h-16" />
        </motion.div>

        {/* Drifting Subtle Ambient Cloud Shapes */}
        <motion.div
          aria-hidden="true"
          animate={{ x: [-12, 18, -12], opacity: [0.06, 0.12, 0.06] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-6 left-1/3 w-36 h-8 rounded-full bg-sky-200 blur-xl pointer-events-none"
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [14, -14, 14], opacity: [0.05, 0.1, 0.05] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-14 right-1/4 w-44 h-10 rounded-full bg-amber-200 blur-xl pointer-events-none"
        />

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
            animate={{ y: [-34, -42, -34] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center"
          >
            <div
              className="px-2.5 py-1 rounded-lg bg-slate-950/95 border border-amber-400/80 text-[11px] font-bold text-amber-300 whitespace-nowrap shadow-lg flex items-center gap-1.5"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: explorerColor }}
              />
              <span>
                {activeCharacter?.namaKarakter || studentDisplayName.split(' ')[0]} · Di Sini
              </span>
            </div>
            <div className="w-0 h-0 border-x-[5px] border-x-transparent border-t-[6px] border-t-amber-400/80" />
          </motion.div>
        </motion.div>

        {/* 8 Interactive Animated Map Landmark Pins */}
        {stages.map((stage, idx) => {
          const coord = MAP_COORDS[stage.id];
          const done = completedStages.includes(stage.id);
          const isNext = !done && nextStage.id === stage.id;
          const isInspected = inspectedStage.id === stage.id;
          const dimmed = dayFilter !== 'all' && stage.hari !== dayFilter;
          const StageIcon = STAGE_ICONS[stage.id];
          const landmark = STAGE_LANDMARKS[stage.id];
          const isBottomRow = idx >= 4;

          return (
            <div
              key={stage.id}
              style={{ left: coord.xPct, top: coord.yPct }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 transition-opacity duration-300 ${
                dimmed ? 'opacity-35 hover:opacity-90' : 'opacity-100'
              }`}
            >
              <motion.button
                type="button"
                onClick={() => onNavigateStage(stage.id)}
                onMouseEnter={() => setInspectedStageId(stage.id)}
                onFocus={() => setInspectedStageId(stage.id)}
                whileHover={{ scale: 1.07, y: -3 }}
                whileTap={{ scale: 0.96 }}
                className="group relative flex flex-col items-center cursor-pointer focus:outline-none"
                aria-label={`${landmark.pos}: ${stage.judul}`}
              >
                {/* Pulsing Halo Ring for the Active Next Mission */}
                {isNext && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [1, 1.55, 1], opacity: [0.65, 0, 0.65] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute top-0 w-12 h-12 rounded-full border-2 border-amber-400 pointer-events-none"
                  />
                )}

                {/* Map Station Pin Circle */}
                <div
                  className={`relative w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-colors shadow-lg ${
                    done
                      ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                      : isNext
                      ? 'bg-amber-400 border-white text-slate-950'
                      : isInspected
                      ? 'bg-sky-500 border-sky-200 text-slate-950'
                      : 'bg-[#0F172A] border-white/30 text-sky-300 group-hover:border-sky-300 group-hover:bg-sky-950'
                  }`}
                >
                  <StageIcon className="w-5 h-5" />
                  <span
                    className={`absolute -top-2 -right-2 w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center border ${
                      done
                        ? 'bg-emerald-950 border-emerald-300 text-emerald-200'
                        : isNext
                        ? 'bg-slate-950 border-amber-300 text-amber-300'
                        : 'bg-slate-900 border-white/25 text-slate-200'
                    }`}
                  >
                    {stage.nomor}
                  </span>
                </div>

                {/* Station Label Plaque */}
                <div
                  className={`mt-2 w-[142px] lg:w-[178px] px-2.5 py-2 rounded-xl border backdrop-blur-md text-center transition-colors ${
                    done
                      ? 'bg-emerald-950/90 border-emerald-400/50'
                      : isNext
                      ? 'bg-[#171B2E]/95 border-amber-400/80'
                      : isInspected
                      ? 'bg-[#111D38]/95 border-sky-400/70'
                      : 'bg-[#0B1221]/90 border-white/15 group-hover:border-sky-400/60'
                  } ${isBottomRow ? '' : ''}`}
                >
                  <div className="text-[10px] font-mono font-semibold text-amber-300 truncate">
                    {landmark.pos}
                  </div>
                  <div className="text-xs font-bold text-white truncate mt-0.5 group-hover:text-amber-300 transition-colors">
                    {stage.judul}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5 flex items-center justify-center gap-1 truncate">
                    {done ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-300 shrink-0" />
                        <span className="text-emerald-300 font-semibold">Lencana Terbuka</span>
                      </>
                    ) : isNext ? (
                      <span className="text-amber-300 font-semibold">Misi Berikutnya</span>
                    ) : (
                      <span>{stage.hari}</span>
                    )}
                  </div>
                </div>
              </motion.button>
            </div>
          );
        })}
      </div>

      {/* MOBILE WINDING TRAIL MAP (< md) */}
      <div className="md:hidden relative pl-6 space-y-3">
        <div
          aria-hidden="true"
          className="absolute left-5 top-5 bottom-5 w-0.5 bg-white/15"
        />
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 0 }}
          animate={{ scaleY: routeProgress }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-5 top-5 bottom-5 w-0.5 origin-top bg-gradient-to-b from-emerald-400 via-sky-400 to-amber-400"
        />

        {stages
          .filter((s) => dayFilter === 'all' || s.hari === dayFilter)
          .map((stage) => {
            const done = completedStages.includes(stage.id);
            const isNext = !done && nextStage.id === stage.id;
            const StageIcon = STAGE_ICONS[stage.id];
            const landmark = STAGE_LANDMARKS[stage.id];
            const badgeTitle = MISSION_BADGES[stage.id];

            return (
              <motion.button
                key={stage.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onNavigateStage(stage.id)}
                className={`relative w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                  done
                    ? 'bg-emerald-950/75 border-emerald-400/50'
                    : isNext
                    ? 'bg-[#171B2E] border-amber-400/80'
                    : 'bg-[#070B14] border-white/15'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[22px] top-6 w-4 h-4 rounded-full border-2 ${
                    done
                      ? 'bg-emerald-400 border-emerald-100'
                      : isNext
                      ? 'bg-amber-400 border-white'
                      : 'bg-[#070B14] border-slate-500'
                  }`}
                />
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-emerald-400/20 text-emerald-300'
                          : isNext
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/10 text-sky-300'
                      }`}
                    >
                      <StageIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-amber-300">
                        {landmark.pos} · {stage.hari}
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">{stage.judul}</div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{landmark.lore}</p>
                      <div className="text-[11px] font-semibold text-sky-300 mt-1.5">
                        Lencana: {badgeTitle}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-300 shrink-0 mt-1" />
                </div>
              </motion.button>
            );
          })}
      </div>

      {/* Live Map Inspector Banner (Desktop & Tablet quick preview of hovered/active checkpoint) */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#070B14] border border-white/15 px-5 py-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
            {inspectedDone ? <Flag className="w-5 h-5 text-emerald-300" /> : <MapPin className="w-5 h-5" />}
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
            <p className="text-xs sm:text-sm text-slate-300">{inspectedLandmark.lore}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateStage(inspectedStage.id)}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{inspectedDone ? 'Buka Kembali Pos Ini' : 'Berangkat ke Pos Ini'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
