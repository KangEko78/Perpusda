import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Check, CheckCircle2, Copy, RotateCcw, Sparkles } from 'lucide-react';
import type { LearningProgressRecord, LearningStageId, ParticipantRecord, SpeakerId } from '../types/studio.ts';
import { ISLAMIC_HERO_PRESETS, RAMADHAN_DOA_PRESETS, SPEAKER_MODULES, SPEAKER_PROMPT_LABS, type IslamicHeroPreset, type RamadhanDoaPreset } from '../data/curriculum.ts';

interface SpeakerMaterialsSectionProps {
  participant: ParticipantRecord | null;
  progress: LearningProgressRecord | null;
  onProgressUpdated: (updated: LearningProgressRecord) => void;
  onNavigateStageWithPrompt: (stage: LearningStageId, promptText: string) => void;
}

export const SpeakerMaterialsSection: React.FC<SpeakerMaterialsSectionProps> = ({
  participant,
  progress,
  onProgressUpdated,
  onNavigateStageWithPrompt,
}) => {
  const [selectedId, setSelectedId] = useState<SpeakerId>('sumarli');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [checkedActivities, setCheckedActivities] = useState<Record<string, boolean>>({});
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedLabPrompt, setCopiedLabPrompt] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const mod = SPEAKER_MODULES.find((m) => m.id === selectedId) || SPEAKER_MODULES[0];
  const lab = SPEAKER_PROMPT_LABS[selectedId];
  const isCompleted = progress?.materiSelesai.includes(mod.id) ?? false;
  const savedScore = progress?.skorKuisMateri?.[mod.id];

  const [varValues, setVarValues] = useState<Record<string, string>>({});
  const [customLabPrompt, setCustomLabPrompt] = useState<string>('');
  const [labPresetTab, setLabPresetTab] = useState<'doa' | 'tokoh'>('tokoh');
  const [selectedDoaId, setSelectedDoaId] = useState<string>('');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(ISLAMIC_HERO_PRESETS[0].id);

  const selectedDoa = RAMADHAN_DOA_PRESETS.find((d) => d.id === selectedDoaId) || null;
  const selectedHero = ISLAMIC_HERO_PRESETS.find((h) => h.id === selectedHeroId) || null;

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
    setVarValues(initialVars);
    setSelectedDoaId('');
    setSelectedHeroId(ISLAMIC_HERO_PRESETS[0].id);
    setCustomLabPrompt(buildAssembledPrompt(selectedId, initialVars));
  }, [selectedId]);

  const handleVariableChange = (label: string, value: string) => {
    const nextVars = { ...varValues, [label]: value };
    setVarValues(nextVars);
    setCustomLabPrompt(buildAssembledPrompt(selectedId, nextVars));
  };

  const handleResetLabPrompt = () => {
    const initialVars: Record<string, string> = {};
    lab.variabel.forEach((v) => {
      initialVars[v.label] = v.defaultVal;
    });
    setVarValues(initialVars);
    setSelectedDoaId('');
    setSelectedHeroId(ISLAMIC_HERO_PRESETS[0].id);
    setCustomLabPrompt(buildAssembledPrompt(selectedId, initialVars));
  };

  const handleApplyDoaPreset = (doa: RamadhanDoaPreset) => {
    setSelectedDoaId(doa.id);
    setSelectedHeroId('');
    const nextVars = { ...varValues };
    if (selectedId === 'sumarli') {
      nextVars['Lokasi Banyuwangi'] = doa.latarCerita;
      nextVars['Masalah Utama'] = doa.konflikCerita;
      nextVars['Pesan Kebaikan'] = `${doa.pesanMoral} serta membiasakan ${doa.judul}`;
      setVarValues(nextVars);
      const base = buildAssembledPrompt('sumarli', nextVars);
      setCustomLabPrompt(
        `${base} Sisipkan dialog karakter saat membacakan ${doa.judul}: "${doa.latin}" (${doa.arti}).`
      );
    } else if (selectedId === 'ahmad_andy') {
      nextVars['Properti Andalan'] = 'buku saku doa Ramadhan bercahaya & lentera kecil';
      setVarValues(nextVars);
      const base = buildAssembledPrompt('ahmad_andy', nextVars);
      setCustomLabPrompt(
        `${base} Buat tokoh dalam pose ${doa.poseKarakterPrompt}, cocok dijadikan kartu animasi edukasi ${doa.judul}.`
      );
    } else if (selectedId === 'eko_widodo') {
      nextVars['Aksi Tunggal'] = doa.flowActionEn;
      nextVars['Latar & Cahaya'] = doa.flowLatarEn;
      setVarValues(nextVars);
      setCustomLabPrompt(buildAssembledPrompt('eko_widodo', nextVars));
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
      nextVars['Nama & Peran Tokoh'] = `Pahlawan Muda ala ${hero.nama} (${hero.julukan})`;
      nextVars['Lokasi Banyuwangi'] = hero.latarCerita;
      nextVars['Masalah Utama'] = hero.konflikCerita;
      nextVars['Pesan Kebaikan'] = hero.pesanMoral;
      setVarValues(nextVars);
      setCustomLabPrompt(buildAssembledPrompt('sumarli', nextVars));
    } else if (selectedId === 'ahmad_andy') {
      nextVars['Imajinasi Karakter'] = `${hero.imajinasi} terinspirasi ${hero.nama}`;
      nextVars['Kostum & 3 Warna'] = `busana santun bernuansa ${hero.warna}`;
      nextVars['Properti Andalan'] = hero.properti;
      setVarValues(nextVars);
      const base = buildAssembledPrompt('ahmad_andy', nextVars);
      setCustomLabPrompt(`${base} Tokoh ${hero.posePromptId}, membawa pesan moral: ${hero.pesanMoral}`);
    } else if (selectedId === 'eko_widodo') {
      nextVars['Character Anchor'] = `3D Pixar-style Indonesian kid hero inspired by ${hero.nama} wearing ${hero.warna} modest outfit with ${hero.properti}`;
      nextVars['Aksi Tunggal'] = hero.flowActionEn;
      nextVars['Latar & Cahaya'] = hero.flowLatarEn;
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
          Kurikulum Fase B &amp; C · 4 Kakak Pemateri (Masing-masing 90 Menit)
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
          Materi Belajar &amp; Latihan Mengubah Prompt Sendiri
        </h2>
        <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-3xl leading-relaxed">
          Pilih kakak pemateri di bawah ini. Di tiap materi, kamu bisa berlatih mengubah kata di
          template perintah AI (Selfie to Superhero, Character Design, Storyboard, Google Flow, dan
          Video Editing) lalu mencobanya langsung di perangkatmu!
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
                  Selesai · Skor {savedScore ?? 100}/100
                </div>
              )}
            </div>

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

            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="text-sm font-bold text-white">{mod.contohPrompt.judul}</h4>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'Tersalin' : 'Salin Contoh'}</span>
                </button>
              </div>
              <div className="p-4 rounded-xl bg-[#070B14] border border-white/10 text-sky-200 text-xs sm:text-sm font-mono leading-relaxed">
                {mod.contohPrompt.prompt}
              </div>
              <p className="text-xs text-slate-400 mt-2">{mod.contohPrompt.catatan}</p>
            </div>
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
              <strong>Cara mudah:</strong> 1) Ganti isi kotak di bawah sesuai idemu (atau klik
              contoh doa Ramadhan), 2) Lihat kalimat perintah AI berubah otomatis, 3) Salin atau
              langsung coba di Studio!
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
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      labPresetTab === 'doa' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Doa Ramadhan
                  </button>
                  <button
                    type="button"
                    onClick={() => setLabPresetTab('tokoh')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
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
                          <div className={`text-[11px] truncate ${active ? 'text-slate-900/80' : 'text-slate-400'}`}>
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
                          <div className={`text-[11px] truncate ${active ? 'text-slate-900/80' : 'text-slate-400'}`}>
                            {hero.gender === 'putra' ? 'Putra' : 'Putri'} · {hero.julukan}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedHero && (
                    <div className="p-3 rounded-xl bg-[#0F172A] border border-amber-400/25 space-y-1">
                      <div className="text-xs font-bold text-amber-300">
                        Pesan Moral · {selectedHero.nama}
                      </div>
                      <div className="text-xs text-slate-200 leading-relaxed">{selectedHero.pesanMoral}</div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {lab.variabel.map((v) => {
                const isHeroField =
                  v.label === 'Nama & Peran Tokoh' || v.label === 'Imajinasi Karakter';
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
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <label className="text-xs sm:text-sm font-semibold text-slate-200">
                  Hasil Kalimat Prompt (Bisa Diedit Sendiri)
                </label>
                <button
                  type="button"
                  onClick={handleCopyLabPrompt}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
                >
                  {copiedLabPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLabPrompt ? 'Prompt Tersalin!' : 'Salin Prompt'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={customLabPrompt}
                onChange={(e) => setCustomLabPrompt(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-white/15 bg-[#070B14] font-mono text-xs sm:text-sm text-sky-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-400/50"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/25 space-y-1.5">
              <div className="text-xs sm:text-sm font-bold text-sky-200">Tips Pintar Menulis Prompt:</div>
              <ul className="space-y-1 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {lab.panduanModifikasi.map((tip, idx) => (
                  <li key={idx}>• {tip}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onNavigateStageWithPrompt(lab.targetStage, customLabPrompt)}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <span>{lab.tombolStudioLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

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
        </div>
      </div>
    </div>
  );
};
