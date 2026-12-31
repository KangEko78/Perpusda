import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Clapperboard, Copy, Dices, FileDown, Flame, RefreshCw, RotateCcw, Save, Sparkles, Zap } from 'lucide-react';
import { jsPDF } from 'jspdf';
import type { CharacterRecord, ParticipantRecord, StoryboardRecord, StoryboardScene } from '../types/studio.ts';
import { ISLAMIC_HERO_PRESETS, PLOT_TWIST_CHALLENGES, RAMADHAN_DOA_PRESETS, type IslamicHeroPreset, type RamadhanDoaPreset } from '../data/curriculum.ts';

const STORY_QUEST_DECK = {
  latar: [
    { label: 'Pantai Boom Senja', text: 'Pantai Boom Banyuwangi dengan cahaya lentera senja Ramadhan' },
    { label: 'Masjid Agung Blambangan', text: 'Pelataran Masjid Agung Banyuwangi menjelang waktu berbuka' },
    { label: 'Desa Wisata Osing', text: 'Kampung Adat Osing Kemiren yang asri dan penuh lentera hangat' },
  ],
  konflik: [
    { label: 'Lomba Terhambat', text: 'lampu lentera jalanan padam mendadak menjelang acara berbagi takjil' },
    { label: 'Pantai Penuh Plastik', text: 'ombak membawa tumpukan sampah plastik ke area penyu bertelur' },
    { label: 'Kabar Keliru', text: 'teman-teman salah paham karena pesan singkat yang belum dicek kebenarannya' },
  ],
  pesan: [
    { label: 'Berani & Amanah', text: 'berani bertanggung jawab, jujur, dan menjaga amanah bersama teman' },
    { label: 'Gotong Royong', text: 'saling menolong dan berbagi kebaikan di bulan Ramadhan tanpa membeda-bedakan' },
    { label: 'Cinta Alam & Ilmu', text: 'merawat ciptaan Allah dengan ilmu pengetahuan dan kreativitas' },
  ],
};

interface StoryboardSectionProps {
  participant: ParticipantRecord | null;
  character: CharacterRecord | null;
  existingStoryboard: StoryboardRecord | null;
  prefilledPrompt?: string;
  onSaved: (storyboard: StoryboardRecord) => void;
  onGoFlow: () => void;
}

export const StoryboardSection: React.FC<StoryboardSectionProps> = ({
  participant,
  character,
  existingStoryboard,
  prefilledPrompt,
  onSaved,
  onGoFlow,
}) => {
  const [latarCerita, setLatarCerita] = useState(
    existingStoryboard?.latarCerita || ISLAMIC_HERO_PRESETS[0].latarCerita
  );
  const [konflikCerita, setKonflikCerita] = useState(
    ISLAMIC_HERO_PRESETS[0].konflikCerita
  );
  const [pesanMoral, setPesanMoral] = useState(
    ISLAMIC_HERO_PRESETS[0].pesanMoral
  );

  const [sceneCount, setSceneCount] = useState<3 | 4 | 5>(() => {
    const saved = existingStoryboard?.scenes?.length;
    if (saved === 3 || saved === 4 || saved === 5) return saved;
    return 4;
  });

  const STAGE_STRUCTURES: Record<3 | 4 | 5, string> = {
    3: '1. Introduction, 2. The Problem & Action, 3. The Resolution',
    4: '1. Introduction, 2. The Problem, 3. The Action, 4. The Resolution',
    5: '1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution',
  };

  const ESTIMATED_CREDITS_PER_SCENE = 10; // Estimasi mode hemat Veo Fast (±5 detik/klip)
  const estimatedTotalCredits = sceneCount * ESTIMATED_CREDITS_PER_SCENE;
  const remainingCredits = Math.max(0, 50 - estimatedTotalCredits);

  const buildStoryboardPromptTemplate = (
    nextLatar = latarCerita,
    nextKonflik = konflikCerita,
    nextPesan = pesanMoral,
    nextCount: 3 | 4 | 5 = sceneCount,
    extraNote = ''
  ) => {
    const nama = character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`;
    const anchor = character?.promptKonsistensi || `Anak Indonesia ramah memakai busana sopan dengan properti ${character?.propertiAndalan || 'lentera Ramadhan bercahaya'}`;
    const perClip = Math.floor(50 / nextCount);
    return `Buatkan storyboard animasi ${nextCount} adegan berurutan (${STAGE_STRUCTURES[nextCount]}) dalam bentuk rancangan panel gambar & prompt video untuk tokoh "${nama}" (referensi karakter: ${anchor}). Latar cerita: ${nextLatar}. Konflik utama: ${nextKonflik}. Pesan positif: ${nextPesan}.${
      extraNote ? ` ${extraNote}` : ''
    } ATURAN WAJIB: (1) SELURUH isi hasil termasuk promptGambar dan promptVideo WAJIB ditulis 100% dalam Bahasa Indonesia (jangan gunakan kalimat Bahasa Inggris; jika referensi karakter berbahasa Inggris, terjemahkan ke Bahasa Indonesia). (2) Ukuran/rasio gambar dan video WAJIB 9:16 (vertikal / portrait). (3) Semua percakapan/dialog antar tokoh WAJIB dalam Bahasa Indonesia yang santun, singkat (maks 12 kata), dan tertulis langsung di setiap promptVideo dengan perintah suara: Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "...". (4) LARANGAN KERAS: JANGAN generate musik latar (tanpa BG music / no background music) dan JANGAN generate subtitle atau teks apa pun di layar (no subtitles, no captions, no text overlay). (5) Total biaya Google Flow TIDAK BOLEH LEBIH DARI 50 KREDIT (maks ${perClip} kredit/klip, mode hemat Veo Fast ±5 detik, 1 aksi tunggal per adegan). Sertakan nuansa hangat menyambut Ramadhan, deskripsi visual konsisten, gerakan karakter, gerakan kamera, promptGambar (9:16 tanpa teks), dan promptVideo siap tempel.`;
  };

  const [editableStoryboardPrompt, setEditableStoryboardPrompt] = useState<string>(
    prefilledPrompt || buildStoryboardPromptTemplate()
  );
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [copiedSceneIdx, setCopiedSceneIdx] = useState<number | null>(null);
  const [twistIdx, setTwistIdx] = useState(0);
  const [storyPresetTab, setStoryPresetTab] = useState<'doa' | 'tokoh'>('tokoh');
  const [selectedDoaId, setSelectedDoaId] = useState<string>('');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(ISLAMIC_HERO_PRESETS[0].id);
  const [extraStoryNote, setExtraStoryNote] = useState<string>(
    `Tokoh meneladani ${ISLAMIC_HERO_PRESETS[0].nama} (${ISLAMIC_HERO_PRESETS[0].julukan}).`
  );
  const [isPromptManuallyEdited, setIsPromptManuallyEdited] = useState<boolean>(Boolean(prefilledPrompt));

  const selectedDoa = RAMADHAN_DOA_PRESETS.find((d) => d.id === selectedDoaId) || null;
  const selectedHero = ISLAMIC_HERO_PRESETS.find((h) => h.id === selectedHeroId) || null;

  const [draft, setDraft] = useState<StoryboardRecord | null>(existingStoryboard);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const activeTwist = PLOT_TWIST_CHALLENGES[twistIdx % PLOT_TWIST_CHALLENGES.length];

  useEffect(() => {
    if (prefilledPrompt) {
      setEditableStoryboardPrompt(prefilledPrompt);
      setIsPromptManuallyEdited(true);
    }
  }, [prefilledPrompt]);

  useEffect(() => {
    if (existingStoryboard) {
      setDraft(existingStoryboard);
      setLatarCerita(existingStoryboard.latarCerita);
      const savedLen = existingStoryboard.scenes?.length;
      if (savedLen === 3 || savedLen === 4 || savedLen === 5) {
        setSceneCount(savedLen);
      }
    }
  }, [existingStoryboard]);

  useEffect(() => {
    if (isPromptManuallyEdited) return;
    setEditableStoryboardPrompt(
      buildStoryboardPromptTemplate(latarCerita, konflikCerita, pesanMoral, sceneCount, extraStoryNote)
    );
  }, [
    isPromptManuallyEdited,
    latarCerita,
    konflikCerita,
    pesanMoral,
    sceneCount,
    extraStoryNote,
    character?.namaKarakter,
    character?.promptKonsistensi,
    character?.propertiAndalan,
  ]);

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(editableStoryboardPrompt);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 1800);
    } catch {
      setCopiedTemplate(false);
    }
  };

  const handleGenerate = async () => {
    setErrorMsg('');
    setStatusMsg('');

    const fallbackName =
      character?.namaKarakter ||
      (selectedHero ? `Pahlawan Muda ala ${selectedHero.nama}` : 'Pahlawan Muda Ramadhan');
    const fallbackAnchor =
      character?.promptKonsistensi ||
      (selectedHero
        ? `Anak Indonesia bergaya animasi 3D ramah anak yang terinspirasi dari ${selectedHero.nama}, memakai busana sopan berwarna ${selectedHero.warna} dengan ${selectedHero.properti}`
        : 'Anak Indonesia bergaya animasi 3D ramah anak memakai busana sopan warna cerah dengan lentera Ramadhan bercahaya');

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant?.participantId || 'PREVIEW',
          characterId: character?.characterId || 'CHR-PRAKTIK',
          namaKarakter: fallbackName,
          promptKonsistensi: fallbackAnchor,
          propertiAndalan: character?.propertiAndalan || selectedHero?.properti || 'lentera Ramadhan bercahaya',
          latarCerita,
          sceneCount,
          customPrompt: editableStoryboardPrompt.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || `Gagal membuat storyboard ${sceneCount} adegan.`);
      } else {
        setDraft(json.storyboard);
        setStatusMsg(
          `Storyboard ${sceneCount} adegan (9:16 · Bahasa Indonesia · tanpa musik latar & subtitle) siap! Estimasi ±${estimatedTotalCredits} kredit Flow ≤ 50.`
        );
      }
    } catch {
      setErrorMsg('Gagal menghubungi server AI.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyScenePrompt = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSceneIdx(idx);
      setTimeout(() => setCopiedSceneIdx(null), 1800);
    } catch {
      setCopiedSceneIdx(null);
    }
  };

  const updateScene = (index: number, field: keyof StoryboardScene, value: string) => {
    if (!draft) return;
    const nextScenes = draft.scenes.map((s, idx) => {
      if (idx !== index) return s;
      const updated = { ...s, [field]: value };
      if (field === 'dialog') {
        const cleanDialog = value.trim();
        const quotedPattern = /((?:Audio percakapan|Percakapan)[^:]*:\s*)"[^"]*"/i;
        if (quotedPattern.test(updated.promptVideo)) {
          updated.promptVideo = updated.promptVideo.replace(quotedPattern, `$1"${cleanDialog}"`);
        } else if (cleanDialog) {
          updated.promptVideo = `${updated.promptVideo.replace(/\.+$/, '')}. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "${cleanDialog}"`;
        }
      }
      return updated;
    });
    setDraft({ ...draft, scenes: nextScenes });
  };

  const handleSave = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (!participant) {
      setErrorMsg('Sesi peserta belum siap.');
      return;
    }
    if (!draft) {
      setErrorMsg('Buat storyboard terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/storyboards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...draft,
          participantId: participant.participantId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Gagal menyimpan storyboard.');
      } else {
        setDraft(json.storyboard);
        onSaved(json.storyboard);
        setStatusMsg(`Storyboard ${json.storyboard.scenes.length} adegan (≤50 kredit Flow) tersimpan!`);
      }
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportPdf = () => {
    if (!draft) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 40;
    const contentWidth = pageWidth - margin * 2;
    let y = 46;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(draft.judulCerita, margin, y);
    y += 20;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      `Peserta: ${participant?.nama || 'Siswa'} (${participant?.participantId || '-'}) | Karakter: ${
        character?.namaKarakter || '-'
      } | Rasio: 9:16 (Vertikal) | Tanpa BG Musik & Subtitle`,
      margin,
      y
    );
    y += 16;

    const anchorLines = doc.splitTextToSize(`Konsistensi Karakter: ${draft.ringkasanKonsistensi}`, contentWidth);
    doc.text(anchorLines, margin, y);
    y += anchorLines.length * 13 + 12;

    draft.scenes.forEach((scene) => {
      if (y > 680) {
        doc.addPage();
        y = 46;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(`Adegan ${scene.sceneNumber} (${scene.stageLabel}) - ${scene.judulAdegan}`, margin, y);
      y += 16;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const blocks = [
        `Visual: ${scene.deskripsiVisual}`,
        `Dialog: "${scene.dialog}"`,
        `Gerak Karakter: ${scene.gerakanKarakter} | Kamera: ${scene.gerakanKamera}`,
        `Prompt Video: ${scene.promptVideo}`,
      ];
      blocks.forEach((b) => {
        const lines = doc.splitTextToSize(b, contentWidth);
        doc.text(lines, margin, y);
        y += lines.length * 13 + 4;
      });
      y += 10;
    });

    doc.save(`${draft.judulCerita.replace(/\s+/g, '_').toLowerCase()}_storyboard.pdf`);
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
              Pos 05 · Lembah Cerita · Storyboard Hemat (Maks 50 Kredit Flow)
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Rancang {sceneCount} Adegan · Bahasa Indonesia · Rasio 9:16
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-3xl leading-relaxed">
              Pilih jumlah adegan agar total tidak melewati <strong>50 kredit Google Flow</strong>.
              Prompt gambar &amp; video disusun dalam <strong>Bahasa Indonesia</strong> ukuran{' '}
              <strong>9:16 (vertikal)</strong>, lengkap dengan dialog tokoh,{' '}
              <strong>tanpa musik latar</strong> dan <strong>tanpa subtitle</strong>.
            </p>
          </div>
          {draft && (
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-white text-sm font-semibold hover:bg-white/10 cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-amber-400" />
              <span>Ekspor PDF</span>
            </button>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#070B14]/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm">
            <span className="font-semibold text-slate-200">Karakter Aktif: </span>
            <span className="text-amber-300 font-semibold">
              {character ? character.namaKarakter : 'Belum ada karakter tersimpan'}
            </span>
            {character && (
              <p className="text-xs font-mono text-sky-200/90 mt-1">{character.promptKonsistensi}</p>
            )}
          </div>
        </div>

        {/* Google Flow 50-Credit Budget & Scene Count Selector */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#070B14]/85 border border-emerald-400/35 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs sm:text-sm font-bold text-emerald-300">
                Pengatur Adegan &amp; Anggaran Kredit Google Flow (Maks 50 Kredit)
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Gunakan mode hemat <strong>Veo Fast (±5 detik, ±10 kredit/klip)</strong> dengan ukuran video <strong>9:16 (vertikal)</strong>, <strong>tanpa musik latar</strong> &amp; <strong>tanpa subtitle</strong>.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-bold text-emerald-200 tabular-nums">
              Estimasi: {estimatedTotalCredits} / 50 Kredit Flow
              {remainingCredits > 0 ? ` · Sisa ${remainingCredits} cadangan` : ' · Batas pas!'}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {([
              { count: 3 as const, label: '3 Adegan (Paling Hemat)', note: '±30 kredit · sisa 20 untuk revisi' },
              { count: 4 as const, label: '4 Adegan (Direkomendasikan)', note: '±40 kredit · sisa 10 untuk revisi' },
              { count: 5 as const, label: '5 Adegan (Pas 50 Kredit)', note: '±50 kredit · wajib mode hemat' },
            ]).map((opt) => {
              const active = sceneCount === opt.count;
              return (
                <button
                  key={opt.count}
                  type="button"
                  onClick={() => {
                    setSceneCount(opt.count);
                    setIsPromptManuallyEdited(false);
                    setEditableStoryboardPrompt(
                      buildStoryboardPromptTemplate(latarCerita, konflikCerita, pesanMoral, opt.count, extraStoryNote)
                    );
                    setStatusMsg(
                      `Jumlah adegan diubah ke ${opt.count} adegan (±${opt.count * 10} kredit Flow ≤ 50, rasio 9:16, Bahasa Indonesia, tanpa BG musik & subtitle).`
                    );
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                      : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold">{opt.label}</div>
                  <div className={`text-xs mt-0.5 ${active ? 'text-slate-900/85 font-semibold' : 'text-slate-400'}`}>
                    {opt.note}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plot Twist Imagination Challenge Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#070B14]/80 border border-amber-400/30 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Tantangan Cerita Seru · {activeTwist.judul}</span>
            </div>
            <button
              type="button"
              onClick={() => setTwistIdx((i) => i + 1)}
              className="min-h-[36px] px-3 py-1 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Acak Plot Twist
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            Bagaimana jika <strong>{activeTwist.konflik}</strong>?
          </p>
          <button
            type="button"
            onClick={() => {
              setKonflikCerita(activeTwist.konflik);
              setPesanMoral(activeTwist.pesan);
              setExtraStoryNote('');
              setIsPromptManuallyEdited(false);
              setEditableStoryboardPrompt(
                buildStoryboardPromptTemplate(latarCerita, activeTwist.konflik, activeTwist.pesan, sceneCount, '')
              );
              setStatusMsg(`Plot Twist "${activeTwist.judul}" dimasukkan ke ide cerita dan prompt ${sceneCount} adegan!`);
            }}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 cursor-pointer transition-colors"
          >
            <Zap className="w-4 h-4" />
            <span>Terima Plot Twist Ini!</span>
          </button>
        </div>

        {/* Ramadhan Prayer & Islamic Hero Story Presets */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#070B14]/80 border border-emerald-400/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold text-emerald-300">
              Inspirasi Cerita Bermakna (Klik 1x untuk Mengisi Latar, Konflik &amp; Pesan Moral)
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0F172A] border border-white/10">
              <button
                type="button"
                onClick={() => setStoryPresetTab('doa')}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                  storyPresetTab === 'doa' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Doa Ramadhan (6)
              </button>
              <button
                type="button"
                onClick={() => setStoryPresetTab('tokoh')}
                className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                  storyPresetTab === 'tokoh' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Pahlawan Islam (14)
              </button>
            </div>
          </div>

          {storyPresetTab === 'doa' ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {RAMADHAN_DOA_PRESETS.map((doa: RamadhanDoaPreset) => {
                  const active = selectedDoaId === doa.id;
                  return (
                    <button
                      key={doa.id}
                      type="button"
                      onClick={() => {
                        const nextPesan = `${doa.pesanMoral} serta membiasakan ${doa.judul}`;
                        const nextNote = `Pada adegan penutup, tokoh membaca ${doa.judul} dengan doa "${doa.latin}" dan arti Bahasa Indonesia: "${doa.arti}".`;
                        setSelectedDoaId(doa.id);
                        setSelectedHeroId('');
                        setLatarCerita(doa.latarCerita);
                        setKonflikCerita(doa.konflikCerita);
                        setPesanMoral(nextPesan);
                        setExtraStoryNote(nextNote);
                        setIsPromptManuallyEdited(false);
                        setEditableStoryboardPrompt(
                          buildStoryboardPromptTemplate(
                            doa.latarCerita,
                            doa.konflikCerita,
                            nextPesan,
                            sceneCount,
                            nextNote
                          )
                        );
                        setStatusMsg(`Misi "${doa.judul}" siap (${sceneCount} adegan, 9:16, ≤50 kredit Flow)!`);
                      }}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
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
                <div className="p-3.5 rounded-xl bg-[#0F172A] border border-white/10 space-y-1">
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
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
                {ISLAMIC_HERO_PRESETS.map((hero: IslamicHeroPreset) => {
                  const active = selectedHeroId === hero.id;
                  return (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => {
                        const nextNote = `Tokoh meneladani ${hero.nama} (${hero.julukan}).`;
                        setSelectedHeroId(hero.id);
                        setSelectedDoaId('');
                        setLatarCerita(hero.latarCerita);
                        setKonflikCerita(hero.konflikCerita);
                        setPesanMoral(hero.pesanMoral);
                        setExtraStoryNote(nextNote);
                        setIsPromptManuallyEdited(false);
                        setEditableStoryboardPrompt(
                          buildStoryboardPromptTemplate(
                            hero.latarCerita,
                            hero.konflikCerita,
                            hero.pesanMoral,
                            sceneCount,
                            nextNote
                          )
                        );
                        setStatusMsg(`Kisah teladan "${hero.nama}" siap (${sceneCount} adegan, 9:16, ≤50 kredit Flow)!`);
                      }}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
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
                <div className="p-3.5 rounded-xl bg-[#0F172A] border border-amber-400/25 space-y-1">
                  <div className="text-xs font-bold text-amber-300">
                    Pesan Moral · {selectedHero.nama} ({selectedHero.julukan})
                  </div>
                  <div className="text-xs text-slate-200 leading-relaxed">{selectedHero.pesanMoral}</div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Quest Deck: Click-to-Build Story Cards */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#070B14]/80 border border-sky-400/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-bold text-sky-300">
              Kartu Bahan Cerita (Klik Kartu atau Acak untuk Merangkai Petualangan)
            </div>
            <button
              type="button"
              onClick={() => {
                const l = STORY_QUEST_DECK.latar[Math.floor(Math.random() * STORY_QUEST_DECK.latar.length)];
                const k = STORY_QUEST_DECK.konflik[Math.floor(Math.random() * STORY_QUEST_DECK.konflik.length)];
                const p = STORY_QUEST_DECK.pesan[Math.floor(Math.random() * STORY_QUEST_DECK.pesan.length)];
                setLatarCerita(l.text);
                setKonflikCerita(k.text);
                setPesanMoral(p.text);
                setExtraStoryNote('');
                setIsPromptManuallyEdited(false);
                setEditableStoryboardPrompt(
                  buildStoryboardPromptTemplate(l.text, k.text, p.text, sceneCount, '')
                );
                setStatusMsg(`Kartu "${l.label} + ${k.label} + ${p.label}" siap (${sceneCount} adegan, 9:16, ≤50 kredit Flow)!`);
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 text-xs font-bold hover:bg-sky-500/25 cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Acak Kartu Cerita</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">1. Kartu Dunia / Tempat</div>
              <div className="flex flex-wrap gap-1.5">
                {STORY_QUEST_DECK.latar.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setLatarCerita(item.text);
                      setIsPromptManuallyEdited(false);
                      setEditableStoryboardPrompt(
                        buildStoryboardPromptTemplate(item.text, konflikCerita, pesanMoral, sceneCount, extraStoryNote)
                      );
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      latarCerita === item.text
                        ? 'bg-sky-400 border-sky-400 text-slate-950'
                        : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">2. Kartu Rintangan</div>
              <div className="flex flex-wrap gap-1.5">
                {STORY_QUEST_DECK.konflik.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setKonflikCerita(item.text);
                      setIsPromptManuallyEdited(false);
                      setEditableStoryboardPrompt(
                        buildStoryboardPromptTemplate(latarCerita, item.text, pesanMoral, sceneCount, extraStoryNote)
                      );
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      konflikCerita === item.text
                        ? 'bg-amber-400 border-amber-400 text-slate-950'
                        : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">3. Kartu Pesan Kebaikan</div>
              <div className="flex flex-wrap gap-1.5">
                {STORY_QUEST_DECK.pesan.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setPesanMoral(item.text);
                      setIsPromptManuallyEdited(false);
                      setEditableStoryboardPrompt(
                        buildStoryboardPromptTemplate(latarCerita, konflikCerita, item.text, sceneCount, extraStoryNote)
                      );
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      pesanMoral === item.text
                        ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                        : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              1. Latar Tempat Banyuwangi
            </label>
            <input
              type="text"
              value={latarCerita}
              onChange={(e) => {
                setLatarCerita(e.target.value);
                setIsPromptManuallyEdited(false);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              2. Konflik / Masalah (The Problem)
            </label>
            <input
              type="text"
              value={konflikCerita}
              onChange={(e) => {
                setKonflikCerita(e.target.value);
                setIsPromptManuallyEdited(false);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              3. Nilai Positif / Pesan Moral
            </label>
            <input
              type="text"
              value={pesanMoral}
              onChange={(e) => {
                setPesanMoral(e.target.value);
                setIsPromptManuallyEdited(false);
              }}
              className="w-full px-3.5 py-2 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-bold text-slate-200">
                Template Prompt Storyboard (Edit Sendiri atau Salin ke Perangkatmu)
              </label>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  isPromptManuallyEdited
                    ? 'bg-amber-400/15 border-amber-400/35 text-amber-200'
                    : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                }`}
              >
                {isPromptManuallyEdited ? 'Diedit manual' : 'Sinkron otomatis'}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPromptManuallyEdited(false);
                  setEditableStoryboardPrompt(
                    buildStoryboardPromptTemplate(latarCerita, konflikCerita, pesanMoral, sceneCount, extraStoryNote)
                  );
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Susun Ulang dari Variabel</span>
              </button>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
              >
                {copiedTemplate ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedTemplate ? 'Tersalin!' : 'Salin Prompt'}</span>
              </button>
            </div>
          </div>
          <textarea
            rows={5}
            value={editableStoryboardPrompt}
            onChange={(e) => {
              setEditableStoryboardPrompt(e.target.value);
              setIsPromptManuallyEdited(true);
            }}
            className="w-full p-3.5 rounded-xl border border-white/15 bg-[#070B14] font-mono text-xs text-sky-200 leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{character ? 'Tokoh Terkunci' : 'Siap Praktik Langsung (Pakai Tokoh Pilihan)'}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{sceneCount} Adegan · ±{estimatedTotalCredits} Kredit Flow (≤50)</span>
            <span aria-hidden="true">·</span>
            <span>Rasio 9:16 (Vertikal)</span>
            <span aria-hidden="true">·</span>
            <span>Dialog Bahasa Indonesia</span>
            <span aria-hidden="true">·</span>
            <span>Tanpa BG Musik &amp; Subtitle</span>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {draft ? <RefreshCw className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            <span>
              {generating
                ? `Menyusun ${sceneCount} Adegan...`
                : draft
                ? `Generate Ulang (${sceneCount} Adegan)`
                : `Buat Storyboard ${sceneCount} Adegan`}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs font-medium text-rose-200">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs font-medium text-emerald-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* 5 Editable Scenes */}
      {draft && (
        <div className="space-y-6">
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-semibold text-slate-400">Judul Film Pendek</label>
              <input
                type="text"
                value={draft.judulCerita}
                onChange={(e) => setDraft({ ...draft, judulCerita: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-lg border border-white/15 bg-[#070B14] text-base font-bold text-white"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-sm font-bold hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Storyboard'}</span>
              </button>
              <button
                type="button"
                onClick={onGoFlow}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-semibold hover:bg-white/15 cursor-pointer"
              >
                <span>Bawa ke Google Flow</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 5-Panel Interactive Comic Strip Overview */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Clapperboard className="w-4 h-4 text-amber-400" />
                <span>Strip Komik {draft.scenes.length} Panel (Klik Panel untuk Mengedit Adegan)</span>
              </div>
              <span className="text-xs text-slate-400">
                Tokoh: {character?.namaKarakter || 'Pahlawan Muda'}
              </span>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                draft.scenes.length === 3
                  ? 'lg:grid-cols-3'
                  : draft.scenes.length === 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-5'
              } gap-3`}
            >
              {draft.scenes.map((scene, idx) => {
                const cA = character?.paletWarna?.[0] || '#0284C7';
                const cB = character?.paletWarna?.[1] || '#F59E0B';
                return (
                  <button
                    key={scene.sceneNumber}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`scene-editor-${idx}`);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="group flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-[#070B14] border border-white/15 hover:border-amber-400/70 text-left transition-colors cursor-pointer"
                  >
                    <div className="space-y-2 w-full">
                      <div className="flex items-center justify-between gap-1 text-xs font-mono text-amber-300">
                        <span>Panel 0{scene.sceneNumber}</span>
                        <span className="truncate text-slate-300">{scene.stageLabel}</span>
                      </div>

                      {/* Stylized Cinema Frame Vignette */}
                      <div
                        className="h-24 rounded-lg border border-white/15 p-2.5 flex flex-col justify-between overflow-hidden"
                        style={{
                          background: `linear-gradient(135deg, ${cA}35, #0B1120 65%, ${cB}30)`,
                        }}
                      >
                        <div className="text-xs font-bold text-white line-clamp-1 group-hover:text-amber-300 transition-colors">
                          {scene.judulAdegan}
                        </div>
                        <div className="text-xs text-slate-200 line-clamp-2 leading-snug bg-[#070B14]/80 rounded-md px-2 py-1 border border-white/10">
                          “{scene.dialog}”
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-sky-300 truncate w-full">
                      Kamera: {scene.gerakanKamera}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {draft.scenes.map((scene, idx) => {
              const stageHints: Record<number, string> = {
                1: 'Kenalkan tokoh dan tempat tinggalnya',
                2: 'Masalah mulai muncul',
                3: 'Tantangan yang harus dihadapi',
                4: 'Aksi heroik menyelesaikan masalah',
                5: 'Akhir cerita yang membahagiakan',
              };
              return (
                <article
                  id={`scene-editor-${idx}`}
                  key={scene.sceneNumber}
                  className="bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                    <div>
                      <div className="text-sm sm:text-base font-bold text-amber-300 tabular-nums">
                        Adegan 0{scene.sceneNumber} · {scene.stageLabel}
                      </div>
                      <div className="text-xs sm:text-sm text-slate-300 mt-0.5">
                        {stageHints[scene.sceneNumber] || 'Bagian cerita'}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={scene.judulAdegan}
                      onChange={(e) => updateScene(idx, 'judulAdegan', e.target.value)}
                      aria-label={`Judul adegan ${scene.sceneNumber}`}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sm font-semibold text-white min-w-[240px]"
                    />
                  </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Deskripsi Visual (Konsisten)
                    </label>
                    <textarea
                      rows={3}
                      value={scene.deskripsiVisual}
                      onChange={(e) => updateScene(idx, 'deskripsiVisual', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sm text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Dialog / Narasi Tokoh
                    </label>
                    <textarea
                      rows={3}
                      value={scene.dialog}
                      onChange={(e) => updateScene(idx, 'dialog', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sm text-slate-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Gerakan Karakter
                    </label>
                    <input
                      type="text"
                      value={scene.gerakanKarakter}
                      onChange={(e) => updateScene(idx, 'gerakanKarakter', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sm text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Gerakan Kamera
                    </label>
                    <input
                      type="text"
                      value={scene.gerakanKamera}
                      onChange={(e) => updateScene(idx, 'gerakanKamera', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sm text-slate-200"
                    />
                  </div>
                </div>

                {scene.promptGambar !== undefined && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-xs font-semibold text-slate-400">
                        Prompt Gambar Panel Storyboard (9:16 Vertikal · Tanpa Teks/Subtitle)
                      </label>
                      <button
                        type="button"
                        onClick={() => handleCopyScenePrompt(idx + 100, scene.promptGambar || '')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/35 text-sky-200 text-xs font-semibold hover:bg-sky-500/25 cursor-pointer shrink-0"
                      >
                        {copiedSceneIdx === idx + 100 ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedSceneIdx === idx + 100 ? 'Tersalin!' : 'Salin Prompt Gambar'}</span>
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={scene.promptGambar}
                      onChange={(e) => updateScene(idx, 'promptGambar', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-emerald-200 font-mono text-xs leading-relaxed"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-400">
                      Prompt Video Siap Pakai Google Flow (Bahasa Indonesia · 9:16 · Tanpa BG Musik &amp; Subtitle · Hemat ≤{Math.floor(50 / Math.max(1, draft.scenes.length))} Kredit)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleCopyScenePrompt(idx, scene.promptVideo)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs font-semibold hover:bg-amber-400/25 cursor-pointer shrink-0"
                    >
                      {copiedSceneIdx === idx ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedSceneIdx === idx ? 'Tersalin!' : 'Salin Prompt Video'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={scene.promptVideo}
                    onChange={(e) => updateScene(idx, 'promptVideo', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sky-200 font-mono text-xs leading-relaxed"
                  />
                </div>
              </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
