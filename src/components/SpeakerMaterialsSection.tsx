import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, Copy, ExternalLink, RotateCcw, Sparkles } from 'lucide-react';
import type { LearningProgressRecord, LearningStageId, ParticipantRecord, SpeakerId } from '../types/studio.ts';
import {
  AGE_LEVEL_PRESETS,
  ISLAMIC_HERO_PRESETS,
  MANGA_STYLE_PRESETS,
  RAMADHAN_DOA_PRESETS,
  SPEAKER_MODULES,
  SPEAKER_PROMPT_LABS,
  buildSumarliFlipbookPrompt,
  buildSumarliPageImagePrompts,
  getNextUnlockedStage,
  isStageUnlocked,
  type AgeLevelId,
  type IslamicHeroPreset,
  type MangaStyleId,
  type RamadhanDoaPreset,
} from '../data/curriculum.ts';

interface SpeakerMaterialsSectionProps {
  participant: ParticipantRecord | null;
  progress: LearningProgressRecord | null;
  initialSpeakerId?: SpeakerId;
  stageMode?: boolean;
  onProgressUpdated: (updated: LearningProgressRecord) => void;
  onNavigateStageWithPrompt: (stage: LearningStageId, promptText: string) => void;
}

export const SpeakerMaterialsSection: React.FC<SpeakerMaterialsSectionProps> = ({
  participant,
  progress,
  initialSpeakerId = 'sumarli',
  stageMode = false,
  onProgressUpdated,
  onNavigateStageWithPrompt,
}) => {
  const [selectedId, setSelectedId] = useState<SpeakerId>(initialSpeakerId);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [checkedActivities, setCheckedActivities] = useState<Record<string, boolean>>({});
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedLabPrompt, setCopiedLabPrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    setSelectedId(initialSpeakerId);
    setFeedbackMsg('');
  }, [initialSpeakerId, stageMode]);

  const mod = SPEAKER_MODULES.find((m) => m.id === selectedId) || SPEAKER_MODULES[0];
  const lab = SPEAKER_PROMPT_LABS[selectedId];
  const isCompleted = progress?.materiSelesai.includes(mod.id) ?? false;
  const savedScore = progress?.skorKuisMateri?.[mod.id];
  const completedStageIds = progress?.tahapSelesai || [];
  const isStoryboardUnlocked = isStageUnlocked('storyboard', completedStageIds);
  const nextMapStage = getNextUnlockedStage(completedStageIds);

  const [varValues, setVarValues] = useState<Record<string, string>>({});
  const [customLabPrompt, setCustomLabPrompt] = useState<string>('');
  const [labPresetTab, setLabPresetTab] = useState<'doa' | 'tokoh'>('tokoh');
  const [selectedDoaId, setSelectedDoaId] = useState<string>('');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(ISLAMIC_HERO_PRESETS[0].id);
  const [mangaStyleId, setMangaStyleId] = useState<MangaStyleId>('anime_sinematik');
  const [ageLevelId, setAgeLevelId] = useState<AgeLevelId>('sd');
  const [includeMiniQuiz, setIncludeMiniQuiz] = useState<boolean>(true);
  const [showFallbackPrompts, setShowFallbackPrompts] = useState<boolean>(false);
  const [copiedImagePromptId, setCopiedImagePromptId] = useState<string>('');
  const [sumarliPracticeChecks, setSumarliPracticeChecks] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [sumarliMoralNote, setSumarliMoralNote] = useState<string>('');
  const [sumarliShareLink, setSumarliShareLink] = useState<string>('');
  const [copiedForGemini, setCopiedForGemini] = useState<boolean>(false);

  const practiceStorageKey = participant ? `hlc_sumarli_practice_${participant.participantId}` : 'hlc_sumarli_practice_guest';

  useEffect(() => {
    let localMoral = '';
    let localLink = '';
    try {
      const raw = localStorage.getItem(practiceStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { checks?: [boolean, boolean, boolean]; moralNote?: string; shareLink?: string };
        if (Array.isArray(parsed.checks) && parsed.checks.length === 3) {
          setSumarliPracticeChecks([Boolean(parsed.checks[0]), Boolean(parsed.checks[1]), Boolean(parsed.checks[2])]);
        }
        if (typeof parsed.moralNote === 'string') localMoral = parsed.moralNote;
        if (typeof parsed.shareLink === 'string') localLink = parsed.shareLink;
      }
    } catch {
      // Abaikan jika penyimpanan browser tidak tersedia
    }
    setSumarliMoralNote(progress?.sumarliMoralValue || localMoral);
    setSumarliShareLink(progress?.sumarliFlipbookLink || localLink);
  }, [practiceStorageKey, progress?.sumarliMoralValue, progress?.sumarliFlipbookLink]);

  const persistSumarliPractice = (checks: [boolean, boolean, boolean], moralNote: string, shareLink: string) => {
    try {
      localStorage.setItem(practiceStorageKey, JSON.stringify({ checks, moralNote, shareLink }));
    } catch {
      // Abaikan jika kuota localStorage penuh
    }
  };

  const handleTogglePracticeCheck = (index: 0 | 1 | 2, checked: boolean) => {
    const next: [boolean, boolean, boolean] = [...sumarliPracticeChecks] as [boolean, boolean, boolean];
    next[index] = checked;
    setSumarliPracticeChecks(next);
    persistSumarliPractice(next, sumarliMoralNote, sumarliShareLink);
  };

  const handleMoralNoteChange = (val: string) => {
    setSumarliMoralNote(val);
    persistSumarliPractice(sumarliPracticeChecks, val, sumarliShareLink);
  };

  const handleShareLinkChange = (val: string) => {
    setSumarliShareLink(val);
    persistSumarliPractice(sumarliPracticeChecks, sumarliMoralNote, val);
  };

  const handleCopyPromptForGemini = async () => {
    try {
      await navigator.clipboard.writeText(customLabPrompt);
      setCopiedForGemini(true);
      setTimeout(() => setCopiedForGemini(false), 2600);
    } catch {
      setCopiedForGemini(false);
    }
  };

  const allPracticeChecked = sumarliPracticeChecks.every(Boolean);

  const handleCompleteSumarliPractice = async () => {
    if (!participant) {
      setFeedbackMsg('Sesi peserta belum siap.');
      return;
    }
    if (!allPracticeChecked) {
      setFeedbackMsg('Centang ketiga langkah praktik di atas terlebih dahulu ya.');
      return;
    }
    const trimmedLink = sumarliShareLink.trim();
    if (trimmedLink && !/^https?:\/\/\S+/i.test(trimmedLink)) {
      setFeedbackMsg('Tautan Flipbook harus diawali https:// atau http:// yang valid.');
      return;
    }
    setSaving(true);
    setFeedbackMsg('');
    try {
      const nextMateri = Array.from(new Set([...(progress?.materiSelesai || []), 'sumarli'])) as SpeakerId[];
      const nextScores = { ...(progress?.skorKuisMateri || {}), sumarli: progress?.skorKuisMateri?.sumarli ?? 100 };
      const diagnosisDone = Boolean(progress?.tahapSelesai?.includes('diagnosis'));
      const nextStages = diagnosisDone
        ? (Array.from(new Set([...(progress?.tahapSelesai || []), 'flipbook_muslim'])) as LearningStageId[])
        : undefined;
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant.participantId,
          materiSelesai: nextMateri,
          skorKuisMateri: nextScores,
          ...(nextStages ? { tahapSelesai: nextStages } : {}),
          sumarliMoralValue: sumarliMoralNote.trim(),
          sumarliFlipbookLink: trimmedLink,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onProgressUpdated(json.progress);
        setFeedbackMsg(
          diagnosisDone
            ? 'Hebat! Praktik Flipbook & Lencana Pos 02 (Perangkai Hikmah) tersimpan — Pos 03 (Selfie to Superhero) sekarang terbuka!'
            : trimmedLink || sumarliMoralNote.trim()
            ? 'Hebat! Praktik, moral value, dan tautan Flipbook sudah tersimpan ke progres & dikirim ke Google Sheet.'
            : 'Hebat! Praktik Flipbook Gemini /canvas materi Pak Sumarli sudah tercatat selesai & dikirim ke Google Sheet.'
        );
      } else {
        setFeedbackMsg(json.error || 'Gagal menyimpan progres.');
      }
    } catch {
      setFeedbackMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  };

  const selectedDoa = RAMADHAN_DOA_PRESETS.find((d) => d.id === selectedDoaId) || null;
  const selectedHero = ISLAMIC_HERO_PRESETS.find((h) => h.id === selectedHeroId) || null;

  const sumarliPageImagePrompts =
    selectedId === 'sumarli'
      ? buildSumarliPageImagePrompts({
          tokoh: varValues['Nama & Julukan Tokoh'] || (selectedHero ? `${selectedHero.nama} — ${selectedHero.julukan}` : 'Tokoh Teladan Islam'),
          eraSejarah: varValues['Era & Latar Sejarah'] || selectedHero?.eraSejarah || 'Sejarah Peradaban Islam',
          styleId: mangaStyleId,
          heroId: selectedHero?.id,
          isSahabatTakzim: selectedHero?.isSahabatTakzim,
          doaInfo: selectedDoa
            ? { judul: selectedDoa.judul, arab: selectedDoa.arab, latin: selectedDoa.latin, arti: selectedDoa.arti }
            : null,
        })
      : [];

  const handleCopyImagePrompt = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedImagePromptId(id);
      setTimeout(() => setCopiedImagePromptId(''), 1800);
    } catch {
      setCopiedImagePromptId('');
    }
  };

  const buildSumarliPromptFromVars = (
    vars: Record<string, string>,
    styleId: MangaStyleId,
    hero: IslamicHeroPreset | null,
    doa: RamadhanDoaPreset | null,
    nextAgeLevel: AgeLevelId = ageLevelId,
    nextIncludeMiniQuiz: boolean = includeMiniQuiz
  ) =>
    buildSumarliFlipbookPrompt({
      tokoh: vars['Nama & Julukan Tokoh'] || (hero ? `${hero.nama} — ${hero.julukan}` : 'Tokoh Teladan Islam'),
      eraSejarah: vars['Era & Latar Sejarah'] || hero?.eraSejarah || 'Sejarah Peradaban Islam',
      kisahTeladan: vars['Kisah Teladan & Ujian Nyata'] || hero?.kisahTeladan || '',
      moralValue: vars['Moral Value Utama'] || hero?.pesanMoral || '',
      styleId,
      ageLevel: nextAgeLevel,
      includeMiniQuiz: nextIncludeMiniQuiz,
      heroId: hero?.id,
      siapaMereka: hero?.siapaMereka,
      pertanyaanRefleksi: hero?.pertanyaanRefleksi,
      isSahabatTakzim: hero?.isSahabatTakzim,
      doaInfo: doa ? { judul: doa.judul, arab: doa.arab, latin: doa.latin, arti: doa.arti } : null,
    });

  const buildAssembledPrompt = (speakerId: SpeakerId, values: Record<string, string>) => {
    const targetLab = SPEAKER_PROMPT_LABS[speakerId];
    let text = targetLab.templateAwal;
    targetLab.variabel.forEach((v) => {
      const val = values[v.label] ?? v.defaultVal;
      text = text.split(`[${v.label}]`).join(val || v.defaultVal);
    });
    return text;
  };

  useEffect(() => {
    const initialVars: Record<string, string> = {};
    lab.variabel.forEach((v) => {
      initialVars[v.label] = v.defaultVal;
    });
    const defaultHero = ISLAMIC_HERO_PRESETS[0];
    setVarValues(initialVars);
    setSelectedDoaId('');
    setSelectedHeroId(defaultHero.id);
    if (selectedId === 'sumarli') {
      setCustomLabPrompt(buildSumarliPromptFromVars(initialVars, mangaStyleId, defaultHero, null, ageLevelId, includeMiniQuiz));
    } else {
      setCustomLabPrompt(buildAssembledPrompt(selectedId, initialVars));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const handleVariableChange = (label: string, value: string) => {
    const nextVars = { ...varValues, [label]: value };
    setVarValues(nextVars);
    if (selectedId === 'sumarli') {
      setCustomLabPrompt(buildSumarliPromptFromVars(nextVars, mangaStyleId, selectedHero, selectedDoa));
    } else {
      setCustomLabPrompt(buildAssembledPrompt(selectedId, nextVars));
    }
  };

  const handleMangaStyleChange = (nextStyle: MangaStyleId) => {
    setMangaStyleId(nextStyle);
    if (selectedId === 'sumarli') {
      setCustomLabPrompt(buildSumarliPromptFromVars(varValues, nextStyle, selectedHero, selectedDoa));
    }
  };

  const handleAgeLevelChange = (nextAge: AgeLevelId) => {
    setAgeLevelId(nextAge);
    if (selectedId === 'sumarli') {
      setCustomLabPrompt(buildSumarliPromptFromVars(varValues, mangaStyleId, selectedHero, selectedDoa, nextAge, includeMiniQuiz));
    }
  };

  const handleToggleMiniQuiz = (checked: boolean) => {
    setIncludeMiniQuiz(checked);
    if (selectedId === 'sumarli') {
      setCustomLabPrompt(buildSumarliPromptFromVars(varValues, mangaStyleId, selectedHero, selectedDoa, ageLevelId, checked));
    }
  };

  const handleResetLabPrompt = () => {
    const initialVars: Record<string, string> = {};
    lab.variabel.forEach((v) => {
      initialVars[v.label] = v.defaultVal;
    });
    const defaultHero = ISLAMIC_HERO_PRESETS[0];
    setVarValues(initialVars);
    setSelectedDoaId('');
    setSelectedHeroId(defaultHero.id);
    setMangaStyleId('anime_sinematik');
    setAgeLevelId('sd');
    setIncludeMiniQuiz(true);
    if (selectedId === 'sumarli') {
      setCustomLabPrompt(buildSumarliPromptFromVars(initialVars, 'anime_sinematik', defaultHero, null, 'sd', true));
    } else {
      setCustomLabPrompt(buildAssembledPrompt(selectedId, initialVars));
    }
  };

  const handleApplyDoaPreset = (doa: RamadhanDoaPreset) => {
    setSelectedDoaId(doa.id);
    setSelectedHeroId('');
    const nextVars = { ...varValues };
    if (selectedId === 'sumarli') {
      nextVars['Nama & Julukan Tokoh'] = `Kisah Ramadhan: ${doa.judul}`;
      nextVars['Era & Latar Sejarah'] = doa.latarCerita;
      nextVars['Kisah Teladan & Ujian Nyata'] = doa.konflikCerita;
      nextVars['Moral Value Utama'] = `${doa.pesanMoral} serta membiasakan ${doa.judul}`;
      setVarValues(nextVars);
      setCustomLabPrompt(buildSumarliPromptFromVars(nextVars, mangaStyleId, null, doa));
    } else if (selectedId === 'ahmad_andy') {
      nextVars['Properti Andalan'] = 'buku saku doa Ramadhan bercahaya & lentera kecil';
      setVarValues(nextVars);
      const base = buildAssembledPrompt('ahmad_andy', nextVars);
      setCustomLabPrompt(
        `${base} Buat tokoh dalam pose ${doa.poseKarakterPrompt}, cocok dijadikan kartu animasi edukasi ${doa.judul}.`
      );
    } else if (selectedId === 'eko_widodo') {
      nextVars['Aksi Tunggal'] = `membaca ${doa.judul} dengan khusyuk dan tersenyum ramah`;
      nextVars['Latar & Cahaya'] = doa.latarCerita;
      setVarValues(nextVars);
      setCustomLabPrompt(
        `${buildAssembledPrompt('eko_widodo', nextVars)} Arti doa (Bahasa Indonesia): "${doa.arti}"`
      );
    } else {
      nextVars['Judul Film'] = `Misi ${doa.judul}`;
      nextVars['Gaya Musik & Suara'] = 'nasyid akustik lembut volume 20% di bawah suara narator';
      nextVars['Pesan Penutup'] = doa.pesanMoral;
      setVarValues(nextVars);
      const base = buildAssembledPrompt('charisma_w', nextVars);
      setCustomLabPrompt(
        `${base} Sertakan teks subtitel Arab, bacaan Latin, dan artinya untuk ${doa.judul}: Arab "${doa.arab}" | Latin "${doa.latin}" | Arti "${doa.arti}".`
      );
    }
  };

  const handleApplyHeroPreset = (hero: IslamicHeroPreset) => {
    setSelectedHeroId(hero.id);
    setSelectedDoaId('');
    const nextVars = { ...varValues };
    if (selectedId === 'sumarli') {
      nextVars['Nama & Julukan Tokoh'] = `${hero.nama} — ${hero.julukan}`;
      nextVars['Era & Latar Sejarah'] = hero.eraSejarah;
      nextVars['Kisah Teladan & Ujian Nyata'] = hero.kisahTeladan;
      nextVars['Moral Value Utama'] = hero.pesanMoral;
      setVarValues(nextVars);
      setCustomLabPrompt(buildSumarliPromptFromVars(nextVars, mangaStyleId, hero, null));
    } else if (selectedId === 'ahmad_andy') {
      nextVars['Imajinasi Karakter'] = `${hero.imajinasi} terinspirasi ${hero.nama}`;
      nextVars['Kostum & 3 Warna'] = `busana santun bernuansa ${hero.warna}`;
      nextVars['Properti Andalan'] = hero.properti;
      setVarValues(nextVars);
      const base = buildAssembledPrompt('ahmad_andy', nextVars);
      setCustomLabPrompt(`${base} Tokoh ${hero.posePromptId}, membawa pesan moral: ${hero.pesanMoral}`);
    } else if (selectedId === 'eko_widodo') {
      nextVars['Character Anchor'] = `Anak Indonesia bergaya animasi 3D ramah anak yang terinspirasi ${hero.nama}, memakai busana sopan berwarna ${hero.warna} dengan ${hero.properti}`;
      nextVars['Aksi Tunggal'] = `meneladani sifat ${hero.julukan.toLowerCase()} sambil tersenyum mantap`;
      nextVars['Latar & Cahaya'] = hero.latarCerita;
      setVarValues(nextVars);
      setCustomLabPrompt(buildAssembledPrompt('eko_widodo', nextVars));
    } else {
      nextVars['Judul Film'] = `Teladan ${hero.nama}: ${hero.julukan}`;
      nextVars['Gaya Musik & Suara'] = 'nasyid akustik penuh semangat volume 20% di bawah suara narator';
      nextVars['Pesan Penutup'] = hero.pesanMoral;
      setVarValues(nextVars);
      setCustomLabPrompt(buildAssembledPrompt('charisma_w', nextVars));
    }
  };

  const handleCopyPrompt = async () => {
    if (!mod.contohPrompt) return;
    try {
      await navigator.clipboard.writeText(mod.contohPrompt.prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const handleCopyLabPrompt = async () => {
    try {
      await navigator.clipboard.writeText(customLabPrompt);
      setCopiedLabPrompt(true);
      setTimeout(() => setCopiedLabPrompt(false), 1800);
    } catch {
      setCopiedLabPrompt(false);
    }
  };

  const handleCompleteQuiz = async () => {
    if (!participant) {
      setFeedbackMsg('Sesi peserta belum siap.');
      return;
    }
    const unanswered = mod.kuis.some((q) => quizAnswers[q.id] === undefined);
    if (unanswered) {
      setFeedbackMsg('Jawab seluruh 3 pertanyaan kuis singkat terlebih dahulu.');
      return;
    }

    let right = 0;
    mod.kuis.forEach((q) => {
      if (quizAnswers[q.id] === q.jawabanBenar) right += 1;
    });
    const score = Math.round((right / mod.kuis.length) * 100);

    setSaving(true);
    setFeedbackMsg('');
    try {
      const nextMateri = Array.from(new Set([...(progress?.materiSelesai || []), mod.id]));
      const nextScores = { ...(progress?.skorKuisMateri || {}), [mod.id]: score };
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant.participantId,
          materiSelesai: nextMateri,
          skorKuisMateri: nextScores,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onProgressUpdated(json.progress);
        setFeedbackMsg(`Kuis materi ${mod.pemateri} tersimpan! Skor kamu: ${score}/100.`);
      } else {
        setFeedbackMsg(json.error || 'Gagal menyimpan progres.');
      }
    } catch {
      setFeedbackMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8">
        <div className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
          {stageMode
            ? 'Pos 02 · Taman Hikmah · Materi Pak Sumarli (90 Menit)'
            : 'Kurikulum Fase B & C · 4 Kakak Pemateri (Masing-masing 90 Menit)'}
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
          {stageMode
            ? 'Flipbook Tokoh Muslim & Doa Ramadhan'
            : 'Materi Belajar & Latihan Mengubah Prompt Sendiri'}
        </h2>
        <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-3xl leading-relaxed">
          {stageMode
            ? 'Rakit prompt Flipbook kisah teladan tokoh Muslim, praktikkan di Gemini Canvas, lalu tandai selesai di bagian bawah untuk meraih lencana Perangkai Hikmah dan membuka Pos 03: Selfie to Superhero.'
            : 'Pilih kakak pemateri di bawah ini. Di tiap materi, kamu bisa berlatih mengubah kata di template perintah AI (Flipbook Tokoh Muslim, Selfie to Superhero, Character Design, Storyboard, Google Flow, dan Video Editing) lalu mencobanya langsung di perangkatmu!'}
        </p>

        {/* Segmented Tab Controls for 4 Speakers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
          {SPEAKER_MODULES.map((item) => {
            const active = item.id === selectedId;
            const done = progress?.materiSelesai.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setFeedbackMsg('');
                }}
                className={`min-h-[96px] p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 border-amber-400 text-slate-950'
                    : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-mono font-semibold ${active ? 'text-slate-900' : 'text-sky-300'}`}>
                    {item.durasiMenit} Menit
                  </span>
                  {done && (
                    <CheckCircle2 className={`w-4 h-4 ${active ? 'text-slate-950' : 'text-emerald-400'}`} />
                  )}
                </div>
                <div className="text-base font-bold mt-1">{item.pemateri}</div>
                <div className={`text-xs sm:text-sm mt-0.5 line-clamp-2 ${active ? 'text-slate-900/90' : 'text-slate-300'}`}>
                  {item.judul}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Speaker Content + Modifiable Prompt Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div>
                <div className="text-xs font-medium text-slate-400">{mod.hariSesi}</div>
                <h3 className="text-xl font-bold text-white mt-0.5">
                  {mod.pemateri} — {mod.judul}
                </h3>
                <p className="text-sm text-slate-300 mt-1">{mod.subjudul}</p>
              </div>
              {isCompleted && (
                <div className="text-xs font-semibold text-emerald-300 tabular-nums">
                  {mod.id === 'sumarli' ? 'Selesai · Praktik Tuntas' : `Selesai · Skor ${savedScore ?? 100}/100`}
                </div>
              )}
            </div>

            {selectedId === 'sumarli' && (
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-xs sm:text-sm text-sky-100 leading-relaxed">
                <strong className="text-emerald-300">Alur 2 Karya:</strong>{' '}
                <strong>Karya 1 (Sesi Pagi Pak Sumarli)</strong> adalah Flipbook Kisah Teladan Islam (Manga/Anime di Gemini <span className="font-mono text-sky-200">/canvas</span>).{' '}
                <strong>Karya 2 (Pos 3–8 Peta Petualangan)</strong> adalah Film Animasi 3D Pixar 5 Adegan bersama Ahmad Andy, Eko Widodo, &amp; Charisma W.
              </div>
            )}

            <div>
              <h4 className="text-sm font-bold text-white mb-2">Tujuan Pembelajaran</h4>
              <ul className="space-y-2">
                {mod.tujuan.map((t, i) => (
                  <li key={i} className="text-sm text-slate-300 flex items-start gap-2.5">
                    <span className="font-mono text-xs text-amber-300 font-semibold mt-0.5">0{i + 1}.</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-4">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-400" />
                <span>Penjelasan Inti</span>
              </h4>
              {mod.penjelasan.map((p, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#070B14]/70 border border-white/10">
                  <div className="text-sm font-bold text-white">{p.judul}</div>
                  <p className="text-sm text-slate-300 mt-1 leading-relaxed">{p.isi}</p>
                </div>
              ))}
            </div>

            {mod.contohPrompt && (
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h4 className="text-sm font-bold text-white">{mod.contohPrompt.judul}</h4>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPrompt ? 'Tersalin' : 'Salin Contoh'}</span>
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-[#070B14] border border-white/10 text-sky-200 text-xs sm:text-sm font-mono leading-relaxed whitespace-pre-line max-h-96 overflow-y-auto">
                  {mod.contohPrompt.prompt}
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">{mod.contohPrompt.catatan}</p>
              </div>
            )}
          </div>

          <div className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-4">
            <h4 className="text-base font-bold text-white">{mod.aktivitas.judul}</h4>
            <div className="space-y-2.5">
              {mod.aktivitas.langkah.map((step, i) => {
                const key = `${mod.id}_${i}`;
                return (
                  <label
                    key={key}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-[#070B14]/70 border border-white/10 text-sm text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checkedActivities[key])}
                      onChange={(e) =>
                        setCheckedActivities({ ...checkedActivities, [key]: e.target.checked })
                      }
                      className="mt-1 w-4 h-4 rounded border-white/25 accent-amber-400"
                    />
                    <span>{step}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Modifiable Prompt Template Lab + Quiz */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Latihan Mengubah Perintah AI (Prompt)</span>
                </div>
                <h4 className="text-lg font-bold text-white mt-0.5">{lab.judulLab}</h4>
                <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-relaxed">{lab.tujuanLiterasi}</p>
              </div>
              <button
                type="button"
                onClick={handleResetLabPrompt}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs sm:text-sm text-amber-100 leading-relaxed">
              {selectedId === 'sumarli' ? (
                <>
                  <strong>Cara mudah:</strong> 1) Ganti isi kotak di bawah sesuai idemu (atau pilih 1 dari 14 Tokoh Pahlawan Islam / Doa Ramadhan), 2) Lihat kalimat perintah AI berubah otomatis, 3) Salin &amp; jalankan di Gemini <span className="font-mono">/canvas</span>!
                </>
              ) : (
                <>
                  <strong>Cara mudah:</strong> 1) Ganti isi kotak di bawah sesuai idemu (atau klik
                  contoh doa Ramadhan), 2) Lihat kalimat perintah AI berubah otomatis, 3) Salin atau
                  langsung coba di Studio!
                </>
              )}
            </div>

            {/* 1-Click Ramadhan Prayer & Islamic Hero Prompt Presets */}
            <div className="p-3.5 rounded-xl bg-[#070B14]/85 border border-emerald-400/25 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-emerald-300">
                  Inspirasi Prompt (Klik 1x untuk Mengisi):
                </div>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0F172A] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setLabPresetTab('doa')}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                      labPresetTab === 'doa' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Doa Ramadhan
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabPresetTab('tokoh')}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                      labPresetTab === 'tokoh' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Pahlawan Islam (14)
                  </button>
                </div>
              </div>

              {labPresetTab === 'doa' ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {RAMADHAN_DOA_PRESETS.map((doa) => {
                      const active = selectedDoaId === doa.id;
                      return (
                        <button
                          key={doa.id}
                          type="button"
                          onClick={() => handleApplyDoaPreset(doa)}
                          className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-400 border-emerald-400 text-slate-950 font-bold'
                              : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <div className="text-xs font-semibold truncate">{doa.judul}</div>
                          <div className={`text-xs truncate ${active ? 'text-slate-900/80' : 'text-slate-300'}`}>
                            {doa.waktuSingkat}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedDoa && (
                    <div className="p-3 rounded-xl bg-[#0F172A] border border-white/10 space-y-1">
                      <div className="text-right font-semibold text-base text-amber-200 leading-loose" dir="rtl">
                        {selectedDoa.arab}
                      </div>
                      <div className="text-xs font-semibold text-emerald-300">{selectedDoa.latin}</div>
                      <div className="text-xs text-slate-300">{selectedDoa.arti}</div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                    {ISLAMIC_HERO_PRESETS.map((hero) => {
                      const active = selectedHeroId === hero.id;
                      return (
                        <button
                          key={hero.id}
                          type="button"
                          onClick={() => handleApplyHeroPreset(hero)}
                          className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-400 border-amber-400 text-slate-950 font-bold'
                              : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <div className="text-xs font-semibold truncate">{hero.nama}</div>
                          <div className={`text-xs truncate ${active ? 'text-slate-900/80' : 'text-slate-300'}`}>
                            {hero.gender === 'putra' ? 'Putra' : 'Putri'} · {hero.julukan}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedHero && (
                    <div className="p-3 rounded-xl bg-[#0F172A] border border-amber-400/25 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-amber-300">
                          {selectedId === 'sumarli' ? `Siapa Mereka? · ${selectedHero.nama}` : `Pesan Moral · ${selectedHero.nama}`}
                        </div>
                        {selectedId === 'sumarli' && (
                          <span className="text-xs font-mono text-sky-300">
                            {selectedHero.eraSejarah}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-200 leading-relaxed">
                        {selectedId === 'sumarli' ? selectedHero.siapaMereka : selectedHero.pesanMoral}
                      </div>
                      {selectedId === 'sumarli' && (
                        <div className="text-xs text-emerald-300 leading-relaxed pt-1 border-t border-white/10">
                          <strong className="text-emerald-200">Moral Value:</strong> {selectedHero.pesanMoral}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {selectedId === 'sumarli' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-[#070B14]/85 border border-sky-400/25 space-y-2.5">
                  <div className="text-xs font-bold text-sky-300">
                    Pilih Gaya Visual Flipbook (Manga / Anime Adaptif):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MANGA_STYLE_PRESETS.map((style) => {
                      const active = mangaStyleId === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => handleMangaStyleChange(style.id)}
                          className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-400 border-sky-400 text-slate-950 font-bold'
                              : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <div className="text-xs font-semibold truncate">{style.label}</div>
                          <div className={`text-xs truncate ${active ? 'text-slate-900/80' : 'text-slate-300'}`}>
                            {style.singkat}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#070B14]/85 border border-indigo-400/25 space-y-2">
                    <div className="text-xs font-bold text-indigo-300">
                      Level Pembaca &amp; Bahasa:
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {AGE_LEVEL_PRESETS.map((lvl) => {
                        const active = ageLevelId === lvl.id;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() => handleAgeLevelChange(lvl.id)}
                            className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-indigo-400 border-indigo-400 text-slate-950 font-bold'
                                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                            }`}
                          >
                            <div className="text-xs font-semibold truncate">{lvl.label}</div>
                            <div className={`text-xs truncate ${active ? 'text-slate-900/80' : 'text-slate-300'}`}>
                              {lvl.rentang}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="p-3.5 rounded-xl bg-[#070B14]/85 border border-emerald-400/25 flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeMiniQuiz}
                      onChange={(e) => handleToggleMiniQuiz(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-white/25 accent-emerald-400 shrink-0"
                    />
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-emerald-300">
                        Sertakan Kuis Mini (3 Soal)
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Tambahkan 3 soal tebak fakta &amp; moral value di halaman penutup Flipbook.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {lab.variabel.map((v) => {
                const isHeroField =
                  v.label === 'Nama & Peran Tokoh' ||
                  v.label === 'Nama & Julukan Tokoh' ||
                  v.label === 'Imajinasi Karakter';
                return (
                  <div key={v.label}>
                    <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                      {v.label}
                    </label>
                    {isHeroField && (
                      <select
                        aria-label={`Pilih cepat Tokoh Islam untuk ${v.label}`}
                        value={selectedHeroId}
                        onChange={(e) => {
                          const found = ISLAMIC_HERO_PRESETS.find((h) => h.id === e.target.value);
                          if (found) handleApplyHeroPreset(found);
                        }}
                        className="min-h-[40px] w-full mb-2 px-3 py-1.5 rounded-xl border border-amber-400/35 bg-[#0F172A] text-amber-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                      >
                        <option value="" disabled>
                          -- Pilih cepat Tokoh Pahlawan Islam --
                        </option>
                        {ISLAMIC_HERO_PRESETS.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.nama} ({h.gender === 'putra' ? 'Putra' : 'Putri'}) — {h.julukan}
                          </option>
                        ))}
                      </select>
                    )}
                    <input
                      type="text"
                      value={varValues[v.label] ?? ''}
                      onChange={(e) => handleVariableChange(v.label, e.target.value)}
                      placeholder={v.placeholder}
                      className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/50"
                    />
                  </div>
                );
              })}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between mb-1.5 gap-2">
                <label className="text-xs sm:text-sm font-semibold text-slate-200">
                  {selectedId === 'sumarli'
                    ? 'Hasil Kalimat Prompt Flipbook Gemini /canvas (Bisa Diedit Sendiri)'
                    : 'Hasil Kalimat Prompt (Bisa Diedit Sendiri)'}
                </label>
                <button
                  type="button"
                  onClick={handleCopyLabPrompt}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs font-bold hover:bg-amber-400/25 cursor-pointer shrink-0"
                >
                  {copiedLabPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLabPrompt ? 'Prompt Tersalin!' : selectedId === 'sumarli' ? 'Salin Prompt /canvas' : 'Salin Prompt'}</span>
                </button>
              </div>
              <textarea
                rows={selectedId === 'sumarli' ? 12 : 4}
                value={customLabPrompt}
                onChange={(e) => setCustomLabPrompt(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-white/15 bg-[#070B14] font-mono text-xs sm:text-sm text-sky-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400/50"
              />
            </div>

            {selectedId === 'sumarli' && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-2">
                <div className="text-xs sm:text-sm font-bold text-emerald-200">
                  Cara Cepat Membuka Gemini /canvas:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-200">
                  <div className="p-2.5 rounded-lg bg-[#070B14]/70 border border-white/10">
                    <span className="font-mono font-bold text-emerald-300">1.</span> Buka <span className="font-semibold text-white">Gemini AI</span>, klik ikon alat / <span className="font-mono text-sky-300">+</span> lalu pilih <span className="font-mono text-sky-300">Canvas</span>.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#070B14]/70 border border-white/10">
                    <span className="font-mono font-bold text-emerald-300">2.</span> Tempel prompt di atas &amp; kirim. Jika muncul opsi <span className="font-semibold text-white">Tambahkan fitur Gemini</span>, klik agar ilustrasi &amp; audio aktif.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#070B14]/70 border border-white/10">
                    <span className="font-mono font-bold text-emerald-300">3.</span> Tunggu ilustrasi ter-generate otomatis, dengarkan narasi, lalu <span className="font-semibold text-white">cek fakta sejarahnya</span>!
                  </div>
                </div>
              </div>
            )}

            {selectedId === 'sumarli' && sumarliPageImagePrompts.length > 0 && (
              <div className="rounded-xl bg-[#070B14]/85 border border-amber-400/25 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowFallbackPrompts((prev) => !prev)}
                  aria-expanded={showFallbackPrompts}
                  className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs sm:text-sm font-bold text-amber-300">
                      Cadangan Prompt Ilustrasi Manga/Anime (Per Halaman)
                    </div>
                    <div className="text-xs text-slate-300">
                      {showFallbackPrompts
                        ? 'Klik untuk menyembunyikan — gunakan hanya jika generate otomatis di Canvas dibatasi.'
                        : 'Buka bagian ini hanya jika akun membatasi generate gambar otomatis di Canvas.'}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-amber-300 shrink-0 transition-transform ${showFallbackPrompts ? 'rotate-180' : ''}`}
                  />
                </button>
                {showFallbackPrompts && (
                  <div className="px-3.5 pb-3.5 pt-1 border-t border-white/10 space-y-2.5">
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Buat 4 gambar di chat Gemini memakai prompt di bawah, lalu tempel (<span className="font-mono text-amber-200">Ctrl+V</span>) atau unggah ke halaman Flipbookmu.
                    </p>
                    <div className="grid grid-cols-1 gap-2.5">
                      {sumarliPageImagePrompts.map((item) => {
                        const isCopied = copiedImagePromptId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl bg-[#0F172A] border border-white/10 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-white">
                                  {item.label}{' '}
                                  <span className="font-mono text-sky-300 font-normal">({item.aspectRatio})</span>
                                </div>
                                <div className="text-xs text-slate-400">{item.ringkas}</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyImagePrompt(item.id, item.prompt)}
                                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-400/15 border border-sky-400/35 text-sky-200 text-xs font-bold hover:bg-sky-400/25 cursor-pointer shrink-0"
                              >
                                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{isCopied ? 'Tersalin!' : 'Salin Gambar'}</span>
                              </button>
                            </div>
                            <div className="text-xs font-mono text-slate-300 leading-relaxed line-clamp-2">
                              {item.prompt}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/25 space-y-1.5">
              <div className="text-xs sm:text-sm font-bold text-sky-200">Tips Pintar Menulis Prompt:</div>
              <ul className="space-y-1 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {lab.panduanModifikasi.map((tip, idx) => (
                  <li key={idx}>• {tip}</li>
                ))}
              </ul>
            </div>

            {selectedId !== 'sumarli' && (
              <button
                type="button"
                onClick={() => onNavigateStageWithPrompt(lab.targetStage, customLabPrompt)}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <span>{lab.tombolStudioLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {selectedId === 'sumarli' ? (
            <div className="bg-[#0F172A]/90 border border-emerald-400/30 rounded-2xl p-6 space-y-5">
              <div>
                <div className="text-xs font-bold text-emerald-300 tracking-wide">
                  Praktik Langsung · Gemini AI /canvas
                </div>
                <h4 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  Ayo Kita Praktik di Gemini AI!
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                  Salin prompt Flipbook dari kotak di atas, buka Gemini AI mode <span className="font-mono text-sky-300">Canvas</span>, lalu tempel (<span className="font-mono text-amber-200">Ctrl+V</span>) untuk melihat buku kisah teladanmu hidup!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleCopyPromptForGemini}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  {copiedForGemini ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedForGemini ? 'Prompt Tersalin!' : '1. Salin Prompt'}</span>
                </button>
                <a
                  href="https://gemini.google.com/app"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    void handleCopyPromptForGemini();
                  }}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-400 text-slate-950 text-sm font-bold hover:bg-emerald-300 transition-colors"
                >
                  <span>2. Buka Gemini AI</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              {copiedForGemini && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-100 leading-relaxed">
                  Prompt sudah tersalin ke clipboard. Di tab Gemini AI, aktifkan <strong>Canvas</strong> lalu tekan <strong>Ctrl+V</strong> (tempel) dan kirim!
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="text-xs sm:text-sm font-bold text-white">
                  Checklist Praktik (Pengganti Kuis):
                </div>
                {[
                  'Sudah mengaktifkan mode Canvas di Gemini AI & menempel prompt',
                  'Flipbook 3D, ilustrasi otomatis, & audio narasi sudah berjalan',
                  'Sudah mengecek fakta sejarah & moral value bersama guru',
                ].map((label, idx) => {
                  const i = idx as 0 | 1 | 2;
                  return (
                    <label
                      key={i}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-[#070B14]/75 border border-white/15 text-xs sm:text-sm text-slate-200 cursor-pointer hover:bg-white/5 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={sumarliPracticeChecks[i]}
                        onChange={(e) => handleTogglePracticeCheck(i, e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded border-white/25 accent-emerald-400 shrink-0"
                      />
                      <span>{label}</span>
                    </label>
                  );
                })}
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    Moral Value Pilihan Saya (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={sumarliMoralNote}
                    onChange={(e) => handleMoralNoteChange(e.target.value)}
                    placeholder="Contoh: Dari Muhammad Al-Fatih, aku belajar disiplin belajar dan tidak mudah menyerah..."
                    className="w-full p-3 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    Tautan Hasil Flipbook Gemini (Opsional)
                  </label>
                  <input
                    type="url"
                    value={sumarliShareLink}
                    onChange={(e) => handleShareLinkChange(e.target.value)}
                    placeholder="https://gemini.google.com/share/..."
                    className="min-h-[42px] w-full px-3.5 py-2 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
                  />
                  <p className="text-xs text-slate-400 mt-1.5">
                    Otomatis ikut tersimpan ke Google Sheet (<span className="font-mono text-sky-300">PROGRES_BELAJAR</span>) &amp; dashboard guru saat kamu menekan tombol simpan di bawah.
                  </p>
                </div>
              </div>

              {feedbackMsg && (
                <div className="p-3.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-xs sm:text-sm font-medium text-sky-200">
                  {feedbackMsg}
                </div>
              )}

              <button
                type="button"
                disabled={saving || !allPracticeChecked}
                onClick={handleCompleteSumarliPractice}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/10 border border-white/15 text-white text-sm sm:text-base font-semibold hover:bg-white/15 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  {saving
                    ? 'Menyimpan...'
                    : isCompleted
                    ? 'Praktik Tersimpan (Perbarui Status Selesai)'
                    : 'Tandai Materi Pak Sumarli Selesai'}
                </span>
              </button>
              <p className="text-xs text-slate-400 leading-relaxed text-center">
                Tombol ini mencatat pengumpulan Flipbook dan otomatis menuntaskan <strong className="text-slate-200">Pos 02 (Taman Hikmah)</strong> agar <strong className="text-amber-300">Pos 03 (Selfie to Superhero)</strong> terbuka setelah Pos 01 selesai.
              </p>
            </div>
          ) : (
            <div className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-5">
              <div>
                <h4 className="text-base sm:text-lg font-bold text-white">Kuis Seru Materi {mod.pemateri}</h4>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  Jawab 3 pertanyaan singkat ini untuk mencatat materi sudah selesai dipelajari.
                </p>
              </div>

              <div className="space-y-5">
                {mod.kuis.map((q, idx) => (
                  <div key={q.id} className="space-y-2.5">
                    <div className="text-sm sm:text-base font-semibold text-white">
                      {idx + 1}. {q.pertanyaan}
                    </div>
                    <div className="space-y-2">
                      {q.pilihan.map((opt, optIdx) => {
                        const picked = quizAnswers[q.id] === optIdx;
                        const showResult = savedScore !== undefined || feedbackMsg !== '';
                        const isRight = optIdx === q.jawabanBenar;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => setQuizAnswers({ ...quizAnswers, [q.id]: optIdx })}
                            className={`min-h-[48px] w-full px-4 py-3 rounded-xl border text-left text-sm transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              picked
                                ? 'bg-amber-400/20 border-amber-400 text-white font-semibold'
                                : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className={`w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                                  picked ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                                }`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span>{opt}</span>
                            </span>
                            {showResult && picked && (
                              <span className={`text-xs font-semibold shrink-0 ${isRight ? 'text-emerald-300' : 'text-rose-300'}`}>
                                {isRight ? '✓ Benar! Hebat!' : 'Cek lagi ya'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {feedbackMsg && (
                <div className="p-3.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-xs sm:text-sm font-medium text-sky-200">
                  {feedbackMsg}
                </div>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleCompleteQuiz}
                className="min-h-[48px] w-full py-3 px-4 rounded-xl bg-white/10 border border-white/15 text-white text-sm sm:text-base font-semibold hover:bg-white/15 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Kirim Kuis & Tandai Materi Selesai'}
              </button>
            </div>
          )}

          {selectedId === 'sumarli' && (
            <button
              type="button"
              onClick={() => {
                if (!isStoryboardUnlocked) {
                  onNavigateStageWithPrompt(nextMapStage.id, '');
                  return;
                }
                const concisePrompt = selectedHero
                  ? `Teladan ${selectedHero.nama}: ${selectedHero.konflikCerita}`
                  : selectedDoa
                  ? `Kisah ${selectedDoa.judul}: ${selectedDoa.konflikCerita}`
                  : varValues['Kisah Teladan & Ujian Nyata'] || '';
                onNavigateStageWithPrompt('storyboard', concisePrompt);
              }}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <span>
                {isStoryboardUnlocked
                  ? 'Buka Pos 05 · Storyboard 5 Adegan'
                  : `Lanjut ke Pos ${nextMapStage.nomor} (${nextMapStage.judul})`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
