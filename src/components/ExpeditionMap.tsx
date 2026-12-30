import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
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
  RotateCcw,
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
  participantId?: string;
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
  flipbook_muslim: BookOpen,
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
    pos: 'Pos 1 · Basecamp',
    terrain: 'Gerbang Awal Banyuwangi',
    lore: 'Ukur kemampuan awal & pilih minat kreasimu sebelum berangkat berpetualang.',
  },
  flipbook_muslim: {
    pos: 'Pos 2 · Taman Hikmah',
    terrain: 'Sesi Pagi Pak Sumarli',
    lore: 'Rakit prompt Flipbook 3D kisah teladan tokoh Muslim & doa Ramadhan di Gemini /canvas.',
  },
  selfie_superhero: {
    pos: 'Pos 3 · Pantai Boom',
    terrain: 'Pesisir Lentera Timur',
    lore: 'Racik prompt tokoh pahlawan santun 3D untuk dijalankan di Gemini.',
  },
  character_design: {
    pos: 'Pos 4 · Bengkel Tokoh',
    terrain: 'Kawah Kreatif Ijen',
    lore: 'Kunci kostum, 3 warna inti, dan kalimat kunci tokohmu agar konsisten.',
  },
  storyboard: {
    pos: 'Pos 5 · Lembah Cerita',
    terrain: 'Hutan Ide Alas Purwo',
    lore: 'Susun petualangan 5 adegan atau kisah teladan penuh nilai kebaikan bersama tokoh utamamu.',
  },
  google_flow: {
    pos: 'Pos 6 · Menara Flow',
    terrain: 'Bukit Animasi Hari 2',
    lore: 'Ubah gambar dan prompt adegan menjadi klip video bergerak dengan kamera sinematik.',
  },
  video_editing: {
    pos: 'Pos 7 · Ruang Editing',
    terrain: 'Studio Timeline Savana',
    lore: 'Rangkai 5 klip video, narasi suara, subtitel, dan musik latar yang harmonis.',
  },
  presentasi: {
    pos: 'Pos 8 · Panggung Karya',
    terrain: 'Alun-Alun Blambangan',
    lore: 'Siapkan skrip presentasi 2 menit untuk memamerkan film animasi karyamu.',
  },
  evaluasi: {
    pos: 'Pos 9 · Puncak Wisuda',
    terrain: 'Mercusuar Sutradara Muda',
    lore: 'Tuntaskan posttest & refleksi perjalanan untuk menyandang gelar Sutradara Utama.',
  },
};

const STAGE_GUIDE_MESSAGES: Record<
  LearningStageId,
  { traveling: string; arrived: string }
> = {
  diagnosis: {
    traveling: 'Menuju Basecamp untuk membuka paspormu!',
    arrived: 'Ayo mulai dari Basecamp! Sahkan paspormu dulu ya.',
  },
  flipbook_muslim: {
    traveling: 'Menuju Taman Hikmah untuk Flipbook Tokoh Muslim!',
    arrived: 'Waktunya bikin Flipbook tokoh teladan di Gemini /canvas!',
  },
  selfie_superhero: {
    traveling: 'Berangkat ke Pantai Boom! Siapkan imajinasimu!',
    arrived: 'Halo dari Pantai Boom! Waktunya bikin hero 3D.',
  },
  character_design: {
    traveling: 'Mendaki ke Bengkel Tokoh 3D di Kawah Ijen!',
    arrived: 'Kunci kostum & warna khas tokohmu di sini ya!',
  },
  storyboard: {
    traveling: 'Menuju Lembah Cerita Alas Purwo!',
    arrived: 'Rangkai 5 adegan seru penuh pesan kebaikan!',
  },
  google_flow: {
    traveling: 'Berlayar menyeberangi Selat Banyuwangi ke Menara Flow!',
    arrived: 'Siap menghidupkan film di Menara Google Flow!',
  },
  video_editing: {
    traveling: 'Meluncur ke Ruang Editing Savana!',
    arrived: 'Saatnya merangkai klip, suara & musik film!',
  },
  presentasi: {
    traveling: 'Menuju Panggung Karya Alun-Alun Blambangan!',
    arrived: 'Tunjukkan film kerenmu dengan penuh percaya diri!',
  },
  evaluasi: {
    traveling: 'Sedikit lagi sampai di Puncak Wisuda!',
    arrived: 'Langkah terakhir menuju gelar Sutradara Utama!',
  },
};

// Coordinates on a 1000x520 parchment map canvas (Pos 1-5 top ridge left->right, Pos 6-9 southern islands right->left)
const MAP_COORDS: Record<LearningStageId, { x: number; y: number; xPct: string; yPct: string }> = {
  diagnosis: { x: 112, y: 138, xPct: '11.2%', yPct: '26.5%' },
  flipbook_muslim: { x: 306, y: 88, xPct: '30.6%', yPct: '16.9%' },
  selfie_superhero: { x: 500, y: 142, xPct: '50%', yPct: '27.3%' },
  character_design: { x: 694, y: 88, xPct: '69.4%', yPct: '16.9%' },
  storyboard: { x: 888, y: 134, xPct: '88.8%', yPct: '25.8%' },
  google_flow: { x: 855, y: 368, xPct: '85.5%', yPct: '70.8%' },
  video_editing: { x: 620, y: 405, xPct: '62%', yPct: '77.9%' },
  presentasi: { x: 380, y: 362, xPct: '38%', yPct: '69.6%' },
  evaluasi: { x: 145, y: 396, xPct: '14.5%', yPct: '76.2%' },
};

const FULL_ROUTE_PATH =
  'M 112 138 C 176 80, 240 78, 306 88 C 372 98, 434 150, 500 142 C 566 134, 628 80, 694 88 C 760 96, 822 146, 888 134 C 952 162, 945 335, 855 368 C 775 395, 705 415, 620 405 C 535 395, 465 352, 380 362 C 295 372, 225 410, 145 396';

interface RouteSegment {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  vehicle: 'walker' | 'boat';
}

// 8 cubic Bezier segments matching FULL_ROUTE_PATH (Seg 4 crosses Selat Banyuwangi by boat)
const ROUTE_SEGMENTS: RouteSegment[] = [
  { p0: [112, 138], p1: [176, 80], p2: [240, 78], p3: [306, 88], vehicle: 'walker' },
  { p0: [306, 88], p1: [372, 98], p2: [434, 150], p3: [500, 142], vehicle: 'walker' },
  { p0: [500, 142], p1: [566, 134], p2: [628, 80], p3: [694, 88], vehicle: 'walker' },
  { p0: [694, 88], p1: [760, 96], p2: [822, 146], p3: [888, 134], vehicle: 'walker' },
  { p0: [888, 134], p1: [952, 162], p2: [945, 335], p3: [855, 368], vehicle: 'boat' },
  { p0: [855, 368], p1: [775, 395], p2: [705, 415], p3: [620, 405], vehicle: 'walker' },
  { p0: [620, 405], p1: [535, 395], p2: [465, 352], p3: [380, 362], vehicle: 'walker' },
  { p0: [380, 362], p1: [295, 372], p2: [225, 410], p3: [145, 396], vehicle: 'walker' },
];

function evalRouteAtProgress(progressIndex: number): {
  x: number;
  y: number;
  xPct: string;
  yPct: string;
  facing: 1 | -1;
  vehicle: 'walker' | 'boat';
  segmentIdx: number;
} {
  const clamped = Math.max(0, Math.min(ROUTE_SEGMENTS.length, progressIndex));
  const isEnd = clamped >= ROUTE_SEGMENTS.length;
  const segIdx = isEnd ? ROUTE_SEGMENTS.length - 1 : Math.floor(clamped);
  const t = isEnd ? 1 : clamped - segIdx;
  const seg = ROUTE_SEGMENTS[segIdx];

  const mt = 1 - t;
  const x =
    mt * mt * mt * seg.p0[0] +
    3 * mt * mt * t * seg.p1[0] +
    3 * mt * t * t * seg.p2[0] +
    t * t * t * seg.p3[0];
  const y =
    mt * mt * mt * seg.p0[1] +
    3 * mt * mt * t * seg.p1[1] +
    3 * mt * t * t * seg.p2[1] +
    t * t * t * seg.p3[1];

  const dx =
    3 * mt * mt * (seg.p1[0] - seg.p0[0]) +
    6 * mt * t * (seg.p2[0] - seg.p1[0]) +
    3 * t * t * (seg.p3[0] - seg.p2[0]);

  const facing: 1 | -1 = dx < -0.5 ? -1 : dx > 0.5 ? 1 : segIdx >= 4 ? -1 : 1;
  const inStrait = seg.vehicle === 'boat' && t > 0.04 && t < 0.96;

  return {
    x,
    y,
    xPct: `${(x / 1000) * 100}%`,
    yPct: `${(y / 520) * 100}%`,
    facing,
    vehicle: inStrait ? 'boat' : 'walker',
    segmentIdx: segIdx,
  };
}

// Subtle golden sparkles near sky/sea margins on the parchment
const MAP_SPARKLES: { cx: number; cy: number; r: number; delay: number }[] = [
  { cx: 74, cy: 48, r: 2.0, delay: 0.2 },
  { cx: 265, cy: 42, r: 1.7, delay: 1.1 },
  { cx: 500, cy: 36, r: 2.2, delay: 0.6 },
  { cx: 735, cy: 44, r: 1.8, delay: 1.7 },
  { cx: 924, cy: 58, r: 2.0, delay: 0.9 },
];

export const ExpeditionMap: React.FC<ExpeditionMapProps> = ({
  participantId = 'default',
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

  const targetStageIndex = useMemo(() => {
    if (completedStages.length >= stages.length) return stages.length - 1;
    const idx = stages.findIndex((s) => s.id === nextStage.id);
    return idx >= 0 ? idx : 0;
  }, [completedStages.length, nextStage.id, stages]);

  const [travelFloat, setTravelFloat] = useState<number>(targetStageIndex);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [replayNonce, setReplayNonce] = useState<number>(0);
  const [bubbleDismissedFor, setBubbleDismissedFor] = useState<string>('');

  useEffect(() => {
    setInspectedStageId(nextStage.id);
    setLockedNoticeStage(null);
    setBubbleDismissedFor('');
  }, [nextStage.id]);

  // Trigger curved-path walking/boat animation when advancing from a previous Pos (e.g. Pos 1 -> Pos 2) or replaying
  useEffect(() => {
    const storageKey = `hlc2_map_pos_${participantId}`;
    let startIdx = targetStageIndex;

    if (replayNonce > 0) {
      startIdx = 0;
    } else if (typeof window !== 'undefined') {
      const savedRaw = window.localStorage.getItem(storageKey);
      if (savedRaw !== null) {
        const parsed = Number(savedRaw);
        if (!Number.isNaN(parsed) && parsed < targetStageIndex) {
          startIdx = Math.max(0, parsed);
        }
      } else {
        window.localStorage.setItem(storageKey, String(targetStageIndex));
      }
    }

    if (startIdx >= targetStageIndex) {
      setTravelFloat(targetStageIndex);
      setIsMoving(false);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(storageKey, String(targetStageIndex));
      }
      return;
    }

    const delta = targetStageIndex - startIdx;
    const durationMs = Math.min(3400, Math.max(1850, delta * 1450));
    let rafId = 0;
    let startTime = 0;

    setTravelFloat(startIdx);
    setIsMoving(true);

    const step = (ts: number) => {
      if (!startTime) startTime = ts;
      const elapsed = ts - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      // Smooth easeInOutCubic so explorer accelerates & lands gently
      const easedT =
        rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      setTravelFloat(startIdx + delta * easedT);

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setTravelFloat(targetStageIndex);
        setIsMoving(false);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(storageKey, String(targetStageIndex));
        }
      }
    };

    const delayTimer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(step);
    }, 220);

    return () => {
      window.clearTimeout(delayTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [participantId, targetStageIndex, replayNonce]);

  const inspectedStage = useMemo(
    () => stages.find((s) => s.id === inspectedStageId) || nextStage,
    [stages, inspectedStageId, nextStage]
  );

  const explorerPose = useMemo(() => evalRouteAtProgress(travelFloat), [travelFloat]);
  const explorerColor = activeCharacter?.paletWarna?.[0] || '#FBBF24';

  const routeProgress = useMemo(() => {
    const maxSeg = Math.max(1, ROUTE_SEGMENTS.length);
    return Math.min(1, Math.max(0.035, travelFloat / maxSeg));
  }, [travelFloat]);

  const activeTravelTarget = useMemo(() => {
    const nextIdx = Math.min(stages.length - 1, Math.ceil(travelFloat));
    return stages[nextIdx] || nextStage;
  }, [nextStage, stages, travelFloat]);

  const allCompleted = completedStages.length >= stages.length;
  const currentBubbleKey = `${nextStage.id}_${allCompleted ? 'done' : 'active'}`;
  const guideBubbleText = useMemo(() => {
    if (isMoving) {
      return STAGE_GUIDE_MESSAGES[activeTravelTarget.id].traveling;
    }
    if (allCompleted) {
      return 'Yeay! Semua 9 pos tuntas, Sutradara Muda!';
    }
    return STAGE_GUIDE_MESSAGES[nextStage.id].arrived;
  }, [activeTravelTarget.id, allCompleted, isMoving, nextStage.id]);
  const showGuideBubble = isMoving || bubbleDismissedFor !== currentBubbleKey;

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

            {/* Cartographer Strait Banner Label with Clean Parchment Ribbon */}
            <g>
              <rect
                x="292"
                y="238"
                width="416"
                height="24"
                rx="12"
                fill="rgba(248,236,210,0.9)"
                stroke="rgba(120,72,30,0.45)"
                strokeWidth="1.2"
              />
              <text
                x="500"
                y="254"
                textAnchor="middle"
                fill="#3E240C"
                fontSize="10.2"
                fontFamily="serif"
                fontStyle="italic"
                fontWeight="bold"
                letterSpacing="1.9"
              >
                SELAT BANYUWANGI · HARI I (1→5) ✦ HARI II (6→9)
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

            {/* Animated Ink Progress Trail synced with Explorer footsteps */}
            <path
              d={FULL_ROUTE_PATH}
              fill="none"
              stroke="url(#inkRouteGrad)"
              strokeWidth="5.2"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${routeProgress} 1`}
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

            {/* Directional Route Chevrons (shows Hari I left→right, curve down, Hari II right→left) */}
            {[
              { x: 208, y: 92, deg: -16 },
              { x: 403, y: 121, deg: 18 },
              { x: 597, y: 112, deg: -18 },
              { x: 791, y: 118, deg: 14 },
              { x: 932, y: 245, deg: 94 },
              { x: 742, y: 394, deg: 170 },
              { x: 502, y: 382, deg: -166 },
              { x: 262, y: 380, deg: 172 },
            ].map((arrow, idx) => (
              <g
                key={idx}
                transform={`translate(${arrow.x} ${arrow.y}) rotate(${arrow.deg})`}
                opacity={0.92}
              >
                <path
                  d="M -6 -5 L 4 0 L -6 5"
                  fill="none"
                  stroke="#FFFBEB"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M -6 -5 L 4 0 L -6 5"
                  fill="none"
                  stroke="#78350F"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}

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

          {/* Animated Sepia Brass Compass Rose (Center-Left Watermark, tucked cleanly inside border) */}
          <motion.div
            aria-hidden="true"
            animate={{ rotate: [0, 8, -5, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-12 top-1/2 -translate-y-1/2 pointer-events-none text-[#5C3418]/45"
          >
            <Compass className="w-12 h-12" />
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
            className="hidden lg:flex absolute bottom-5 right-6 z-10 w-11 h-11 rounded-full bg-gradient-to-br from-rose-700 to-red-900 border-2 border-red-950/60 shadow-md items-center justify-center text-amber-200 pointer-events-none rotate-12 opacity-90"
          >
            <Award className="w-5 h-5" />
          </div>

          {/* Animated Explorer Character (Walking on Land, Sailboat on Strait) */}
          {(() => {
            const stridePhase = isMoving ? Math.sin(travelFloat * Math.PI * 18) : 0;
            const legDeg = isMoving ? stridePhase * 28 : 0;
            const armDeg = isMoving ? -stridePhase * 24 : 0;
            const bounceY = isMoving ? -Math.abs(stridePhase) * 4.5 : 0;

            const rawFirst = (studentDisplayName || '').trim().split(' ')[0];
            const friendlyLabel =
              activeCharacter?.namaKarakter ||
              (!rawFirst || rawFirst.toLowerCase() === 'calon' ? 'Penjelajah' : rawFirst);

            // Fixed pixel offsets from the Pos center (pin sits at y ≈ -38px, bottom of pin ≈ -14px, side edge ±24px)
            // so the explorer ALWAYS stands snug beside the active Pos pin regardless of name/tag length.
            const REST_ANCHORS: Record<
              LearningStageId,
              {
                dx: number;
                dy: number;
                tagClass: string;
                bubbleClass: string;
                tailClass: string;
              }
            > = {
              diagnosis: {
                dx: 48,
                dy: -14,
                tagClass: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
                bubbleClass: 'top-[calc(100%+76px)] -left-20',
                tailClass: '-top-[5px] left-24 border-l border-t',
              },
              flipbook_muslim: {
                dx: 48,
                dy: -14,
                tagClass: 'left-full ml-1.5 top-1/2 -translate-y-1/2',
                bubbleClass: 'top-[calc(100%+78px)] -left-[132px]',
                tailClass: '-top-[5px] right-12 border-l border-t',
              },
              selfie_superhero: {
                dx: 48,
                dy: -14,
                tagClass: 'left-full ml-1.5 top-1/2 -translate-y-1/2',
                bubbleClass: 'bottom-[calc(100%+14px)] -left-24',
                tailClass: '-bottom-[5px] left-28 border-r border-b',
              },
              character_design: {
                dx: -48,
                dy: -14,
                tagClass: 'right-full mr-1.5 top-1/2 -translate-y-1/2',
                bubbleClass: 'top-[calc(100%+78px)] -right-[132px]',
                tailClass: '-top-[5px] left-12 border-l border-t',
              },
              storyboard: {
                dx: -48,
                dy: -14,
                tagClass: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
                bubbleClass: 'top-[calc(100%+76px)] -right-16',
                tailClass: '-top-[5px] right-16 border-l border-t',
              },
              google_flow: {
                dx: -48,
                dy: -14,
                tagClass: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
                bubbleClass: 'bottom-[calc(100%+30px)] -right-6',
                tailClass: '-bottom-[5px] right-10 border-r border-b',
              },
              video_editing: {
                dx: 48,
                dy: -14,
                tagClass: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
                bubbleClass: 'bottom-[calc(100%+30px)] -left-28',
                tailClass: '-bottom-[5px] right-14 border-r border-b',
              },
              presentasi: {
                dx: -48,
                dy: -14,
                tagClass: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
                bubbleClass: 'bottom-[calc(100%+28px)] -left-6',
                tailClass: '-bottom-[5px] left-10 border-r border-b',
              },
              evaluasi: {
                dx: 48,
                dy: -14,
                tagClass: 'bottom-full mb-1 left-1/2 -translate-x-1/2',
                bubbleClass: 'bottom-[calc(100%+30px)] -left-16',
                tailClass: '-bottom-[5px] left-20 border-r border-b',
              },
            };

            const restAnchor = REST_ANCHORS[nextStage.id];
            const anchorTransform = isMoving
              ? 'translate(0px, 0px)'
              : `translate(${restAnchor.dx}px, ${restAnchor.dy}px)`;

            const statusTagClass = isMoving
              ? 'bottom-full mb-1 left-1/2 -translate-x-1/2'
              : restAnchor.tagClass;

            const bubblePlacementClass = isMoving
              ? explorerPose.y < 165
                ? 'left-1/2 -translate-x-1/2 top-full mt-2'
                : 'left-1/2 -translate-x-1/2 bottom-full mb-8'
              : restAnchor.bubbleClass;

            const tailPlacementClass = isMoving
              ? explorerPose.y < 165
                ? 'left-1/2 -translate-x-1/2 -top-[5px] border-l border-t'
                : 'left-1/2 -translate-x-1/2 -bottom-[5px] border-r border-b'
              : restAnchor.tailClass;

            return (
              <div
                style={{
                  left: explorerPose.xPct,
                  top: explorerPose.yPct,
                  transform: anchorTransform,
                }}
                className="absolute w-0 h-0 z-30 pointer-events-none will-change-[left,top,transform] transition-transform duration-300"
              >
                {/* Fixed-size sprite container whose bottom-center sits exactly on the 0×0 anchor point */}
                <div className="relative w-10 h-11 -translate-x-1/2 -translate-y-full flex items-end justify-center">
                  {/* Guide Speech Bubble (floating gently in guaranteed open space around explorer) */}
                  {showGuideBubble && (
                    <motion.div
                      key={`${currentBubbleKey}_${isMoving ? 'move' : 'idle'}_${replayNonce}`}
                      initial={{ opacity: 0, scale: 0.85, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: isMoving ? 0 : [0, -3, 0] }}
                      transition={{
                        opacity: { duration: 0.25 },
                        scale: { type: 'spring', stiffness: 360, damping: 22 },
                        y: isMoving
                          ? { duration: 0.2 }
                          : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
                      }}
                      className={`pointer-events-auto absolute ${bubblePlacementClass} w-[188px] lg:w-[205px] rounded-2xl bg-[#FFFBEB]/95 border border-[#B45309]/75 px-3 py-2 shadow-[0_10px_24px_rgba(44,24,16,0.3)] text-[#29170B] z-40`}
                    >
                      <div className="flex items-start gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[11px] lg:text-xs font-bold leading-snug">
                          {guideBubbleText}
                        </p>
                        {!isMoving && (
                          <button
                            type="button"
                            onClick={() => setBubbleDismissedFor(currentBubbleKey)}
                            aria-label="Tutup pesan pemandu"
                            className="ml-auto -mr-1 -mt-0.5 px-1 text-xs font-bold text-[#92400E]/70 hover:text-[#451A03] cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <span
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 rotate-45 bg-[#FFFBEB] border-[#B45309]/75 absolute ${tailPlacementClass}`}
                      />
                    </motion.div>
                  )}

                  {/* Status Tag (decoupled from anchor width so sprite never drifts) */}
                  <div
                    className={`absolute ${statusTagClass} px-2 py-0.5 rounded-lg bg-[#2C1810]/95 border border-amber-400 text-[11px] font-bold text-amber-200 whitespace-nowrap shadow-lg flex items-center gap-1.5 z-30`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 border border-white/60"
                      style={{ backgroundColor: explorerColor }}
                    />
                    <span>
                      {friendlyLabel} ·{' '}
                      {isMoving
                        ? explorerPose.vehicle === 'boat'
                          ? `Berlayar ke Pos ${activeTravelTarget.nomor}...`
                          : `Menuju Pos ${activeTravelTarget.nomor}...`
                        : `Di Pos ${nextStage.nomor}`}
                    </span>
                  </div>

                  {/* Character or Boat Sprite */}
                  {explorerPose.vehicle === 'boat' ? (
                    <div
                      style={{
                        transform: `translateY(${Math.sin(travelFloat * Math.PI * 10) * 2.5}px) rotate(${
                          Math.sin(travelFloat * Math.PI * 8) * 3
                        }deg)`,
                      }}
                      className="relative drop-shadow-[0_4px_6px_rgba(44,24,16,0.45)]"
                    >
                      <svg viewBox="0 0 64 54" className="w-14 h-12" fill="none">
                        {/* Sea Wake Ripples */}
                        <path
                          d="M 8 46 Q 20 43 32 46 T 56 46"
                          stroke="#0284C7"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        {/* Boat Hull */}
                        <path
                          d="M 10 34 L 54 34 L 46 44 L 18 44 Z"
                          fill="#78350F"
                          stroke="#2C1810"
                          strokeWidth="2"
                        />
                        {/* Mast & Flag */}
                        <line x1="30" y1="8" x2="30" y2="34" stroke="#3E1D07" strokeWidth="2.4" />
                        <path
                          d="M 31 9 L 48 30 L 31 30 Z"
                          fill="#FFFBEB"
                          stroke="#92400E"
                          strokeWidth="1.4"
                        />
                        <path d="M 30 9 L 20 13 L 30 17 Z" fill={explorerColor} />
                        {/* Mini Explorer Standing on Boat */}
                        <circle cx="22" cy="24" r="4.5" fill="#FDBA74" stroke="#2C1810" strokeWidth="1.4" />
                        <path d="M 18 22 Q 22 18 26 22 Z" fill="#1E293B" />
                        <rect
                          x="18.5"
                          y="28"
                          width="7"
                          height="7"
                          rx="2"
                          fill={explorerColor}
                          stroke="#2C1810"
                          strokeWidth="1.3"
                        />
                      </svg>
                    </div>
                  ) : (
                    <div
                      style={{
                        transform: `translateY(${bounceY}px) scaleX(${explorerPose.facing})`,
                      }}
                      className="relative drop-shadow-[0_4px_6px_rgba(44,24,16,0.48)]"
                    >
                      {/* Little Dust Sparkles Behind Feet While Walking */}
                      {isMoving && (
                        <span className="absolute -left-2 bottom-1 w-2 h-2 rounded-full bg-amber-300/80 animate-ping" />
                      )}
                      <svg viewBox="0 0 48 54" className="w-11 h-12" fill="none">
                        {/* Soft Ground Shadow */}
                        <ellipse cx="24" cy="50" rx="10" ry="3" fill="rgba(44,24,16,0.32)" />
                        {/* Back Leg */}
                        <g transform={`rotate(${-legDeg} 22 34)`}>
                          <line
                            x1="22"
                            y1="34"
                            x2="19"
                            y2="46"
                            stroke="#1E293B"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                          />
                          <circle cx="19" cy="47" r="2.6" fill="#78350F" />
                        </g>
                        {/* Explorer Cape */}
                        <path
                          d="M 18 22 L 10 36 L 20 35 Z"
                          fill={explorerColor}
                          stroke="#2C1810"
                          strokeWidth="1.4"
                        />
                        {/* Front Leg */}
                        <g transform={`rotate(${legDeg} 26 34)`}>
                          <line
                            x1="26"
                            y1="34"
                            x2="29"
                            y2="46"
                            stroke="#0F172A"
                            strokeWidth="4.2"
                            strokeLinecap="round"
                          />
                          <circle cx="29" cy="47" r="2.6" fill="#78350F" />
                        </g>
                        {/* Body Tunic */}
                        <rect
                          x="17"
                          y="21"
                          width="14"
                          height="15"
                          rx="4"
                          fill="#0F766E"
                          stroke="#2C1810"
                          strokeWidth="1.6"
                        />
                        {/* Gold Sash */}
                        <line x1="18" y1="29" x2="30" y2="29" stroke="#FBBF24" strokeWidth="2.4" />
                        {/* Head + Friendly Face + Peci/Explorer Cap */}
                        <circle cx="24" cy="13" r="7.5" fill="#FDBA74" stroke="#2C1810" strokeWidth="1.6" />
                        <path
                          d="M 17 10 Q 24 3 31 10 L 30 12 L 18 12 Z"
                          fill="#1E293B"
                          stroke="#2C1810"
                          strokeWidth="1.2"
                        />
                        <circle cx="27" cy="14" r="1.2" fill="#1E293B" />
                        <path d="M 26 17 Q 28 18.2 29.5 16.8" stroke="#9A3412" strokeWidth="1.2" strokeLinecap="round" />
                        {/* Front Arm Holding Glowing Golden Lantern */}
                        <g transform={`rotate(${armDeg} 27 24)`}>
                          <line
                            x1="27"
                            y1="24"
                            x2="36"
                            y2="29"
                            stroke="#FDBA74"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                          />
                          <line x1="36" y1="29" x2="36" y2="33" stroke="#78350F" strokeWidth="1.3" />
                          <rect
                            x="33"
                            y="33"
                            width="6"
                            height="7.5"
                            rx="1.5"
                            fill="#FDE68A"
                            stroke="#B45309"
                            strokeWidth="1.3"
                          />
                        </g>
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 9 Interactive Wax-Seal & Parchment Note Checkpoints */}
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
                    className={`mt-2 ${
                      stage.hari === 'Hari 1'
                        ? 'w-[146px] lg:w-[170px] px-2.5 py-2'
                        : 'w-[166px] lg:w-[218px] px-3 py-2.5'
                    } rounded-xl border backdrop-blur-sm text-center shadow-[0_6px_16px_rgba(44,24,16,0.22)] transition-colors ${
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
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>Semua Pos Terbuka (Mode Praktik)</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {targetStageIndex > 0 && (
              <button
                type="button"
                onClick={() => {
                  setBubbleDismissedFor('');
                  setReplayNonce((n) => n + 1);
                }}
                disabled={isMoving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C3418] text-amber-100 text-xs font-bold hover:bg-[#3B2313] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isMoving ? 'animate-spin' : ''}`} />
                <span>{isMoving ? 'Sedang Berjalan...' : 'Putar Ulang Perjalanan'}</span>
              </button>
            )}
            <div className="font-mono font-semibold text-xs text-emerald-800">
              Mode Praktik Bebas · Pos 01 – Pos 09 Siap Dibuka
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE PARCHMENT PAPER WINDING TRAIL MAP (< md) */}
      <div className="md:hidden relative rounded-2xl p-4 pl-8 space-y-3 border-2 border-[#8C5E34]/60 bg-gradient-to-b from-[#EFE1C4] via-[#E5D1A7] to-[#D8BF8E] shadow-lg">
        {/* Mobile Guide Speech Bubble */}
        <motion.div
          key={`mobile-guide-${currentBubbleKey}`}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-[#FFFBEB]/95 border border-[#B45309]/70 px-3.5 py-2.5 shadow-sm flex items-start gap-2.5 text-[#29170B]"
        >
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[11px] font-mono font-bold text-[#92400E] uppercase tracking-wide">
              Pesan Pemandu · Pos {nextStage.nomor}
            </div>
            <p className="text-xs font-bold leading-snug mt-0.5">{guideBubbleText}</p>
          </div>
        </motion.div>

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
