import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  ClipboardCheck,
  Compass,
  Film,
  Lock,
  Palette,
  Presentation,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { DiagnosisRecord, LearningStageId } from '../types/studio.ts';
import { isStageUnlocked, LEARNING_STAGES, MISSION_BADGES } from '../data/curriculum.ts';

interface PassportCeremonyModalProps {
  open: boolean;
  mode?: 'ceremony' | 'book';
  diagnosis: DiagnosisRecord | null;
  completedStages?: LearningStageId[];
  fallbackName?: string;
  fallbackSchool?: string;
  onClose: () => void;
  onGoNext?: () => void;
  onNavigateStage?: (stage: LearningStageId) => void;
}

type CeremonyPhase = 'closed' | 'opening' | 'stamped' | 'ready';
type SpreadIndex = 0 | 1 | 2;

const SOUND_PREF_KEY = 'hlc_passport_sound';

const SPARKLES = [
  { x: -72, y: -42, size: 7, delay: 0 },
  { x: 68, y: -48, size: 6, delay: 0.03 },
  { x: -88, y: 12, size: 5, delay: 0.04 },
  { x: 86, y: 18, size: 7, delay: 0.02 },
  { x: -52, y: 54, size: 6, delay: 0.05 },
  { x: 56, y: 56, size: 5, delay: 0.06 },
  { x: -12, y: -66, size: 5, delay: 0.03 },
  { x: 24, y: -62, size: 6, delay: 0.05 },
  { x: 0, y: 66, size: 6, delay: 0.04 },
];

const STAMP_STYLES: Record<
  LearningStageId,
  { border: string; text: string; bg: string; tilt: string; location: string; icon: React.ComponentType<{ className?: string }> }
> = {
  diagnosis: {
    border: 'border-red-700',
    text: 'text-red-700',
    bg: 'bg-red-600/8',
    tilt: '-rotate-3',
    location: 'Basecamp',
    icon: ClipboardCheck,
  },
  flipbook_muslim: {
    border: 'border-emerald-800',
    text: 'text-emerald-900',
    bg: 'bg-emerald-700/10',
    tilt: 'rotate-1',
    location: 'Taman Hikmah',
    icon: BookOpen,
  },
  selfie_superhero: {
    border: 'border-sky-700',
    text: 'text-sky-800',
    bg: 'bg-sky-600/8',
    tilt: 'rotate-2',
    location: 'Pantai Boom',
    icon: Sparkles,
  },
  character_design: {
    border: 'border-indigo-700',
    text: 'text-indigo-800',
    bg: 'bg-indigo-600/8',
    tilt: '-rotate-2',
    location: 'Kawah Ijen',
    icon: Palette,
  },
  storyboard: {
    border: 'border-emerald-700',
    text: 'text-emerald-800',
    bg: 'bg-emerald-600/8',
    tilt: 'rotate-3',
    location: 'Alas Purwo',
    icon: Clapperboard,
  },
  google_flow: {
    border: 'border-amber-700',
    text: 'text-amber-800',
    bg: 'bg-amber-500/10',
    tilt: '-rotate-2',
    location: 'Menara Flow',
    icon: Film,
  },
  video_editing: {
    border: 'border-teal-700',
    text: 'text-teal-800',
    bg: 'bg-teal-600/8',
    tilt: 'rotate-2',
    location: 'Ruang Editing',
    icon: Scissors,
  },
  presentasi: {
    border: 'border-rose-700',
    text: 'text-rose-800',
    bg: 'bg-rose-600/8',
    tilt: '-rotate-3',
    location: 'Panggung Karya',
    icon: Presentation,
  },
  evaluasi: {
    border: 'border-yellow-700',
    text: 'text-yellow-800',
    bg: 'bg-yellow-500/12',
    tilt: 'rotate-1',
    location: 'Puncak Wisuda',
    icon: Award,
  },
};

function getAdventureRank(completedCount: number): string {
  if (completedCount >= 9) return 'Sutradara Utama';
  if (completedCount >= 6) return 'Kreator Film Petualang';
  if (completedCount >= 2) return 'Peracik Pahlawan Muda';
  return 'Penjelajah Pemula';
}

function playPassportSound(kind: 'open' | 'stamp' | 'flip', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (kind === 'open' || kind === 'flip') {
      const dur = kind === 'flip' ? 0.16 : 0.28;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'flip' ? 600 : 380, now);
      filter.frequency.exponentialRampToValueAtTime(kind === 'flip' ? 1400 : 1100, now + dur * 0.85);
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(kind === 'flip' ? 0.045 : 0.07, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    } else {
      const osc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
      thudGain.gain.setValueAtTime(0.24, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(thudGain);
      thudGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      const chimeNotes = [523.25, 659.25, 783.99];
      chimeNotes.forEach((freq, idx) => {
        const cOsc = ctx.createOscillator();
        const cGain = ctx.createGain();
        cOsc.type = 'sine';
        const start = now + 0.08 + idx * 0.06;
        cOsc.frequency.setValueAtTime(freq, start);
        cGain.gain.setValueAtTime(0.001, start);
        cGain.gain.linearRampToValueAtTime(0.045, start + 0.03);
        cGain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        cOsc.connect(cGain);
        cGain.connect(ctx.destination);
        cOsc.start(start);
        cOsc.stop(start + 0.56);
      });
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Abaikan jika browser membatasi Web Audio API
  }
}

interface StampSlotProps {
  stage: (typeof LEARNING_STAGES)[number];
  stageIdx: number;
  completedStages: LearningStageId[];
  compact?: boolean;
  onSelectStage?: (stageId: LearningStageId) => void;
}

const StampSlot: React.FC<StampSlotProps> = ({ stage, stageIdx, completedStages, compact = false, onSelectStage }) => {
  const done = completedStages.includes(stage.id);
  const unlocked = isStageUnlocked(stage.id, completedStages);
  const prevStage = stageIdx > 0 ? LEARNING_STAGES[stageIdx - 1] : null;
  const style = STAMP_STYLES[stage.id];
  const Icon = style.icon;
  const badge = MISSION_BADGES[stage.id];
  const heightCls = compact ? 'h-[92px] p-2' : 'h-[136px] p-3';

  if (done) {
    return (
      <div className={`relative ${heightCls} rounded-2xl bg-white/55 border border-[#C5A464]/45 flex flex-col items-center justify-center overflow-hidden`}>
        <div
          className={`w-full max-w-[218px] rounded-xl border-[2.5px] ${style.border} ${style.bg} ${style.text} ${style.tilt} ${compact ? 'px-2.5 py-1.5' : 'px-3 py-2'} text-center shadow-sm relative`}
        >
          <div className={`absolute inset-1 rounded-lg border ${style.border} opacity-35 pointer-events-none`} />
          <div className="flex items-center justify-center gap-1 text-[9px] font-mono font-bold uppercase tracking-[0.14em]">
            <Icon className="w-3 h-3 shrink-0" />
            <span>
              Pos {stage.nomor} · {style.location}
            </span>
          </div>
          <div className={`${compact ? 'text-xs' : 'text-sm'} font-black uppercase tracking-wide mt-0.5 leading-tight truncate`}>
            {badge}
          </div>
          {!compact && (
            <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-[0.14em]">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              <span>Tuntas</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (unlocked) {
    return (
      <button
        type="button"
        onClick={() => onSelectStage?.(stage.id)}
        className={`group relative ${heightCls} w-full rounded-2xl bg-[#FFFDF5]/70 border-2 border-dashed border-amber-700/60 flex flex-col items-center justify-center text-center hover:bg-amber-100/60 hover:border-amber-700 transition-colors cursor-pointer`}
      >
        {!compact && (
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-700/40 text-amber-800 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-800">
          Pos {stage.nomor} · {style.location}
        </div>
        <div className="text-xs font-extrabold text-[#12203E] mt-0.5 truncate max-w-full">
          {stage.judul}
        </div>
        <div className="text-[10px] font-bold text-amber-800 mt-0.5">
          {compact ? 'Klik untuk Masuk' : 'Misi Berikutnya · Klik untuk Masuk'}
        </div>
      </button>
    );
  }

  return (
    <div className={`relative ${heightCls} rounded-2xl bg-[#EADFC7]/55 border border-dashed border-[#A68C60]/55 flex flex-col items-center justify-center text-center opacity-75`}>
      {!compact && (
        <div className="w-8 h-8 rounded-full border border-[#8D744A]/45 text-[#7A633C] flex items-center justify-center mb-1.5">
          <Lock className="w-3.5 h-3.5" />
        </div>
      )}
      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#7A633C]">
        Pos {stage.nomor} · {style.location}
      </div>
      <div className="text-xs font-bold text-[#4F3D22] mt-0.5 truncate max-w-full">
        {stage.judul}
      </div>
      <div className="text-[10px] text-[#7A633C] mt-0.5">
        Buka Pos {prevStage?.nomor || '01'} dulu
      </div>
    </div>
  );
};

export const PassportCeremonyModal: React.FC<PassportCeremonyModalProps> = ({
  open,
  mode = 'ceremony',
  diagnosis,
  completedStages = [],
  fallbackName = 'Penjelajah',
  fallbackSchool = 'Banyuwangi',
  onClose,
  onGoNext,
  onNavigateStage,
}) => {
  const [phase, setPhase] = useState<CeremonyPhase>('closed');
  const [spread, setSpread] = useState<SpreadIndex>(0);
  const [replayCount, setReplayCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_PREF_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const displayName = diagnosis?.namaSiswa || fallbackName || 'Penjelajah';
  const displaySchool = diagnosis?.asalSekolah || fallbackSchool || 'Banyuwangi';
  const displayScore = diagnosis?.skorPengetahuan;
  const displayRank = diagnosis?.kategoriKemampuan || getAdventureRank(completedStages.length);
  const hasBasecampStamp = completedStages.includes('diagnosis') || Boolean(diagnosis);

  const totalDone = completedStages.length;
  const pctDone = Math.round((totalDone / LEARNING_STAGES.length) * 100);

  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem(SOUND_PREF_KEY, next ? 'on' : 'off');
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  };

  const changeSpread = (next: SpreadIndex) => {
    if (next === spread) return;
    setSpread(next);
    playPassportSound('flip', soundEnabledRef.current);
  };

  useEffect(() => {
    if (!open) {
      setPhase('closed');
      setSpread(0);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || (mode === 'book' && replayCount === 0)) {
      setSpread(0);
      setPhase('ready');
      return;
    }

    setSpread(0);
    setPhase('closed');
    const t1 = window.setTimeout(() => {
      setPhase('opening');
      playPassportSound('open', soundEnabledRef.current);
    }, 420);

    const t2 = window.setTimeout(() => {
      setPhase('stamped');
      playPassportSound('stamp', soundEnabledRef.current);
    }, 1480);

    const t3 = window.setTimeout(() => {
      setPhase('ready');
    }, 2050);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [open, mode, replayCount]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const isBookOpen = phase === 'opening' || phase === 'stamped' || phase === 'ready';
  const isStamped = (phase === 'stamped' || phase === 'ready') && hasBasecampStamp;
  const isReady = phase === 'ready';

  const handleStageSelect = (stageId: LearningStageId) => {
    onClose();
    onNavigateStage?.(stageId);
  };

  const day1Left = LEARNING_STAGES.slice(0, 3);
  const day1Right = LEARNING_STAGES.slice(3, 5);
  const day2Left = LEARNING_STAGES.slice(5, 7);
  const day2Right = LEARNING_STAGES.slice(7, 9);

  const SPREAD_TABS: { idx: SpreadIndex; label: string; pages: string }[] = [
    { idx: 0, label: 'Identitas', pages: 'Hal. 01–02' },
    { idx: 1, label: 'Stempel Hari 1', pages: 'Pos 1–5' },
    { idx: 2, label: 'Stempel Hari 2', pages: 'Pos 6–9' },
  ];

  const renderIdentityLeft = () => (
    <div className="relative h-full p-6 sm:p-7 sm:pr-8 flex flex-col items-center justify-between text-center">
      <div className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#7A5922]">
        Ekspedisi Resmi 2026
      </div>

      <div className="space-y-2.5 flex flex-col items-center w-full">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#102042] border-2 border-[#D4AF37] text-[#F7E39B] flex items-center justify-center shadow-md">
          <Award className="w-9 h-9 sm:w-10 sm:h-10" />
        </div>
        <div className="space-y-0.5">
          <div className="text-base font-black text-[#12203E] uppercase tracking-wide">
            {totalDone} / {LEARNING_STAGES.length} Stempel Pos
          </div>
          <div className="text-xs font-semibold text-[#7A5922]">
            {getAdventureRank(totalDone)}
          </div>
        </div>
        <div className="w-full max-w-[205px] space-y-1">
          <div className="h-2.5 rounded-full bg-[#C5A464]/30 overflow-hidden border border-[#B08A44]/35">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-amber-500 to-rose-600 transition-all duration-500"
              style={{ width: `${Math.max(totalDone > 0 ? 10 : 0, pctDone)}%` }}
            />
          </div>
          <div className="text-[10px] font-mono text-[#7D6540]">{pctDone}% Perjalanan Tuntas</div>
        </div>
        <p className="text-[11px] leading-relaxed text-[#4A3B22] max-w-[215px]">
          Setiap menuntaskan 1 pos, stempel baru otomatis menempel di halaman Hari 1 &amp; Hari 2.
        </p>
      </div>

      <div className="w-full pt-2 border-t border-[#C5A464]/40 text-[10px] font-mono text-[#7D6540] uppercase tracking-widest">
        Banyuwangi · AI Creative Studio
      </div>
    </div>
  );

  const renderIdentityRight = () => (
    <div className="relative h-full p-6 sm:p-7 sm:pl-8 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-[10px] font-mono font-bold tracking-[0.16em] text-[#7A5922] uppercase">
          <span>Pos 01 · Basecamp</span>
          <span>{dateLabel}</span>
        </div>

        <div className="border-b border-[#C5A464]/45 pb-2.5">
          <div className="text-[10px] uppercase tracking-[0.14em] text-[#7D6540] font-semibold">
            Nama Pemegang Paspor
          </div>
          <div className="text-lg font-extrabold text-[#12203E] leading-tight mt-0.5 truncate">
            {displayName}
          </div>
          <div className="text-xs font-medium text-[#4A5568] truncate mt-0.5">
            {displaySchool}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-0.5">
          <div className="rounded-xl bg-white/65 border border-[#C5A464]/40 p-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7D6540]">
              Skor Bekal
            </div>
            <div className="text-2xl font-black text-[#12203E] tabular-nums leading-none mt-1">
              {displayScore !== undefined ? (
                <>
                  {displayScore}
                  <span className="text-xs font-semibold text-[#64748B]">/100</span>
                </>
              ) : (
                <span className="text-sm font-bold text-[#7D6540]">Belum Tes</span>
              )}
            </div>
          </div>
          <div className="rounded-xl bg-white/65 border border-[#C5A464]/40 p-2.5 flex flex-col justify-center">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7D6540]">
              Gelar Awal
            </div>
            <div className="text-xs font-extrabold text-[#9A3412] leading-snug mt-1">
              {displayRank}
            </div>
          </div>
        </div>
      </div>

      {/* Reserved Stamp Zone */}
      <div className="relative h-28 flex items-center justify-center">
        <div className="w-44 h-24 rounded-2xl border-2 border-dashed border-[#B08A44]/40 flex items-center justify-center text-[10px] font-mono uppercase tracking-widest text-[#9C7D46]/70 text-center px-2">
          {hasBasecampStamp ? 'Ruang Stempel' : 'Selesaikan Pos 01 untuk Stempel'}
        </div>

        <AnimatePresence>
          {isStamped && (
            <motion.div
              key={`stamp-desktop-${replayCount}`}
              initial={mode === 'ceremony' || replayCount > 0 ? { scale: 2.35, opacity: 0, rotate: -22, y: -24 } : { scale: 1, opacity: 0.96, rotate: -10, y: 0 }}
              animate={{ scale: mode === 'ceremony' || replayCount > 0 ? [2.35, 0.92, 1] : 1, opacity: 0.96, rotate: -10, y: 0 }}
              transition={{ duration: 0.34, times: [0, 0.72, 1], ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="relative px-4 py-2 rounded-xl border-[3.5px] border-red-700 bg-red-600/8 text-red-700 shadow-sm">
                <div className="absolute inset-1 rounded-lg border border-red-700/60" />
                <div className="text-center leading-none">
                  <div className="text-[9px] font-mono font-bold tracking-[0.2em] uppercase">
                    Pos 01 · Basecamp
                  </div>
                  <div className="text-xl font-black tracking-[0.14em] my-1">
                    DISAHKAN
                  </div>
                  <div className="text-[9px] font-mono font-bold tracking-[0.12em] uppercase flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    <span>Resmi Berangkat</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {(mode === 'ceremony' || replayCount > 0) &&
          isStamped &&
          SPARKLES.map((sp, i) => (
            <motion.span
              key={`sp-d-${replayCount}-${i}`}
              initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
              animate={{ x: sp.x, y: sp.y, scale: [0, 1.25, 0], opacity: [0, 1, 0] }}
              transition={{ duration: 0.65, delay: sp.delay, ease: 'easeOut' }}
              className="pointer-events-none absolute rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              style={{ width: sp.size, height: sp.size }}
            />
          ))}
      </div>

      <div className="flex items-center justify-between text-[10px] font-mono text-[#7D6540]/85 border-t border-[#C5A464]/35 pt-2">
        <span>HLC-B2 &lt;&lt; BANYUWANGI</span>
        <span>HAL 01–02</span>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Buku Paspor Penjelajah & Stempel 9 Pos"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/12 blur-[100px]" />
          </div>

          <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-4 sm:gap-5 py-3">
            {/* Top utility bar */}
            <div className="w-full max-w-[660px] flex items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-semibold text-amber-300 flex items-center gap-2 min-w-0">
                <Compass className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {!isBookOpen
                    ? 'Membuka Paspor Penjelajah...'
                    : spread === 0
                    ? hasBasecampStamp
                      ? `Buku Paspor Resmi · ${totalDone}/${LEARNING_STAGES.length} Stempel`
                      : 'Paspor Penjelajah · Belum Disahkan'
                    : spread === 1
                    ? 'Koleksi Stempel · Hari 1 (Pos 01–05)'
                    : 'Koleksi Stempel · Hari 2 (Pos 06–09)'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleSound}
                  title={soundEnabled ? 'Matikan suara efek' : 'Aktifkan suara efek'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/8 border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
                  <span className="hidden sm:inline">{soundEnabled ? 'Suara' : 'Mati'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReplayCount((c) => c + 1)}
                  title="Putar ulang animasi buka sampul"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/8 border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Animasi</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup buku paspor"
                  className="p-2 rounded-xl bg-white/8 border border-white/15 text-slate-200 hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* DESKTOP 3D BOOK-OPEN PASSPORT SPREAD */}
            <div
              className="hidden sm:flex items-center justify-center w-full"
              style={{ perspective: '1600px' }}
            >
              <motion.div
                initial={{ scale: mode === 'book' ? 0.96 : 0.9, opacity: 0, x: mode === 'book' && replayCount === 0 ? '0%' : '-25%' }}
                animate={{
                  scale: isStamped && !isReady ? [1, 1.015, 0.992, 1] : 1,
                  opacity: 1,
                  x: isBookOpen ? '0%' : '-25%',
                  y: isStamped && !isReady ? [0, 4, -2, 0] : 0,
                }}
                transition={{
                  opacity: { duration: 0.3 },
                  scale: { duration: 0.45 },
                  x: { duration: 0.95, ease: [0.22, 1, 0.36, 1] },
                  y: { duration: 0.25 },
                }}
                className="relative w-[640px] h-[412px]"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 w-[92%] h-7 rounded-full bg-black/55 blur-xl" />

                {/* RIGHT HALF: FIXED INNER PAGE */}
                <div className="absolute right-0 top-0 w-1/2 h-full rounded-r-2xl bg-gradient-to-br from-[#FBF5E8] via-[#F5EBD4] to-[#EADBC0] border-2 border-[#C8A45D]/70 border-l-0 shadow-2xl overflow-hidden text-slate-900">
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#5D4322]/30 via-[#5D4322]/10 to-transparent" />
                  <div className="absolute inset-3 rounded-xl border border-[#B08A44]/40 pointer-events-none" />

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`right-${spread}`}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className="h-full"
                    >
                      {spread === 0 ? (
                        renderIdentityRight()
                      ) : (
                        <div className="relative h-full p-6 pl-8 flex flex-col justify-between">
                          <div className="flex items-center justify-between text-[10px] font-mono font-bold tracking-[0.16em] text-[#7A5922] uppercase">
                            <span>{spread === 1 ? 'Stempel Hari 1' : 'Stempel Hari 2'}</span>
                            <span>{spread === 1 ? 'Pos 04–05' : 'Pos 08–09'}</span>
                          </div>
                          <div className="space-y-3 my-auto">
                            {(spread === 1 ? day1Right : day2Right).map((st, idx) => (
                              <StampSlot
                                key={st.id}
                                stage={st}
                                stageIdx={(spread === 1 ? 3 : 7) + idx}
                                completedStages={completedStages}
                                onSelectStage={handleStageSelect}
                              />
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-mono text-[#7D6540]/85 border-t border-[#C5A464]/35 pt-2">
                            <span>HLC-B2 &lt;&lt; STEMPEL</span>
                            <span>{spread === 1 ? 'HAL 04' : 'HAL 06'}</span>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* LEFT HALF / ROTATING FRONT COVER */}
                <motion.div
                  initial={{ rotateY: mode === 'book' && replayCount === 0 ? -180 : 0 }}
                  animate={{ rotateY: isBookOpen ? -180 : 0 }}
                  transition={{ duration: mode === 'book' && replayCount === 0 ? 0.01 : 0.95, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 top-0 w-1/2 h-full origin-left"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* OUTER FRONT COVER */}
                  <div
                    className="absolute inset-0 rounded-r-2xl rounded-l-md bg-gradient-to-br from-[#102042] via-[#172D5C] to-[#0B1630] border-2 border-[#D4AF37]/80 shadow-2xl overflow-hidden flex flex-col items-center justify-between p-7 text-center"
                    style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
                    <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#D4AF37]/55" />
                    <div className="pointer-events-none absolute inset-[18px] rounded-lg border border-[#D4AF37]/25" />

                    <div className="relative pt-2 space-y-1">
                      <div className="text-[10px] font-mono tracking-[0.26em] text-[#E9C968] uppercase">
                        Holiday Learning Class · Batch 2
                      </div>
                      <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#D4AF37]/70 to-transparent" />
                    </div>

                    <div className="relative flex flex-col items-center gap-3">
                      <div className="w-24 h-24 rounded-full border-2 border-[#D4AF37]/80 bg-[#0D1A37]/70 flex items-center justify-center shadow-inner">
                        <div className="w-[78px] h-[78px] rounded-full border border-dashed border-[#E9C968]/60 flex items-center justify-center">
                          <Compass className="w-11 h-11 text-[#E9C968]" />
                        </div>
                      </div>
                      <div>
                        <div className="text-2xl font-black tracking-[0.12em] text-[#F7E39B] uppercase leading-tight">
                          PASPOR
                        </div>
                        <div className="text-sm font-bold tracking-[0.24em] text-[#E9C968] uppercase mt-0.5">
                          PENJELAJAH
                        </div>
                      </div>
                    </div>

                    <div className="relative w-full pb-2 space-y-1.5">
                      <div className="text-[10px] uppercase tracking-[0.2em] text-[#CBB573]">
                        AI Creative Studio
                      </div>
                      <div className="mx-auto max-w-[210px] truncate rounded-md border border-[#D4AF37]/35 bg-[#0A142B]/70 px-3 py-1 text-xs font-semibold text-[#FCEBB6]">
                        {displayName}
                      </div>
                    </div>
                  </div>

                  {/* INSIDE LEFT PAGE (flips through spreads 0, 1, 2) */}
                  <div
                    className="absolute inset-0 rounded-l-2xl bg-gradient-to-bl from-[#F8F0DD] via-[#F2E5C9] to-[#E7D4B1] border-2 border-[#C8A45D]/70 border-r-0 shadow-2xl overflow-hidden text-slate-900"
                    style={{
                      transform: 'rotateY(180deg)',
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#5D4322]/30 via-[#5D4322]/10 to-transparent" />
                    <div className="absolute inset-3 rounded-xl border border-[#B08A44]/40 pointer-events-none" />

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`left-${spread}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.2 }}
                        className="h-full"
                      >
                        {spread === 0 ? (
                          renderIdentityLeft()
                        ) : (
                          <div className="relative h-full p-6 pr-8 flex flex-col justify-between">
                            <div className="flex items-center justify-between text-[10px] font-mono font-bold tracking-[0.16em] text-[#7A5922] uppercase">
                              <span>{spread === 1 ? 'Stempel Hari 1' : 'Stempel Hari 2'}</span>
                              <span>{spread === 1 ? 'Pos 01–03' : 'Pos 06–07'}</span>
                            </div>
                            <div className={`${spread === 1 ? 'space-y-2' : 'space-y-3'} my-auto`}>
                              {(spread === 1 ? day1Left : day2Left).map((st, idx) => (
                                <StampSlot
                                  key={st.id}
                                  stage={st}
                                  stageIdx={(spread === 1 ? 0 : 5) + idx}
                                  completedStages={completedStages}
                                  compact={spread === 1}
                                  onSelectStage={handleStageSelect}
                                />
                              ))}
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono text-[#7D6540]/85 border-t border-[#C5A464]/35 pt-2">
                              <span>{spread === 1 ? 'HAL 03' : 'HAL 05'}</span>
                              <span>BANYUWANGI</span>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </motion.div>
              </motion.div>
            </div>

            {/* MOBILE SINGLE-PAGE PASSPORT VIEW */}
            <div className="sm:hidden w-full max-w-[360px]">
              <div className="relative min-h-[420px] rounded-2xl bg-gradient-to-br from-[#FBF5E8] via-[#F5EBD4] to-[#EADBC0] border-2 border-[#C8A45D]/75 shadow-2xl overflow-hidden text-slate-900">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`mob-${spread}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="h-full"
                  >
                    {spread === 0 ? (
                      <div className="p-5 space-y-4">
                        <div className="flex items-center justify-between text-[10px] font-mono font-bold tracking-[0.14em] text-[#7A5922] uppercase">
                          <span>Identitas Paspor</span>
                          <span>{totalDone}/{LEARNING_STAGES.length} Pos</span>
                        </div>
                        <div className="border-b border-[#C5A464]/45 pb-2.5">
                          <div className="text-lg font-extrabold text-[#12203E] truncate">{displayName}</div>
                          <div className="text-xs text-[#4A5568] truncate">{displaySchool}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl bg-white/70 border border-[#C5A464]/40 p-2.5">
                            <div className="text-[10px] font-semibold uppercase text-[#7D6540]">Skor Bekal</div>
                            <div className="text-xl font-black text-[#12203E] tabular-nums mt-0.5">
                              {displayScore !== undefined ? `${displayScore}/100` : 'Belum Tes'}
                            </div>
                          </div>
                          <div className="rounded-xl bg-white/70 border border-[#C5A464]/40 p-2.5">
                            <div className="text-[10px] font-semibold uppercase text-[#7D6540]">Peringkat</div>
                            <div className="text-xs font-extrabold text-[#9A3412] mt-1 leading-snug">
                              {getAdventureRank(totalDone)}
                            </div>
                          </div>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#C5A464]/30 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-amber-500 to-rose-600"
                            style={{ width: `${Math.max(totalDone > 0 ? 10 : 0, pctDone)}%` }}
                          />
                        </div>
                        <div className="relative h-24 flex items-center justify-center">
                          {hasBasecampStamp ? (
                            <div className="px-4 py-2 rounded-xl border-[3px] border-red-700 bg-red-600/8 text-red-700 text-center -rotate-6">
                              <div className="text-[9px] font-mono font-bold tracking-[0.18em] uppercase">
                                Pos 01 · Basecamp
                              </div>
                              <div className="text-lg font-black tracking-[0.14em] my-0.5">DISAHKAN</div>
                            </div>
                          ) : (
                            <div className="w-full h-20 rounded-xl border-2 border-dashed border-[#B08A44]/40 flex items-center justify-center text-[11px] font-mono text-[#7D6540]">
                              Selesaikan Pos 01 untuk Stempel Basecamp
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 space-y-2.5">
                        <div className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-[#7A5922] text-center">
                          {spread === 1 ? 'Stempel Hari 1 · Pos 01–05' : 'Stempel Hari 2 · Pos 06–09'}
                        </div>
                        {(spread === 1 ? LEARNING_STAGES.slice(0, 5) : LEARNING_STAGES.slice(5, 9)).map((st, idx) => (
                          <StampSlot
                            key={st.id}
                            stage={st}
                            stageIdx={(spread === 1 ? 0 : 5) + idx}
                            completedStages={completedStages}
                            compact={spread === 1}
                            onSelectStage={handleStageSelect}
                          />
                        ))}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Page-flip navigation tabs */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: isReady ? 1 : 0.2 }}
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              <button
                type="button"
                disabled={spread === 0}
                onClick={() => changeSpread((spread - 1) as SpreadIndex)}
                aria-label="Halaman sebelumnya"
                className="p-2 rounded-xl bg-white/8 border border-white/15 text-slate-200 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {SPREAD_TABS.map((tab) => {
                const active = spread === tab.idx;
                return (
                  <button
                    key={tab.idx}
                    type="button"
                    onClick={() => changeSpread(tab.idx)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-400 border-amber-300 text-slate-950 font-bold'
                        : 'bg-white/8 border-white/15 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`hidden sm:inline ml-1.5 font-mono text-[10px] ${active ? 'text-slate-900/75' : 'text-slate-400'}`}>
                      {tab.pages}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                disabled={spread === 2}
                onClick={() => changeSpread((spread + 1) as SpreadIndex)}
                aria-label="Halaman berikutnya"
                className="p-2 rounded-xl bg-white/8 border border-white/15 text-slate-200 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </motion.div>

            {/* Bottom action buttons */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: isReady ? 1 : 0.25, y: isReady ? 0 : 8 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-[640px] flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/15 transition-colors cursor-pointer"
              >
                {mode === 'ceremony' ? 'Lihat Peta Bekal Awal' : 'Tutup Buku Paspor'}
              </button>
              {mode === 'ceremony' && onGoNext && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoNext();
                  }}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  <span>Berangkat ke Pos 2</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
