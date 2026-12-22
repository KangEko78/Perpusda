import React, { useState } from 'react';
import { Award, Check, Copy, Shield, Sparkles } from 'lucide-react';
import type {
  CharacterRecord,
  DiagnosisRecord,
  LearningStageId,
  ParticipantRecord,
} from '../types/studio.ts';

import { LEARNING_STAGES } from '../data/curriculum.ts';

interface DirectorPassportBarProps {
  participant: ParticipantRecord | null;
  diagnosis: DiagnosisRecord | null;
  character: CharacterRecord | null;
  completedStages: LearningStageId[];
  onOpenPassport?: () => void;
}

function getAdventureTitle(completedCount: number): string {
  if (completedCount >= 9) return 'Sutradara Utama Ramadhan';
  if (completedCount >= 6) return 'Kreator Film Petualang';
  if (completedCount >= 2) return 'Peracik Pahlawan Muda';
  return 'Penjelajah Pemula';
}

export const DirectorPassportBar: React.FC<DirectorPassportBarProps> = ({
  participant,
  diagnosis,
  character,
  completedStages,
  onOpenPassport,
}) => {
  const [copiedAnchor, setCopiedAnchor] = useState(false);

  const displayName =
    diagnosis?.namaSiswa ||
    (participant?.nama && !/^Peserta \d+$/i.test(participant.nama)
      ? participant.nama
      : 'Calon Sutradara');

  const colorA = character?.paletWarna?.[0] || '#0284C7';
  const colorB = character?.paletWarna?.[1] || '#F59E0B';
  const adventureTitle = getAdventureTitle(completedStages.length);

  const handleCopyAnchor = async () => {
    if (!character?.promptKonsistensi) return;
    try {
      await navigator.clipboard.writeText(character.promptKonsistensi);
      setCopiedAnchor(true);
      setTimeout(() => setCopiedAnchor(false), 1600);
    } catch {
      setCopiedAnchor(false);
    }
  };

  return (
    <div className="bg-[#0B1120]/90 border-b border-white/10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span
            className="w-7 h-7 rounded-lg border border-white/25 flex items-center justify-center shrink-0"
            style={{
              background: `linear-gradient(135deg, ${colorA}, ${colorB})`,
            }}
            aria-hidden="true"
          >
            <Shield className="w-3.5 h-3.5 text-white" />
          </span>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-bold text-white truncate">{displayName}</span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="text-amber-300 font-semibold">{adventureTitle}</span>
            {character && (
              <>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300 font-medium truncate">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="truncate">Tokoh: {character.namaKarakter}</span>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {character?.promptKonsistensi && (
            <button
              type="button"
              onClick={handleCopyAnchor}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer transition-colors whitespace-nowrap"
            >
              {copiedAnchor ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-sky-300" />
              )}
              <span>{copiedAnchor ? 'Kunci Tokoh Tersalin' : 'Salin Kunci Tokoh'}</span>
            </button>
          )}
          {onOpenPassport ? (
            <button
              type="button"
              onClick={onOpenPassport}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-200 hover:bg-amber-400/25 font-semibold tabular-nums whitespace-nowrap cursor-pointer transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>Buku Paspor · {completedStages.length}/{LEARNING_STAGES.length}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 tabular-nums whitespace-nowrap">
              <Award className="w-3.5 h-3.5" />
              <span>{completedStages.length}/{LEARNING_STAGES.length} Lencana</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
