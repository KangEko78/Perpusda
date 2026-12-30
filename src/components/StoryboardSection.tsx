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

  const buildStoryboardPromptTemplate = () => {
    const nama = character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`;
    const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
    return `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${latarCerita}. Konflik utama: ${konflikCerita}. Pesan positif: ${pesanMoral}. Sertakan nuansa hangat menyambut bulan Ramadhan (akhlak santun, cahaya lentera senja yang lembut, serta semangat saling menolong), deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`;
  };

  const [editableStoryboardPrompt, setEditableStoryboardPrompt] = useState<string>(
    prefilledPrompt || buildStoryboardPromptTemplate()
  );
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [twistIdx, setTwistIdx] = useState(0);
  const [storyPresetTab, setStoryPresetTab] = useState<'doa' | 'tokoh'>('tokoh');
  const [selectedDoaId, setSelectedDoaId] = useState<string>('');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(ISLAMIC_HERO_PRESETS[0].id);

  const selectedDoa = RAMADHAN_DOA_PRESETS.find((d) => d.id === selectedDoaId) || null;
  const selectedHero = ISLAMIC_HERO_PRESETS.find((h) => h.id === selectedHeroId) || null;

  const [draft, setDraft] = useState<StoryboardRecord | null>(existingStoryboard);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const activeTwist = PLOT_TWIST_CHALLENGES[twistIdx % PLOT_TWIST_CHALLENGES.length];

  useEffect(() => {
    if (prefilledPrompt) setEditableStoryboardPrompt(prefilledPrompt);
  }, [prefilledPrompt]);

  useEffect(() => {
    if (existingStoryboard) {
      setDraft(existingStoryboard);
      setLatarCerita(existingStoryboard.latarCerita);
    }
  }, [existingStoryboard]);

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
        ? `3D Pixar-style Indonesian kid hero inspired by ${selectedHero.nama}, wearing modest ${selectedHero.warna} outfit with ${selectedHero.properti}`
        : '3D Pixar-style Indonesian kid hero wearing modest colorful outfit with glowing Ramadhan lantern');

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
          customPrompt: editableStoryboardPrompt.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Gagal membuat storyboard 5 adegan.');
      } else {
        setDraft(json.storyboard);
        setStatusMsg('Storyboard 5 adegan selesai dibuat! Edit tiap adegan lalu simpan atau ekspor PDF.');
      }
    } catch {
      setErrorMsg('Gagal menghubungi server AI.');
    } finally {
      setGenerating(false);
    }
  };

  const updateScene = (index: number, field: keyof StoryboardScene, value: string) => {
    if (!draft) return;
    const nextScenes = draft.scenes.map((s, idx) => (idx === index ? { ...s, [field]: value } : s));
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
        setStatusMsg('Storyboard 5 adegan tersimpan ke database!');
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
      }`,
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
              Pos 05 · Lembah Cerita · Menyusun Cerita 5 Adegan (Storyboard)
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Rancang Cerita 5 Adegan dengan Prompt Sendiri
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-3xl leading-relaxed">
              Isi 3 kotak ide cerita di bawah (tempat, masalah, dan pesan baik), lalu lihat template
              perintah AI langsung berubah menjadi 5 adegan cerita seru!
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
              const nama = character?.namaKarakter || '[Nama Karakter]';
              const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
              setEditableStoryboardPrompt(
                `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${latarCerita}. Konflik utama: ${activeTwist.konflik}. Pesan positif: ${activeTwist.pesan}. Sertakan nuansa hangat menyambut bulan Ramadhan (akhlak santun, cahaya lentera senja yang lembut, serta semangat saling menolong), deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
              );
              setStatusMsg(`Plot Twist "${activeTwist.judul}" dimasukkan ke ide cerita dan prompt!`);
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
                        setSelectedDoaId(doa.id);
                        setSelectedHeroId('');
                        setLatarCerita(doa.latarCerita);
                        setKonflikCerita(doa.konflikCerita);
                        setPesanMoral(`${doa.pesanMoral} serta membiasakan ${doa.judul}`);
                        const nama = character?.namaKarakter || '[Nama Karakter]';
                        const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
                        setEditableStoryboardPrompt(
                          `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${doa.latarCerita}. Konflik utama: ${doa.konflikCerita}. Pesan positif: ${doa.pesanMoral}. Di adegan puncak/penutup, tokoh membaca ${doa.judul} dengan dialog ramah anak: "${doa.latin}" ("${doa.arti}"). Sertakan deskripsi visual konsisten, gerakan karakter (${doa.poseKarakterId}), gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
                        );
                        setStatusMsg(`Misi "${doa.judul}" siap di Storyboard! Kamu bisa mengedit teksnya sebelum Generate.`);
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
                        setSelectedHeroId(hero.id);
                        setSelectedDoaId('');
                        setLatarCerita(hero.latarCerita);
                        setKonflikCerita(hero.konflikCerita);
                        setPesanMoral(hero.pesanMoral);
                        const nama = character?.namaKarakter || `Pahlawan Muda ala ${hero.nama}`;
                        const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
                        setEditableStoryboardPrompt(
                          `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}) yang meneladani ${hero.nama} (${hero.julukan}). Latar cerita: ${hero.latarCerita}. Konflik utama: ${hero.konflikCerita}. Pesan moral wajib untuk anak: ${hero.pesanMoral} Sertakan nuansa hangat Ramadhan, deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
                        );
                        setStatusMsg(`Kisah teladan "${hero.nama}" siap di Storyboard!`);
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
                const nama = character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`;
                const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
                setEditableStoryboardPrompt(
                  `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${l.text}. Konflik utama: ${k.text}. Pesan positif: ${p.text}. Sertakan nuansa hangat menyambut bulan Ramadhan (akhlak santun, cahaya lentera senja yang lembut, serta semangat saling menolong), deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
                );
                setStatusMsg(`Kartu "${l.label} + ${k.label} + ${p.label}" siap dirangkai!`);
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
                      const nama = character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`;
                      const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
                      setEditableStoryboardPrompt(
                        `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${item.text}. Konflik utama: ${konflikCerita}. Pesan positif: ${pesanMoral}. Sertakan nuansa hangat menyambut bulan Ramadhan (akhlak santun, cahaya lentera senja yang lembut, serta semangat saling menolong), deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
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
                      const nama = character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`;
                      const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
                      setEditableStoryboardPrompt(
                        `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${latarCerita}. Konflik utama: ${item.text}. Pesan positif: ${pesanMoral}. Sertakan nuansa hangat menyambut bulan Ramadhan (akhlak santun, cahaya lentera senja yang lembut, serta semangat saling menolong), deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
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
                      const nama = character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`;
                      const anchor = character?.promptKonsistensi || '[Character Anchor Prompt]';
                      setEditableStoryboardPrompt(
                        `Buatkan storyboard animasi 5 adegan berurutan (1. Introduction, 2. The Problem, 3. The Challenge, 4. The Action, 5. The Resolution) untuk tokoh "${nama}" (${anchor}). Latar cerita: ${latarCerita}. Konflik utama: ${konflikCerita}. Pesan positif: ${item.text}. Sertakan nuansa hangat menyambut bulan Ramadhan (akhlak santun, cahaya lentera senja yang lembut, serta semangat saling menolong), deskripsi visual konsisten, dialog ramah anak, gerakan karakter, gerakan kamera, dan prompt video Google Flow untuk setiap adegan.`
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
              onChange={(e) => setLatarCerita(e.target.value)}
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
              onChange={(e) => setKonflikCerita(e.target.value)}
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
              onChange={(e) => setPesanMoral(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-200">
              Template Prompt Storyboard (Edit Sendiri atau Salin ke Perangkatmu)
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditableStoryboardPrompt(buildStoryboardPromptTemplate())}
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
            rows={4}
            value={editableStoryboardPrompt}
            onChange={(e) => setEditableStoryboardPrompt(e.target.value)}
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
            <span>5 Adegan Lengkap</span>
            <span aria-hidden="true">·</span>
            <span>{editableStoryboardPrompt.trim().length >= 120 ? 'Prompt Detail Siap' : 'Tambah Detail Lagi'}</span>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {draft ? <RefreshCw className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            <span>{generating ? 'Menyusun 5 Adegan...' : draft ? 'Generate Ulang dari Prompt Ini' : 'Buat Storyboard AI'}</span>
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
                <span>Strip Komik 5 Panel (Klik Panel untuk Mengedit Adegan)</span>
              </div>
              <span className="text-xs text-slate-400">
                Tokoh: {character?.namaKarakter || 'Pahlawan Muda'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Prompt Video Siap Pakai (Google Flow — Bisa Dimodifikasi)
                  </label>
                  <textarea
                    rows={2}
                    value={scene.promptVideo}
                    onChange={(e) => updateScene(idx, 'promptVideo', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-white/15 bg-[#070B14] text-sky-200 font-mono text-xs"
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
