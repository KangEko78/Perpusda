import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Award, Sparkles, X } from 'lucide-react';
import type { LearningStageId } from '../types/studio.ts';
import { LEARNING_STAGES, MISSION_BADGES } from '../data/curriculum.ts';

interface BadgeUnlockCelebrationProps {
  unlockedStage: LearningStageId | null;
  totalCompleted: number;
  onClose: () => void;
  onGoNextStage?: (stage: LearningStageId) => void;
  onGoMap?: () => void;
}

export const BadgeUnlockCelebration: React.FC<BadgeUnlockCelebrationProps> = ({
  unlockedStage,
  totalCompleted,
  onClose,
  onGoNextStage,
  onGoMap,
}) => {
  useEffect(() => {
    if (!unlockedStage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [unlockedStage, onClose]);

  const stageInfo = unlockedStage
    ? LEARNING_STAGES.find((s) => s.id === unlockedStage) || null
    : null;
  const badgeName = unlockedStage ? MISSION_BADGES[unlockedStage] : '';
  const currentIdx = unlockedStage
    ? LEARNING_STAGES.findIndex((s) => s.id === unlockedStage)
    : -1;
  const nextStage =
    currentIdx >= 0 && currentIdx + 1 < LEARNING_STAGES.length
      ? LEARNING_STAGES[currentIdx + 1]
      : null;

  return (
    <AnimatePresence>
      {unlockedStage && stageInfo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="badge-unlock-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-[#0F172A] border border-amber-400/45 rounded-3xl p-6 sm:p-7 text-center space-y-5 shadow-2xl overflow-hidden"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <motion.div
              initial={{ rotate: -10, scale: 0.8 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.08 }}
              className="mx-auto w-20 h-20 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300"
            >
              <Award className="w-10 h-10" />
            </motion.div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Lencana Petualangan Terbuka · {totalCompleted}/{LEARNING_STAGES.length} Selesai</span>
              </div>
              <h3 id="badge-unlock-title" className="text-2xl font-bold text-white">
                {badgeName}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Hebat! Kamu baru saja menuntaskan{' '}
                <strong className="text-amber-300">
                  Misi {stageInfo.nomor}: {stageInfo.judul}
                </strong>
                . {nextStage ? `Perjalanan berlanjut ke ${nextStage.judul}!` : 'Seluruh misi sutradara muda telah tuntas!'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Tetap di Sini
              </button>
              {onGoMap && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoMap();
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-sky-400/40 bg-sky-500/15 text-sm font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                >
                  Lihat di Peta
                </button>
              )}
              {nextStage && onGoNextStage && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoNextStage(nextStage.id);
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 cursor-pointer"
                >
                  <span>Lanjut Misi {nextStage.nomor}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
