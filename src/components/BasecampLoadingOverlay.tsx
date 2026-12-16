import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, Music, Volume2, VolumeX } from 'lucide-react';

interface BasecampLoadingOverlayProps {
  open: boolean;
  bgmPlaying: boolean;
  onToggleBgm: () => void;
  onFinish: () => void;
}

const LOADING_MESSAGES = [
  'Membuka Gerbang Basecamp Banyuwangi...',
  'Menyalakan Obor Lentera & Musik Petualangan...',
  'Menyiapkan Paspor Penjelajah & Teka-Teki Kompas...',
];

export const BasecampLoadingOverlay: React.FC<BasecampLoadingOverlayProps> = ({
  open,
  bgmPlaying,
  onToggleBgm,
  onFinish,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }

    const t1 = window.setTimeout(() => setStepIdx(1), 700);
    const t2 = window.setTimeout(() => setStepIdx(2), 1450);
    const tDone = window.setTimeout(() => onFinishRef.current(), 2400);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(tDone);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Memasuki Pos 1 Basecamp Petualangan"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/95 backdrop-blur-xl p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 14, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: -10, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative max-w-md w-full rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#11192E] to-[#080D1A] p-7 text-center space-y-5 shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          >
            {/* Spinning Astrolabe / Brass Compass Seal */}
            <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-amber-400/60"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-2.5 rounded-full border border-sky-400/40"
              />
              <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/50 text-amber-300 flex items-center justify-center">
                <Compass className="w-8 h-8" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-mono font-semibold text-amber-300 tracking-wider uppercase">
                Pos 1 · Basecamp Ekspedisi
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Memasuki Gerbang Petualangan
              </h2>
              <p className="text-xs sm:text-sm text-sky-200 min-h-[20px]">
                {LOADING_MESSAGES[stepIdx]}
              </p>
            </div>

            {/* Animated Parchment-Gold Progress Bar */}
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 2.3, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full origin-left bg-gradient-to-r from-amber-500 via-amber-300 to-emerald-400 rounded-full"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Music className="w-3.5 h-3.5" />
                  <span>{bgmPlaying ? 'Audio Gerbang Aktif' : 'Audio Dijeda'}</span>
                </span>
                <span>Lencana 01/08</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onToggleBgm}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {bgmPlaying ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
                <span>{bgmPlaying ? 'Senyapkan Musik' : 'Putar Musik'}</span>
              </button>
              <button
                type="button"
                onClick={onFinish}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 cursor-pointer"
              >
                Masuk Sekarang
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
