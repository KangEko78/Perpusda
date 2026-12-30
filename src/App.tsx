import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowRight, Lock, Menu, X } from 'lucide-react';
import type {
  CharacterRecord,
  DiagnosisRecord,
  FinalEvaluationRecord,
  LearningProgressRecord,
  LearningStageId,
  ParticipantRecord,
  StoryboardRecord,
  StudioDatabase,
} from './types/studio.ts';
import { getNextUnlockedStage, isStageUnlocked, LEARNING_STAGES } from './data/curriculum.ts';
import { HeroHome } from './components/HeroHome.tsx';
import { DiagnosisSection } from './components/DiagnosisSection.tsx';
import { SpeakerMaterialsSection } from './components/SpeakerMaterialsSection.tsx';
import { CharacterStudioSection } from './components/CharacterStudioSection.tsx';
import { StoryboardSection } from './components/StoryboardSection.tsx';
import { ProductionStudioSection } from './components/ProductionStudioSection.tsx';
import { EvaluationSection } from './components/EvaluationSection.tsx';
import { FacilitatorDashboard } from './components/FacilitatorDashboard.tsx';
import { DirectorPassportBar } from './components/DirectorPassportBar.tsx';
import { BadgeUnlockCelebration } from './components/BadgeUnlockCelebration.tsx';
import { BasecampLoadingOverlay } from './components/BasecampLoadingOverlay.tsx';
import { PassportCeremonyModal } from './components/PassportCeremonyModal.tsx';
import {
  playBasecampPortalSound,
  startAdventureBgm,
  stopAdventureBgm,
} from './lib/adventureAudio.ts';
import { DispusipLogo } from './components/DispusipLogo.tsx';
import {
  loadLocalStudioCache,
  mergeStudioDatabases,
  saveLocalStudioCache,
} from './lib/localCache.ts';

type TopView = 'home' | 'materials' | 'stage' | 'facilitator';

const EMPTY_DB: StudioDatabase = {
  PESERTA: [],
  DIAGNOSIS_AWAL: [],
  KARAKTER_AI: [],
  STORYBOARD: [],
  PROGRES_BELAJAR: [],
  EVALUASI_AKHIR: [],
};

export default function App() {
  const [db, setDb] = useState<StudioDatabase>(() => loadLocalStudioCache() || EMPTY_DB);
  const [loading, setLoading] = useState(() => !loadLocalStudioCache());
  const [activeParticipantId, setActiveParticipantId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem('hlc2_participant_id') || '';
  });
  const [view, setView] = useState<TopView>('home');
  const [activeStage, setActiveStage] = useState<LearningStageId>('diagnosis');
  const [prefilledPrompts, setPrefilledPrompts] = useState<Partial<Record<LearningStageId, string>>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unlockedBadgeStage, setUnlockedBadgeStage] = useState<LearningStageId | null>(null);
  const [showBasecampLoader, setShowBasecampLoader] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [userMutedBgm, setUserMutedBgm] = useState(false);
  const [passportBookOpen, setPassportBookOpen] = useState(false);
  const [stageLockNotice, setStageLockNotice] = useState<{
    attemptedStage: LearningStageId;
    requiredStage: LearningStageId;
  } | null>(null);
  const prevCompletedRef = useRef<{ participantId: string; stages: LearningStageId[] } | null>(null);

  useEffect(() => {
    saveLocalStudioCache(db);
  }, [db]);

  useEffect(() => {
    if (activeParticipantId && typeof window !== 'undefined') {
      window.localStorage.setItem('hlc2_participant_id', activeParticipantId);
    }
  }, [activeParticipantId]);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch('/api/studio/state');
      const json = await res.json();
      if (json.ok && json.db) {
        const merged = mergeStudioDatabases(json.db as StudioDatabase, loadLocalStudioCache());
        saveLocalStudioCache(merged);
        setDb(merged);
        setActiveParticipantId((prev) => {
          if (prev && merged.PESERTA.some((p: ParticipantRecord) => p.participantId === prev)) {
            return prev;
          }
          const savedId =
            typeof window !== 'undefined' ? window.localStorage.getItem('hlc2_participant_id') : null;
          if (savedId && merged.PESERTA.some((p: ParticipantRecord) => p.participantId === savedId)) {
            return savedId;
          }
          const diagnosedIds = new Set(
            merged.DIAGNOSIS_AWAL.map((d) => d.participantId)
          );
          const nextAvailable = merged.PESERTA.find(
            (p) => !diagnosedIds.has(p.participantId)
          );
          const chosenId = nextAvailable?.participantId || merged.PESERTA[0]?.participantId || '';
          if (chosenId && typeof window !== 'undefined') {
            window.localStorage.setItem('hlc2_participant_id', chosenId);
          }
          return chosenId;
        });
      }
    } catch {
      // Tetap gunakan cache lokal perangkat jika server sedang tidak terjangkau
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const activeParticipant =
    db.PESERTA.find((p) => p.participantId === activeParticipantId) || null;
  const activeDiagnosis =
    db.DIAGNOSIS_AWAL.find((d) => d.participantId === activeParticipantId) || null;
  const activeCharacter =
    db.KARAKTER_AI.find((c) => c.participantId === activeParticipantId) || null;
  const activeStoryboard =
    db.STORYBOARD.find((s) => s.participantId === activeParticipantId) || null;
  const activeProgress =
    db.PROGRES_BELAJAR.find((p) => p.participantId === activeParticipantId) || null;
  const activeEvaluation =
    db.EVALUASI_AKHIR.find((e) => e.participantId === activeParticipantId) || null;

  useEffect(() => {
    return () => {
      stopAdventureBgm();
    };
  }, []);

  const handleFinishBasecampLoader = useCallback(() => {
    stopAdventureBgm();
    setBgmPlaying(false);
    setShowBasecampLoader(false);
  }, []);

  const handleToggleBgm = useCallback(() => {
    if (bgmPlaying) {
      stopAdventureBgm();
      setBgmPlaying(false);
      setUserMutedBgm(true);
    } else {
      startAdventureBgm();
      setBgmPlaying(true);
      setUserMutedBgm(false);
    }
  }, [bgmPlaying]);

  const completedStages = activeProgress?.tahapSelesai ?? [];
  const nextUnlockedStage = getNextUnlockedStage(completedStages);

  const navigateToStage = (stage: LearningStageId) => {
    if (!isStageUnlocked(stage, completedStages)) {
      setStageLockNotice({
        attemptedStage: stage,
        requiredStage: nextUnlockedStage.id,
      });
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setStageLockNotice(null);
    const enteringPos1 =
      stage === 'diagnosis' && !(view === 'stage' && activeStage === 'diagnosis');
    if (enteringPos1) {
      setShowBasecampLoader(true);
      if (!userMutedBgm) {
        playBasecampPortalSound();
        startAdventureBgm();
        setBgmPlaying(true);
      }
    }
    setActiveStage(stage);
    setView('stage');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateStageWithPrompt = (stage: LearningStageId, promptText: string) => {
    setPrefilledPrompts((prev) => ({ ...prev, [stage]: promptText }));
    navigateToStage(stage);
  };

  const appendCompletedStageOptimistic = (
    prevList: LearningProgressRecord[],
    participantId: string,
    stagesToAdd: LearningStageId[]
  ): LearningProgressRecord[] => {
    const exists = prevList.some((p) => p.participantId === participantId);
    if (!exists) {
      return [
        ...prevList,
        {
          participantId,
          materiSelesai: [],
          skorKuisMateri: {},
          tahapSelesai: stagesToAdd,
          videoConfig: {
            durasiDetik: [5, 5, 5, 6, 5],
            transisi: 'Crossfade Sinematik',
            musikMood: 'Petualangan Heroik',
            catatanSubtitel: '',
            checklistEkspor: [false, false, false, false],
            videoSelesai: false,
          },
          presentasiConfig: {
            judulPresentasi: '',
            skripPitch: '',
            siapPresentasi: false,
          },
          waktuUpdate: new Date().toISOString(),
        },
      ];
    }
    return prevList.map((p) =>
      p.participantId === participantId
        ? {
            ...p,
            tahapSelesai: Array.from(new Set([...(p.tahapSelesai || []), ...stagesToAdd])),
          }
        : p
    );
  };

  const updateDbAndCache = (updater: (prev: StudioDatabase) => StudioDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveLocalStudioCache(next);
      return next;
    });
  };

  const handleDiagnosisSaved = (record: DiagnosisRecord, updatedParticipant?: ParticipantRecord) => {
    updateDbAndCache((prev) => {
      const exists = prev.DIAGNOSIS_AWAL.some((d) => d.participantId === record.participantId);
      return {
        ...prev,
        PESERTA: updatedParticipant
          ? prev.PESERTA.map((p) =>
              p.participantId === updatedParticipant.participantId ? updatedParticipant : p
            )
          : prev.PESERTA,
        DIAGNOSIS_AWAL: exists
          ? prev.DIAGNOSIS_AWAL.map((d) => (d.participantId === record.participantId ? record : d))
          : [...prev.DIAGNOSIS_AWAL, record],
        PROGRES_BELAJAR: appendCompletedStageOptimistic(
          prev.PROGRES_BELAJAR,
          record.participantId,
          ['diagnosis']
        ),
      };
    });
    setStageLockNotice(null);
    loadState();
  };

  const handleCharacterSaved = (record: CharacterRecord) => {
    updateDbAndCache((prev) => {
      const exists = prev.KARAKTER_AI.some((c) => c.participantId === record.participantId);
      return {
        ...prev,
        KARAKTER_AI: exists
          ? prev.KARAKTER_AI.map((c) => (c.participantId === record.participantId ? record : c))
          : [...prev.KARAKTER_AI, record],
        PROGRES_BELAJAR: appendCompletedStageOptimistic(
          prev.PROGRES_BELAJAR,
          record.participantId,
          ['selfie_superhero', 'character_design']
        ),
      };
    });
    setStageLockNotice(null);
    loadState();
  };

  const handleStoryboardSaved = (record: StoryboardRecord) => {
    updateDbAndCache((prev) => {
      const exists = prev.STORYBOARD.some((s) => s.participantId === record.participantId);
      return {
        ...prev,
        STORYBOARD: exists
          ? prev.STORYBOARD.map((s) => (s.participantId === record.participantId ? record : s))
          : [...prev.STORYBOARD, record],
        PROGRES_BELAJAR: appendCompletedStageOptimistic(
          prev.PROGRES_BELAJAR,
          record.participantId,
          ['storyboard']
        ),
      };
    });
    setStageLockNotice(null);
    loadState();
  };

  const handleProgressUpdated = (record: LearningProgressRecord) => {
    updateDbAndCache((prev) => {
      const exists = prev.PROGRES_BELAJAR.some((p) => p.participantId === record.participantId);
      return {
        ...prev,
        PROGRES_BELAJAR: exists
          ? prev.PROGRES_BELAJAR.map((p) => (p.participantId === record.participantId ? record : p))
          : [...prev.PROGRES_BELAJAR, record],
      };
    });
    setStageLockNotice(null);
  };

  const handleEvaluationSaved = (record: FinalEvaluationRecord) => {
    updateDbAndCache((prev) => {
      const exists = prev.EVALUASI_AKHIR.some((e) => e.participantId === record.participantId);
      return {
        ...prev,
        EVALUASI_AKHIR: exists
          ? prev.EVALUASI_AKHIR.map((e) => (e.participantId === record.participantId ? record : e))
          : [...prev.EVALUASI_AKHIR, record],
        PROGRES_BELAJAR: appendCompletedStageOptimistic(
          prev.PROGRES_BELAJAR,
          record.participantId,
          ['evaluasi']
        ),
      };
    });
    setStageLockNotice(null);
    loadState();
  };

  useEffect(() => {
    if (loading || !activeParticipantId) return;
    const prev = prevCompletedRef.current;
    if (!prev || prev.participantId !== activeParticipantId) {
      prevCompletedRef.current = { participantId: activeParticipantId, stages: [...completedStages] };
      return;
    }
    const newlyAdded = completedStages.find((stageId) => !prev.stages.includes(stageId));
    prevCompletedRef.current = { participantId: activeParticipantId, stages: [...completedStages] };
    if (newlyAdded) {
      setUnlockedBadgeStage(newlyAdded);
    }
  }, [loading, activeParticipantId, completedStages]);

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#070B14] text-slate-100 cinema-ambient">
      {/* Top Bar Contract: 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#070B14]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setView('home');
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <DispusipLogo className="w-9 h-9" />
            <span>AI Creative Studio</span>
          </button>

          <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => setView('home')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => navigateToStage('diagnosis')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'stage' && activeStage === 'diagnosis' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              Diagnosis
            </button>
            <button
              type="button"
              onClick={() => setView('materials')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'materials' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              Materi
            </button>
            <button
              type="button"
              onClick={() => navigateToStage('selfie_superhero')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'stage' && activeStage !== 'diagnosis' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              Studio AI
            </button>
            <button
              type="button"
              onClick={() => setView('facilitator')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'facilitator' ? 'text-amber-400 underline underline-offset-8' : ''
              }`}
            >
              Fasilitator
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateToStage(nextUnlockedStage.id)}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mulai Pos {nextUnlockedStage.nomor}
            </button>
            <button
              type="button"
              aria-label="Menu navigasi"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg border border-white/15 text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0B1120] px-4 py-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setView('home');
                setMobileMenuOpen(false);
              }}
              className="min-h-[44px] px-3.5 py-2.5 text-sm font-semibold text-slate-200 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => navigateToStage('diagnosis')}
              className="min-h-[44px] px-3.5 py-2.5 text-sm font-semibold text-slate-200 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Diagnosis
            </button>
            <button
              type="button"
              onClick={() => {
                setView('materials');
                setMobileMenuOpen(false);
              }}
              className="min-h-[44px] px-3.5 py-2.5 text-sm font-semibold text-slate-200 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Materi
            </button>
            <button
              type="button"
              onClick={() => navigateToStage('selfie_superhero')}
              className="min-h-[44px] px-3.5 py-2.5 text-sm font-semibold text-slate-200 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Studio AI
            </button>
            <button
              type="button"
              onClick={() => {
                setView('facilitator');
                setMobileMenuOpen(false);
              }}
              className="col-span-2 min-h-[44px] px-3.5 py-2.5 text-sm font-semibold text-slate-200 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              Dashboard Fasilitator
            </button>
          </div>
        )}
      </header>

      {/* Widescreen Film Reel Stepper */}
      {view === 'stage' && (
        <div className="bg-[#0B1120]/95 border-b border-white/10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 overflow-x-auto">
            <div className="flex items-center gap-2 min-w-max">
              {LEARNING_STAGES.map((st) => {
                const isCurrent = activeStage === st.id;
                const isDone = completedStages.includes(st.id);
                const isUnlocked = isStageUnlocked(st.id, completedStages);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => navigateToStage(st.id)}
                    aria-disabled={!isUnlocked}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                      isCurrent
                        ? 'bg-amber-400 text-slate-950 cursor-pointer'
                        : isDone
                        ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/35 hover:bg-emerald-500/25 cursor-pointer'
                        : isUnlocked
                        ? 'text-slate-200 bg-white/[0.03] border border-white/10 hover:bg-white/10 cursor-pointer'
                        : 'text-slate-500 bg-white/[0.02] border border-white/5 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    {!isUnlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                    <span className="font-mono">{st.nomor}</span>
                    <span>{st.judul}</span>
                    {isDone && !isCurrent && <span aria-label="Selesai">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Adventure Companion Passport Bar */}
      {view === 'stage' && activeStage !== 'diagnosis' && (
        <DirectorPassportBar
          participant={activeParticipant}
          diagnosis={activeDiagnosis}
          character={activeCharacter}
          completedStages={completedStages}
          onOpenPassport={() => setPassportBookOpen(true)}
        />
      )}

      {/* Guided Sequential Lock Banner (when student attempts to jump past an incomplete Pos) */}
      {stageLockNotice && (() => {
        const attempted = LEARNING_STAGES.find((s) => s.id === stageLockNotice.attemptedStage);
        const required = LEARNING_STAGES.find((s) => s.id === stageLockNotice.requiredStage);
        if (!attempted || !required) return null;
        return (
          <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-5">
            <div
              role="status"
              className="rounded-2xl bg-amber-500/15 border border-amber-400/50 px-5 py-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 text-xs sm:text-sm text-amber-100">
                <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-300">
                    Pos {attempted.nomor} ({attempted.judul}) belum terbuka!
                  </span>{' '}
                  Siswa wajib menempuh misi secara berurutan mulai dari Pos 01. Yuk selesaikan{' '}
                  <span className="font-bold text-white">
                    Pos {required.nomor}: {required.judul}
                  </span>{' '}
                  terlebih dahulu.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateToStage(required.id)}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  <span>Buka Pos {required.nomor}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setStageLockNotice(null)}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {loading ? (
          <div className="bg-[#0F172A] border border-white/10 rounded-2xl p-10 text-center text-sm text-slate-300">
            Memuat studio animasi dan data pembelajaran...
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={view === 'stage' ? `stage-${activeStage}` : view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
            {view === 'home' && (
              <HeroHome
                participants={db.PESERTA}
                activeParticipant={activeParticipant}
                activeDiagnosis={activeDiagnosis}
                activeCharacter={activeCharacter}
                activeStoryboard={activeStoryboard}
                completedStages={completedStages}
                onNavigateStage={navigateToStage}
                onOpenMaterials={() => setView('materials')}
                onOpenPassport={() => setPassportBookOpen(true)}
              />
            )}

            {view === 'materials' && (
              <SpeakerMaterialsSection
                participant={activeParticipant}
                progress={activeProgress}
                onProgressUpdated={handleProgressUpdated}
                onNavigateStageWithPrompt={handleNavigateStageWithPrompt}
              />
            )}

            {view === 'stage' && activeStage === 'diagnosis' && (
              <DiagnosisSection
                participant={activeParticipant}
                existingDiagnosis={activeDiagnosis}
                completedStages={completedStages}
                onSaved={handleDiagnosisSaved}
                onGoNext={() => navigateToStage('flipbook_muslim')}
                onNavigateStage={navigateToStage}
              />
            )}

            {view === 'stage' && activeStage === 'flipbook_muslim' && (
              <SpeakerMaterialsSection
                participant={activeParticipant}
                progress={activeProgress}
                initialSpeakerId="sumarli"
                stageMode
                onProgressUpdated={handleProgressUpdated}
                onNavigateStageWithPrompt={handleNavigateStageWithPrompt}
              />
            )}

            {view === 'stage' &&
              (activeStage === 'selfie_superhero' || activeStage === 'character_design') && (
                <CharacterStudioSection
                  participant={activeParticipant}
                  existingCharacter={activeCharacter}
                  initialFocus={activeStage}
                  prefilledPrompt={prefilledPrompts.selfie_superhero || prefilledPrompts.character_design}
                  onSaved={handleCharacterSaved}
                  onGoStoryboard={() => navigateToStage('storyboard')}
                />
              )}

            {view === 'stage' && activeStage === 'storyboard' && (
              <StoryboardSection
                participant={activeParticipant}
                character={activeCharacter}
                existingStoryboard={activeStoryboard}
                prefilledPrompt={prefilledPrompts.storyboard}
                onSaved={handleStoryboardSaved}
                onGoFlow={() => navigateToStage('google_flow')}
              />
            )}

            {view === 'stage' &&
              (activeStage === 'google_flow' ||
                activeStage === 'video_editing' ||
                activeStage === 'presentasi') && (
                <ProductionStudioSection
                  activeSubTab={activeStage}
                  onChangeSubTab={(tab) => navigateToStage(tab)}
                  participant={activeParticipant}
                  character={activeCharacter}
                  storyboard={activeStoryboard}
                  progress={activeProgress}
                  prefilledPrompt={prefilledPrompts.google_flow}
                  onProgressUpdated={handleProgressUpdated}
                  onGoEvaluation={() => navigateToStage('evaluasi')}
                />
              )}

            {view === 'stage' && activeStage === 'evaluasi' && (
              <EvaluationSection
                participant={activeParticipant}
                diagnosis={activeDiagnosis}
                existingEvaluation={activeEvaluation}
                onSaved={handleEvaluationSaved}
              />
            )}

            {view === 'facilitator' && (
              <FacilitatorDashboard db={db} onRefresh={loadState} />
            )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Cinema Footer */}
      <footer className="border-t border-white/10 bg-[#070B14] mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <DispusipLogo className="w-8 h-8" />
            <span>
              AI Creative Learning Studio · DISPUSIP Kabupaten Banyuwangi · Holiday Learning Class Batch 2 · 30–31 Desember 2026
            </span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setView('materials')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Materi &amp; Lab Prompt
            </button>
            <button
              type="button"
              onClick={() => setView('facilitator')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Dashboard Fasilitator &amp; Code.gs
            </button>
          </div>
        </div>
      </footer>

      <BadgeUnlockCelebration
        unlockedStage={unlockedBadgeStage}
        totalCompleted={completedStages.length}
        onClose={() => setUnlockedBadgeStage(null)}
        onGoNextStage={(stage) => navigateToStage(stage)}
        onGoMap={() => {
          setView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <BasecampLoadingOverlay
        open={showBasecampLoader}
        bgmPlaying={bgmPlaying}
        onToggleBgm={handleToggleBgm}
        onFinish={handleFinishBasecampLoader}
      />

      <PassportCeremonyModal
        open={passportBookOpen}
        mode="book"
        diagnosis={activeDiagnosis}
        completedStages={completedStages}
        fallbackName={activeDiagnosis?.namaSiswa || activeParticipant?.nama || 'Penjelajah'}
        fallbackSchool={activeDiagnosis?.asalSekolah || activeParticipant?.sekolah || 'Banyuwangi'}
        onClose={() => setPassportBookOpen(false)}
        onNavigateStage={navigateToStage}
      />
    </div>
    </MotionConfig>
  );
}
