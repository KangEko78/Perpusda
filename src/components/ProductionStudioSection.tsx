import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, ExternalLink, Film, Lock, Presentation, Save, Video } from 'lucide-react';
import type {
  CharacterRecord,
  LearningProgressRecord,
  ParticipantRecord,
  PresentationConfig,
  StoryboardRecord,
  VideoEditingConfig,
} from '../types/studio.ts';
import { GOOGLE_FLOW_GUIDE_MODULES, ISLAMIC_HERO_PRESETS, isStageUnlocked, RAMADHAN_DOA_PRESETS, type IslamicHeroPreset, type RamadhanDoaPreset } from '../data/curriculum.ts';

interface ProductionStudioSectionProps {
  activeSubTab: 'google_flow' | 'video_editing' | 'presentasi';
  onChangeSubTab: (tab: 'google_flow' | 'video_editing' | 'presentasi') => void;
  participant: ParticipantRecord | null;
  character: CharacterRecord | null;
  storyboard: StoryboardRecord | null;
  progress: LearningProgressRecord | null;
  prefilledPrompt?: string;
  onProgressUpdated: (updated: LearningProgressRecord) => void;
  onGoEvaluation: () => void;
}

const EXPORT_CHECKLIST_LABELS = [
  'Urutan 5 adegan sesuai alur Storyboard (Introduction → Resolution)',
  'Klip awal/akhir yang diam sudah dipotong (trim) agar ritme rapi',
  'Volume musik latar seimbang (15%–25%) di bawah narasi/dialog',
  'Judul pembuka, subtitel, dan kredit kreator sudah terpasang rapi',
];

const CAMERA_OPTIONS: { value: string; label: string }[] = [
  {
    value: 'Pengambilan gambar luas, kamera bergeser pelan ke kanan',
    label: 'Kamera Jauh Pelan ke Kanan',
  },
  {
    value: 'Kamera mendekat perlahan menyorot ekspresi wajah tokoh',
    label: 'Kamera Mendekat ke Wajah',
  },
  {
    value: 'Kamera mengikuti langkah tokoh dengan mulus',
    label: 'Kamera Mengikuti Gerak Tokoh',
  },
  {
    value: 'Kamera berputar lembut mengelilingi tokoh',
    label: 'Kamera Memutar Mengelilingi Tokoh',
  },
  {
    value: 'Kamera diam setengah badan dengan cahaya hangat mentari pagi',
    label: 'Kamera Diam Setengah Badan',
  },
];

const TIMELINE_COLORS = ['bg-amber-400', 'bg-sky-400', 'bg-emerald-400', 'bg-indigo-400', 'bg-rose-400'];

export const ProductionStudioSection: React.FC<ProductionStudioSectionProps> = ({
  activeSubTab,
  onChangeSubTab,
  participant,
  character,
  storyboard,
  progress,
  prefilledPrompt,
  onProgressUpdated,
  onGoEvaluation,
}) => {
  const [copiedScene, setCopiedScene] = useState<number | null>(null);
  const [copiedCustomFlow, setCopiedCustomFlow] = useState(false);

  const [flowMode, setFlowMode] = useState<'Text to Video' | 'Frames to Video'>('Frames to Video');
  const [flowCamera, setFlowCamera] = useState(CAMERA_OPTIONS[2].value);
  const [flowAction, setFlowAction] = useState('berjalan penuh semangat sambil tersenyum ramah');
  const [selectedFlowDoaId, setSelectedFlowDoaId] = useState<string>('');
  const [selectedFlowHeroId, setSelectedFlowHeroId] = useState<string>(ISLAMIC_HERO_PRESETS[0].id);
  const [flowPresetTab, setFlowPresetTab] = useState<'doa' | 'tokoh'>('tokoh');
  const [selectedEditDoaId, setSelectedEditDoaId] = useState<string>('niat_sahur');
  const [copiedDoaSubtitle, setCopiedDoaSubtitle] = useState(false);
  const [flowTemplateText, setFlowTemplateText] = useState(
    prefilledPrompt ||
      `[Unggah Kartu Karakter sebagai Frame Awal] Video animasi 3D ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). Tokoh ${
        character?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`
      } memakai busana sopan warna ${ISLAMIC_HERO_PRESETS[0].warna} dengan ${ISLAMIC_HERO_PRESETS[0].properti}, berjalan penuh semangat sambil tersenyum ramah di ${ISLAMIC_HERO_PRESETS[0].latarCerita}. Wajah dan kostum konsisten, ${flowCamera}, mode hemat Veo Fast 5 detik. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "Ayo kita mulai kebaikan hari ini bersama!". TANPA musik latar (no background music). TANPA subtitle atau teks di layar (no subtitles, no text overlay).`
  );

  const selectedEditDoa = RAMADHAN_DOA_PRESETS.find((d) => d.id === selectedEditDoaId) || RAMADHAN_DOA_PRESETS[0];

  const [videoConfig, setVideoConfig] = useState<VideoEditingConfig>(
    progress?.videoConfig ?? {
      durasiDetik: [5, 5, 5, 6, 5],
      transisi: 'Crossfade Sinematik',
      musikMood: 'Petualangan Heroik',
      catatanSubtitel: 'Subtitel ramah anak dengan font tebal di bawah layar.',
      checklistEkspor: [false, false, false, false],
      videoSelesai: false,
    }
  );
  const [presentasiConfig, setPresentasiConfig] = useState<PresentationConfig>(
    progress?.presentasiConfig ?? {
      judulPresentasi: storyboard?.judulCerita || `Petualangan ${character?.namaKarakter || 'Pahlawan Banyuwangi'}`,
      skripPitch: '',
      siapPresentasi: false,
    }
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (prefilledPrompt) setFlowTemplateText(prefilledPrompt);
  }, [prefilledPrompt]);

  useEffect(() => {
    if (progress?.videoConfig) setVideoConfig(progress.videoConfig);
    if (progress?.presentasiConfig) {
      setPresentasiConfig({
        judulPresentasi:
          progress.presentasiConfig.judulPresentasi ||
          storyboard?.judulCerita ||
          `Petualangan ${character?.namaKarakter || 'Pahlawan Muda'}`,
        skripPitch:
          progress.presentasiConfig.skripPitch ||
          `Assalamu'alaikum teman-teman! Kenalkan tokoh pahlawanku ${
            character?.namaKarakter || 'Pahlawan Banyuwangi'
          }. Di film pendek berjudul "${
            storyboard?.judulCerita || 'Petualangan Kebaikan'
          }", tokohku menghadapi tantangan dan menyelesaikannya lewat kerja sama, akhlak baik, dan kreativitas menyambut Ramadhan.`,
        siapPresentasi: progress.presentasiConfig.siapPresentasi,
      });
    }
  }, [progress, storyboard, character]);

  const rebuildFlowTemplate = (nextMode = flowMode, nextCam = flowCamera, nextAction = flowAction) => {
    const nama = character?.namaKarakter || 'Pahlawan Muda Ramadhan';
    const prefix = nextMode === 'Frames to Video' ? '[Unggah Kartu Karakter sebagai Frame Awal] ' : '';
    setFlowTemplateText(
      `${prefix}Video animasi 3D ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). Tokoh ${nama} ${nextAction} di latar Banyuwangi dengan cahaya hangat lentera Ramadhan. Wajah dan kostum konsisten, ${nextCam}, mode hemat Veo Fast 5 detik. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "Ayo kita terus semangat menebar kebaikan!". TANPA musik latar (no background music). TANPA subtitle atau teks di layar (no subtitles, no text overlay).`
    );
  };

  const handleCopyPrompt = async (sceneNumber: number, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedScene(sceneNumber);
      setTimeout(() => setCopiedScene(null), 1800);
    } catch {
      setCopiedScene(null);
    }
  };

  const handleCopyCustomFlow = async () => {
    try {
      await navigator.clipboard.writeText(flowTemplateText);
      setCopiedCustomFlow(true);
      setTimeout(() => setCopiedCustomFlow(false), 1800);
    } catch {
      setCopiedCustomFlow(false);
    }
  };

  const saveProductionProgress = async (
    nextStage: 'google_flow' | 'video_editing' | 'presentasi',
    overrideVideo?: VideoEditingConfig,
    overridePres?: PresentationConfig
  ) => {
    if (!participant) {
      setStatusMsg('Sesi peserta sedang disiapkan. Tunggu sebentar lalu coba lagi.');
      return;
    }
    setSaving(true);
    setStatusMsg('');
    try {
      const nextTahap = Array.from(new Set([...(progress?.tahapSelesai || []), nextStage]));
      const res = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant.participantId,
          tahapSelesai: nextTahap,
          videoConfig: overrideVideo ?? videoConfig,
          presentasiConfig: overridePres ?? presentasiConfig,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        onProgressUpdated(json.progress);
        setStatusMsg('Progres produksi berhasil disimpan ke database!');
      } else {
        setStatusMsg(json.error || 'Gagal menyimpan progres.');
      }
    } catch {
      setStatusMsg('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  const totalDuration = videoConfig.durasiDetik.reduce((acc, d) => acc + d, 0);

  return (
    <div className="space-y-8">
      {/* Header & Stage Switcher */}
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-amber-300 tracking-wide">
              Tahap 05–07 · Produksi Video &amp; Presentasi Karya
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Google Flow, Video Editing &amp; Presentasi
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#070B14] border border-white/10 rounded-xl">
            {([
              { id: 'google_flow', label: '05. Google Flow' },
              { id: 'video_editing', label: '06. Video Editing' },
              { id: 'presentasi', label: '07. Presentasi' },
            ] as const).map((tab) => {
              const unlocked = isStageUnlocked(tab.id, progress?.tahapSelesai || []);
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeSubTab(tab.id)}
                  aria-disabled={!unlocked}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-sm cursor-pointer'
                      : unlocked
                      ? 'text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer'
                      : 'text-slate-500 opacity-75 cursor-not-allowed'
                  }`}
                >
                  {!unlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs sm:text-sm font-medium text-emerald-200">
            {statusMsg}
          </div>
        )}
      </div>

      {/* 05. GOOGLE FLOW STUDIO */}
      {activeSubTab === 'google_flow' && (
        <div className="space-y-8">
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2.5">
                  <Film className="w-5 h-5 text-sky-400" />
                  <span>Panduan Produksi Video Google Flow (Materi Eko Widodo)</span>
                </h3>
                <p className="text-sm text-slate-300 mt-1.5 max-w-3xl leading-relaxed">
                  Modifikasi prompt video di bawah (pastikan pengaturan Google Flow memakai ukuran{' '}
                  <strong className="text-white">9:16 vertikal</strong>, dialog{' '}
                  <strong className="text-white">Bahasa Indonesia</strong>,{' '}
                  <strong className="text-white">tanpa musik latar</strong> &amp;{' '}
                  <strong className="text-white">tanpa subtitle</strong>), lalu salin ke Google Flow.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://labs.google/fx/tools/flow"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 transition-colors whitespace-nowrap"
                >
                  <span>Buka Google Flow</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveProductionProgress('google_flow')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Tandai Tahap Flow Selesai</span>
                </button>
              </div>
            </div>

            {/* Interactive Prompt Template Mixer for Google Flow */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#070B14]/80 border border-white/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-bold text-white">
                  Latihan Modifikasi Template Prompt Google Flow (Bahasa Indonesia · 9:16 · Tanpa BG Musik &amp; Subtitle)
                </h4>
                <button
                  type="button"
                  onClick={handleCopyCustomFlow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer transition-colors"
                >
                  {copiedCustomFlow ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCustomFlow ? 'Tersalin!' : 'Salin Prompt Latihan'}</span>
                </button>
              </div>

              {/* 1-Click Ramadhan Prayer & Islamic Hero Scene Mixer */}
              <div className="p-3 rounded-xl bg-[#0F172A]/85 border border-emerald-400/25 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-emerald-300">
                    Preset Adegan Cepat (Klik 1x untuk Isi Aksi &amp; Latar Flow):
                  </div>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#070B14] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setFlowPresetTab('doa')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                        flowPresetTab === 'doa' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Doa Ramadhan
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlowPresetTab('tokoh')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                        flowPresetTab === 'tokoh' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Pahlawan Islam (14)
                    </button>
                  </div>
                </div>
                {flowPresetTab === 'doa' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {RAMADHAN_DOA_PRESETS.map((doa: RamadhanDoaPreset) => {
                      const active = selectedFlowDoaId === doa.id;
                      return (
                        <button
                          key={doa.id}
                          type="button"
                          onClick={() => {
                            setSelectedFlowDoaId(doa.id);
                            setSelectedFlowHeroId('');
                            const aksiId = `membaca ${doa.judul} dengan khusyuk dan tersenyum ramah`;
                            setFlowAction(aksiId);
                            const nama = character?.namaKarakter || 'Pahlawan Muda Ramadhan';
                            const prefix = flowMode === 'Frames to Video' ? '[Unggah Kartu Karakter sebagai Frame Awal] ' : '';
                            setFlowTemplateText(
                              `${prefix}Video animasi 3D ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). Tokoh ${nama} ${aksiId} di ${doa.latarCerita}. Wajah dan kostum konsisten, ${flowCamera}, mode hemat Veo Fast 5 detik. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "${doa.arti}". TANPA musik latar (no background music). TANPA subtitle atau teks di layar (no subtitles, no text overlay).`
                            );
                          }}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                              : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {doa.judul}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {ISLAMIC_HERO_PRESETS.map((hero: IslamicHeroPreset) => {
                      const active = selectedFlowHeroId === hero.id;
                      return (
                        <button
                          key={hero.id}
                          type="button"
                          onClick={() => {
                            setSelectedFlowHeroId(hero.id);
                            setSelectedFlowDoaId('');
                            const aksiId = `meneladani sifat ${hero.julukan.toLowerCase()} sambil membawa ${hero.properti}`;
                            setFlowAction(aksiId);
                            const nama = character?.namaKarakter || `Pahlawan Muda ala ${hero.nama}`;
                            const prefix = flowMode === 'Frames to Video' ? '[Unggah Kartu Karakter sebagai Frame Awal] ' : '';
                            setFlowTemplateText(
                              `${prefix}Video animasi 3D ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). Tokoh ${nama} memakai busana sopan warna ${hero.warna} dan ${aksiId} di ${hero.latarCerita}. Wajah dan kostum konsisten, ${flowCamera}, mode hemat Veo Fast 5 detik. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "Mari kita selesaikan bersama dengan jujur dan berani!". TANPA musik latar (no background music). TANPA subtitle atau teks di layar (no subtitles, no text overlay).`
                            );
                          }}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-400 border-amber-400 text-slate-950'
                              : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {hero.nama}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Mode Google Flow</label>
                  <select
                    value={flowMode}
                    onChange={(e) => {
                      const val = e.target.value as 'Text to Video' | 'Frames to Video';
                      setFlowMode(val);
                      rebuildFlowTemplate(val, flowCamera, flowAction);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-[#0F172A] text-slate-100"
                  >
                    <option value="Frames to Video">Frames to Video (Konsisten)</option>
                    <option value="Text to Video">Text to Video (Pemandangan/Teks)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Gerakan Kamera</label>
                  <select
                    value={flowCamera}
                    onChange={(e) => {
                      setFlowCamera(e.target.value);
                      rebuildFlowTemplate(flowMode, e.target.value, flowAction);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-[#0F172A] text-slate-100"
                  >
                    {CAMERA_OPTIONS.map((cam) => (
                      <option key={cam.value} value={cam.value}>
                        {cam.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">1 Aksi Karakter</label>
                  <input
                    type="text"
                    value={flowAction}
                    onChange={(e) => {
                      setFlowAction(e.target.value);
                      rebuildFlowTemplate(flowMode, flowCamera, e.target.value);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-xs sm:text-sm bg-[#0F172A] text-slate-100"
                  />
                </div>
              </div>

              <textarea
                rows={3}
                value={flowTemplateText}
                onChange={(e) => setFlowTemplateText(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-white/15 bg-[#0F172A] font-mono text-xs text-sky-200 leading-relaxed"
              />
            </div>

            {/* 5 Core Flow Learning Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {GOOGLE_FLOW_GUIDE_MODULES.map((g) => (
                <div key={g.judul} className="p-4 sm:p-5 rounded-2xl bg-[#070B14]/70 border border-white/10 space-y-2.5">
                  <div className="text-sm font-bold text-white">{g.judul}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{g.ringkas}</p>
                  <div className="text-xs text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-200">Kapan dipakai:</span> {g.kapanDipakai}
                  </div>
                  <div className="text-xs text-sky-200 bg-sky-500/10 border border-sky-400/20 rounded-xl p-2.5 leading-relaxed">
                    {g.tips}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Scene Prompts Ready to Copy */}
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg sm:text-xl font-bold text-white">
                Daftar Prompt Video per Adegan ({storyboard ? storyboard.judulCerita : 'Belum ada Storyboard'})
              </h3>
              <button
                type="button"
                onClick={() => onChangeSubTab('video_editing')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300 hover:text-amber-200 cursor-pointer transition-colors"
              >
                <span>Lanjut ke Video Editing</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {!storyboard ? (
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-400/25 text-sm text-amber-200 leading-relaxed">
                Kamu belum menyimpan Storyboard. Kamu tetap bisa memakai Latihan
                Modifikasi Template Prompt di atas atau membuka menu Storyboard terlebih dahulu.
              </div>
            ) : (
              <div className="space-y-4">
                {storyboard.scenes.map((scene) => (
                  <div
                    key={scene.sceneNumber}
                    className="p-4 sm:p-5 rounded-2xl border border-white/10 bg-[#070B14]/75 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-bold text-white tabular-nums">
                        Adegan 0{scene.sceneNumber} · <span className="text-amber-300">{scene.stageLabel}</span> — {scene.judulAdegan}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(scene.sceneNumber, scene.promptVideo)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer transition-colors"
                      >
                        {copiedScene === scene.sceneNumber ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedScene === scene.sceneNumber ? 'Tersalin!' : 'Salin Prompt'}</span>
                      </button>
                    </div>
                    <div className="text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">Gerak Karakter:</span> {scene.gerakanKarakter} ·{' '}
                      <span className="font-semibold text-slate-200">Kamera:</span> {scene.gerakanKamera}
                    </div>
                    <pre className="p-3.5 rounded-xl bg-[#070B14] border border-white/10 text-sky-200 font-mono text-xs whitespace-pre-wrap leading-relaxed">
                      {scene.promptVideo}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 06. VIDEO EDITING LAB */}
      {activeSubTab === 'video_editing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-amber-400" />
                <span>Susun Panjang Klip Video 5 Adegan (Materi Charisma W)</span>
              </h3>
              <span className="text-sm font-bold text-sky-300 tabular-nums">
                Total Durasi: {totalDuration} detik
              </span>
            </div>

            {/* Visual 5-Clip Film Timeline Preview */}
            <div className="p-4 rounded-2xl bg-[#070B14] border border-white/10 space-y-2">
              <div className="text-xs font-semibold text-slate-300">
                Gambaran Panjang Klip di Layar Editor:
              </div>
              <div className="flex h-9 w-full rounded-xl overflow-hidden gap-1">
                {videoConfig.durasiDetik.map((sec, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${(sec / Math.max(1, totalDuration)) * 100}%` }}
                    className={`${TIMELINE_COLORS[idx % TIMELINE_COLORS.length]} text-slate-950 font-mono text-xs font-bold flex items-center justify-center transition-all`}
                    title={`Klip ${idx + 1}: ${sec} detik`}
                  >
                    {idx + 1} ({sec}d)
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3.5">
              {videoConfig.durasiDetik.map((sec, idx) => {
                const sceneInfo = storyboard?.scenes[idx];
                return (
                  <div key={idx} className="p-4 rounded-2xl bg-[#070B14]/75 border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-white">
                        Klip 0{idx + 1}: {sceneInfo ? sceneInfo.stageLabel : `Adegan ${idx + 1}`}
                      </span>
                      <span className="font-mono text-xs sm:text-sm font-semibold text-amber-300 tabular-nums">
                        Durasi: {sec} detik
                      </span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={10}
                      value={sec}
                      aria-label={`Durasi Klip ${idx + 1}`}
                      onChange={(e) => {
                        const next = [...videoConfig.durasiDetik];
                        next[idx] = Number(e.target.value);
                        setVideoConfig({ ...videoConfig, durasiDetik: next });
                      }}
                      className="w-full h-3 accent-amber-400 cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Gaya Transisi Antar Adegan
                </label>
                <select
                  value={videoConfig.transisi}
                  onChange={(e) =>
                    setVideoConfig({
                      ...videoConfig,
                      transisi: e.target.value as VideoEditingConfig['transisi'],
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm bg-[#070B14] text-slate-100"
                >
                  <option value="Cut Halus">Cut Halus</option>
                  <option value="Crossfade Sinematik">Crossfade Sinematik</option>
                  <option value="Zoom Dinamis">Zoom Dinamis</option>
                  <option value="Whip Pan">Whip Pan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Suasana Musik Latar (Volume 15%–25%)
                </label>
                <select
                  value={videoConfig.musikMood}
                  onChange={(e) =>
                    setVideoConfig({
                      ...videoConfig,
                      musikMood: e.target.value as VideoEditingConfig['musikMood'],
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 text-sm bg-[#070B14] text-slate-100"
                >
                  <option value="Petualangan Heroik">Petualangan Heroik</option>
                  <option value="Ceria Ramah Anak">Ceria Ramah Anak</option>
                  <option value="Futuristik Sains">Futuristik Sains</option>
                  <option value="Nusantara Hangat">Nusantara Hangat</option>
                  <option value="Nasyid Akustik Ramadhan">Nasyid Akustik Ramadhan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Catatan Subtitel &amp; Kredit Penutup
              </label>
              <textarea
                rows={2}
                value={videoConfig.catatanSubtitel}
                onChange={(e) => setVideoConfig({ ...videoConfig, catatanSubtitel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
              />
            </div>

            {/* Ramadhan Prayer Subtitle & Prompt Helper */}
            <div className="p-4 rounded-2xl bg-[#070B14]/85 border border-emerald-400/25 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-bold text-emerald-300">
                  Template Subtitel &amp; Prompt Doa Selama Ramadhan (Arab · Latin · Arti)
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const subText = `${selectedEditDoa.judul}\n${selectedEditDoa.arab}\n${selectedEditDoa.latin}\nArtinya: ${selectedEditDoa.arti}`;
                    setVideoConfig({ ...videoConfig, catatanSubtitel: subText });
                    try {
                      await navigator.clipboard.writeText(
                        `Buatkan timing subtitel & narasi ramah anak berdurasi ${totalDuration} detik untuk video "${selectedEditDoa.judul}" dengan teks Arab "${selectedEditDoa.arab}", bacaan Latin "${selectedEditDoa.latin}", dan artinya "${selectedEditDoa.arti}".`
                      );
                      setCopiedDoaSubtitle(true);
                      setTimeout(() => setCopiedDoaSubtitle(false), 1800);
                    } catch {
                      setCopiedDoaSubtitle(false);
                    }
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 cursor-pointer transition-colors"
                >
                  {copiedDoaSubtitle ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedDoaSubtitle ? 'Terpasang & Tersalin!' : 'Pakai ke Subtitel & Salin Prompt'}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RAMADHAN_DOA_PRESETS.map((doa: RamadhanDoaPreset) => {
                  const active = selectedEditDoaId === doa.id;
                  return (
                    <button
                      key={doa.id}
                      type="button"
                      onClick={() => setSelectedEditDoaId(doa.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {doa.judul}
                    </button>
                  );
                })}
              </div>
              <div className="p-3 rounded-xl bg-[#0F172A] border border-white/10 space-y-1">
                <div className="text-right font-semibold text-base text-amber-200 leading-loose" dir="rtl">
                  {selectedEditDoa.arab}
                </div>
                <div className="text-xs font-semibold text-emerald-300">{selectedEditDoa.latin}</div>
                <div className="text-xs text-slate-300">{selectedEditDoa.arti}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
            <h3 className="text-lg font-bold text-white">Cek Kualitas Videomu Sebelum Selesai</h3>
            <div className="space-y-3">
              {EXPORT_CHECKLIST_LABELS.map((label, i) => (
                <label
                  key={i}
                  className="min-h-[50px] flex items-start gap-3 p-3.5 rounded-xl bg-[#070B14]/75 border border-white/10 text-xs sm:text-sm text-slate-200 cursor-pointer hover:border-white/25 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(videoConfig.checklistEkspor[i])}
                    onChange={(e) => {
                      const next = [...videoConfig.checklistEkspor];
                      next[i] = e.target.checked;
                      setVideoConfig({ ...videoConfig, checklistEkspor: next });
                    }}
                    className="mt-0.5 w-5 h-5 rounded border-white/25 accent-amber-400 shrink-0"
                  />
                  <span className="leading-relaxed">{label}</span>
                </label>
              ))}
            </div>

            <div className="pt-2 space-y-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const next = { ...videoConfig, videoSelesai: true };
                  setVideoConfig(next);
                  saveProductionProgress('video_editing', next);
                }}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-emerald-300 disabled:opacity-60 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan & Tandai Video Selesai'}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSubTab('presentasi')}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 cursor-pointer transition-colors"
              >
                <span>Lanjut ke Presentasi Karya</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 07. PRESENTASI KARYA */}
      {activeSubTab === 'presentasi' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Presentation className="w-5 h-5 text-amber-400" />
              <span>Persiapan Presentasi Hari ke-2 (2 Menit)</span>
            </h3>

            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">Judul Presentasi Karya</label>
              <input
                type="text"
                value={presentasiConfig.judulPresentasi}
                onChange={(e) =>
                  setPresentasiConfig({ ...presentasiConfig, judulPresentasi: e.target.value })
                }
                className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-white text-sm font-semibold"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs sm:text-sm font-semibold text-slate-200">
                  Cerita Singkat Saat Presentasi di Depan Kelas
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setPresentasiConfig({
                      ...presentasiConfig,
                      skripPitch: `Assalamu'alaikum teman-teman! Kenalkan tokoh pahlawanku ${
                        character?.namaKarakter || 'Pahlawan Banyuwangi'
                      }. Di film pendek berjudul "${
                        storyboard?.judulCerita || 'Petualangan Kebaikan'
                      }", tokohku membawa pesan kebaikan menyambut bulan Ramadhan lewat kerja sama dan kejujuran.`,
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-semibold text-amber-300 hover:bg-white/15 cursor-pointer"
                >
                  Pakai Salam Pembuka Ramadhan
                </button>
              </div>
              <textarea
                rows={5}
                value={presentasiConfig.skripPitch}
                onChange={(e) =>
                  setPresentasiConfig({ ...presentasiConfig, skripPitch: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  const next = { ...presentasiConfig, siapPresentasi: true };
                  setPresentasiConfig(next);
                  saveProductionProgress('presentasi', undefined, next);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-sm font-semibold hover:bg-emerald-300 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan &amp; Tandai Siap Presentasi</span>
              </button>
              <button
                type="button"
                onClick={onGoEvaluation}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 cursor-pointer transition-colors"
              >
                <span>Lanjut ke Evaluasi Akhir</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4">
            <h4 className="text-base font-bold text-white">Ringkasan Portofolio Siswa</h4>
            <div className="space-y-3 text-sm">
              <div className="p-4 rounded-xl bg-[#070B14]/80 border border-white/10">
                <div className="text-xs text-slate-400">Kreator</div>
                <div className="font-semibold text-white mt-0.5">
                  {participant ? `${participant.nama} (${participant.participantId})` : 'Memuat sesi peserta...'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#070B14]/80 border border-white/10">
                <div className="text-xs text-slate-400">Tokoh 3D</div>
                <div className="font-semibold text-amber-300 mt-0.5">
                  {character ? `${character.namaKarakter} · ${character.imajinasi}` : 'Belum dibuat'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#070B14]/80 border border-white/10">
                <div className="text-xs text-slate-400">Cerita &amp; Durasi Video</div>
                <div className="font-semibold text-sky-300 mt-0.5 tabular-nums">
                  {storyboard ? `${storyboard.judulCerita} (${totalDuration} detik)` : 'Belum dibuat'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
