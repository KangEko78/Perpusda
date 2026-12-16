import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, UserCheck } from 'lucide-react';
import type { DiagnosisRecord, ExperienceSurvey, ParticipantRecord } from '../types/studio.ts';
import { PRETEST_QUESTIONS } from '../data/curriculum.ts';

interface DiagnosisSectionProps {
  participant: ParticipantRecord | null;
  existingDiagnosis: DiagnosisRecord | null;
  onSaved: (record: DiagnosisRecord, updatedParticipant?: ParticipantRecord) => void;
  onGoNext: () => void;
}

function getInitialName(participant: ParticipantRecord | null, existingDiagnosis: DiagnosisRecord | null): string {
  if (existingDiagnosis?.namaSiswa) return existingDiagnosis.namaSiswa;
  if (participant?.nama && !/^Peserta \d+$/i.test(participant.nama.trim())) return participant.nama;
  return '';
}

function getInitialSchool(participant: ParticipantRecord | null, existingDiagnosis: DiagnosisRecord | null): string {
  if (existingDiagnosis?.asalSekolah) return existingDiagnosis.asalSekolah;
  if (participant?.sekolah && participant.sekolah !== 'Holiday Learning Class Batch 2 · Banyuwangi') {
    return participant.sekolah;
  }
  return '';
}

export const DiagnosisSection: React.FC<DiagnosisSectionProps> = ({
  participant,
  existingDiagnosis,
  onSaved,
  onGoNext,
}) => {
  const [namaSiswa, setNamaSiswa] = useState<string>(() =>
    getInitialName(participant, existingDiagnosis)
  );
  const [asalSekolah, setAsalSekolah] = useState<string>(() =>
    getInitialSchool(participant, existingDiagnosis)
  );
  const [answers, setAnswers] = useState<(number | null)[]>(
    existingDiagnosis?.jawabanPengetahuan ?? Array(PRETEST_QUESTIONS.length).fill(null)
  );
  const [pengalaman, setPengalaman] = useState<ExperienceSurvey>(
    existingDiagnosis?.pengalaman ?? {
      pernahPakaiAI: 'Belum pernah',
      pengalamanDesain: 'Belum pernah',
      pengalamanVideo: 'Belum pernah',
    }
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [retakeMode, setRetakeMode] = useState(!existingDiagnosis);

  useEffect(() => {
    if (existingDiagnosis) {
      setNamaSiswa(getInitialName(participant, existingDiagnosis));
      setAsalSekolah(getInitialSchool(participant, existingDiagnosis));
    }
  }, [existingDiagnosis, participant]);

  const answeredCount = answers.filter((a) => a !== null).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!participant) {
      setErrorMsg('Sesi peserta belum siap. Muat ulang halaman sebentar.');
      return;
    }
    if (!namaSiswa.trim()) {
      setErrorMsg('Tuliskan nama lengkapmu terlebih dahulu sebelum mengirim kuis.');
      return;
    }
    if (!asalSekolah.trim()) {
      setErrorMsg('Tuliskan asal sekolahmu terlebih dahulu sebelum mengirim kuis.');
      return;
    }
    if (answers.some((a) => a === null)) {
      setErrorMsg(`Masih ada ${PRETEST_QUESTIONS.length - answeredCount} soal pengetahuan yang belum dipilih.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/diagnosis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant.participantId,
          namaSiswa: namaSiswa.trim(),
          asalSekolah: asalSekolah.trim(),
          jawabanPengetahuan: answers,
          pengalaman,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Gagal menyimpan hasil diagnosis.');
      } else {
        onSaved(json.diagnosis, json.participant);
        setRetakeMode(false);
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
              Langkah 01 · Cek Kemampuan Awal (Pretest)
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Kuis Awal AI, Desain &amp; Animasi
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-2xl leading-relaxed">
              Tenang saja, tidak ada nilai jelek di sini! Jawab 10 soal santai ini dan 3 pertanyaan
              pengalaman agar kakak pengajar tahu cara belajar yang paling seru untukmu.
            </p>
          </div>
          {existingDiagnosis && !retakeMode && (
            <button
              type="button"
              onClick={() => setRetakeMode(true)}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              Isi Ulang Kuis Awal
            </button>
          )}
        </div>
      </div>

      {/* Dashboard Hasil Diagnosis */}
      {existingDiagnosis && !retakeMode && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>Hasil Diagnosis Tersimpan</span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#070B14]/80 border border-white/10 space-y-1">
                <div className="text-xs text-slate-400">Identitas Peserta</div>
                <div className="text-base font-bold text-white">
                  {existingDiagnosis.namaSiswa || participant?.nama || '-'}
                </div>
                <div className="text-xs sm:text-sm text-sky-300">
                  {existingDiagnosis.asalSekolah || participant?.sekolah || '-'}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Skor Pengetahuan (10 Soal Inti)</div>
                <div className="text-4xl font-bold text-white mt-1 tabular-nums">
                  {existingDiagnosis.skorPengetahuan} / 100
                </div>
                <div className="text-sm font-semibold text-amber-300 mt-2">
                  Kategori: {existingDiagnosis.kategoriKemampuan}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2.5">
                <div className="text-xs sm:text-sm font-semibold text-slate-200">
                  Pengalaman Sebelumnya (Tidak memengaruhi nilaimu)
                </div>
                <div className="text-xs sm:text-sm text-slate-300 space-y-1.5">
                  <div>
                    <span className="text-slate-400">Memakai AI:</span>{' '}
                    <span className="font-semibold text-white">{existingDiagnosis.pengalaman.pernahPakaiAI}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Menggambar / Desain:</span>{' '}
                    <span className="font-semibold text-white">{existingDiagnosis.pengalaman.pengalamanDesain}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Mengedit Video:</span>{' '}
                    <span className="font-semibold text-white">{existingDiagnosis.pengalaman.pengalamanVideo}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onGoNext}
                className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <span>Lanjut ke Selfie to Superhero</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 bg-[#0F172A]/90 border border-white/10 rounded-2xl p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">Penguasaan per Topik</h3>
                <div className="mt-4 space-y-3">
                  {Object.entries(existingDiagnosis.skorPerTopik).map(([topik, pct]) => (
                    <div key={topik}>
                      <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                        <span>{topik}</span>
                        <span className="tabular-nums font-semibold text-white">{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 80 ? 'bg-emerald-400' : pct >= 50 ? 'bg-sky-400' : 'bg-amber-400'
                          }`}
                          style={{ width: `${Math.max(6, pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <h3 className="text-base font-bold text-white mb-2">Rekomendasi Belajar Otomatis</h3>
                <ul className="space-y-2">
                  {existingDiagnosis.rekomendasiBelajar.map((rec, i) => (
                    <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                      <span className="font-mono text-xs text-amber-300 font-semibold mt-1">
                        0{i + 1}.
                      </span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Questionnaire Form */}
      {retakeMode && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Manual Student Identity Card */}
          <div className="bg-[#0F172A]/90 border border-amber-400/30 rounded-3xl p-6 sm:p-8 space-y-4">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-400" />
                <span>Data Siswa (Diisi oleh Peserta)</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Tuliskan nama lengkap dan asal sekolahmu agar hasil kuis dan karyamu tercatat rapi.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="diagnosis-nama-siswa"
                  className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Nama Lengkap Siswa <span className="text-amber-300">*</span>
                </label>
                <input
                  id="diagnosis-nama-siswa"
                  type="text"
                  required
                  maxLength={80}
                  value={namaSiswa}
                  onChange={(e) => setNamaSiswa(e.target.value)}
                  placeholder="Contoh: Ahmad Naufal"
                  className="min-h-[46px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm sm:text-base"
                />
              </div>
              <div>
                <label
                  htmlFor="diagnosis-asal-sekolah"
                  className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Asal Sekolah <span className="text-amber-300">*</span>
                </label>
                <input
                  id="diagnosis-asal-sekolah"
                  type="text"
                  required
                  maxLength={120}
                  value={asalSekolah}
                  onChange={(e) => setAsalSekolah(e.target.value)}
                  placeholder="Contoh: SDN 1 Banyuwangi / SMPN 1 Banyuwangi"
                  className="min-h-[46px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm sm:text-base"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8">
            <div className="space-y-3 mb-6 pb-5 border-b border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-amber-400" />
                  <h3 className="text-lg sm:text-xl font-bold text-white">Bagian A: 10 Soal Cerita &amp; Pengetahuan</h3>
                </div>
                <span className="text-xs sm:text-sm font-semibold text-amber-300 tabular-nums">
                  Sudah dijawab {answeredCount} dari {PRETEST_QUESTIONS.length} soal
                </span>
              </div>
              <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden" aria-label="Progres soal terjawab">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all"
                  style={{ width: `${Math.round((answeredCount / PRETEST_QUESTIONS.length) * 100)}%` }}
                />
              </div>
            </div>

            <div className="space-y-6">
              {PRETEST_QUESTIONS.map((q, qIdx) => (
                <fieldset key={q.id} className="pb-6 border-b border-white/10 last:border-b-0 last:pb-0">
                  <div className="text-xs sm:text-sm font-medium text-sky-300 mb-1.5">
                    Soal {String(qIdx + 1).padStart(2, '0')} · {q.topik}
                  </div>
                  <legend className="text-base sm:text-lg font-semibold text-white mb-3.5 leading-snug">
                    {q.pertanyaan}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {q.pilihan.map((opt, optIdx) => {
                      const selected = answers[qIdx] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => {
                            const next = [...answers];
                            next[qIdx] = optIdx;
                            setAnswers(next);
                          }}
                          className={`min-h-[54px] p-4 rounded-2xl border text-left text-sm sm:text-base transition-colors cursor-pointer flex items-center gap-3 ${
                            selected
                              ? 'bg-amber-400/20 border-amber-400 text-white font-semibold'
                              : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5 hover:border-white/25'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                              selected ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>

          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-white">
                Bagian B: Ceritakan Pengalamanmu (Tidak Memengaruhi Nilai)
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Jawaban ini membantu kakak pemateri tahu apakah kamu baru mulai mencoba atau sudah terbiasa.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Pengalaman memakai AI (ChatGPT/Gemini)
                </label>
                <select
                  value={pengalaman.pernahPakaiAI}
                  onChange={(e) =>
                    setPengalaman({
                      ...pengalaman,
                      pernahPakaiAI: e.target.value as ExperienceSurvey['pernahPakaiAI'],
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-sm bg-[#070B14] text-slate-100"
                >
                  <option value="Belum pernah">Belum pernah</option>
                  <option value="Pernah 1–3 kali">Pernah 1–3 kali</option>
                  <option value="Sering mencoba">Sering mencoba</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Pengalaman Desain Grafis / Gambar
                </label>
                <select
                  value={pengalaman.pengalamanDesain}
                  onChange={(e) =>
                    setPengalaman({
                      ...pengalaman,
                      pengalamanDesain: e.target.value as ExperienceSurvey['pengalamanDesain'],
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-sm bg-[#070B14] text-slate-100"
                >
                  <option value="Belum pernah">Belum pernah</option>
                  <option value="Menggambar manual/Canva dasar">Menggambar manual/Canva dasar</option>
                  <option value="Sudah sering desain digital">Sudah sering desain digital</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Pengalaman Video Editing
                </label>
                <select
                  value={pengalaman.pengalamanVideo}
                  onChange={(e) =>
                    setPengalaman({
                      ...pengalaman,
                      pengalamanVideo: e.target.value as ExperienceSurvey['pengalamanVideo'],
                    })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-white/15 text-sm bg-[#070B14] text-slate-100"
                >
                  <option value="Belum pernah">Belum pernah</option>
                  <option value="Pernah potong video di HP">Pernah potong video di HP</option>
                  <option value="Sudah terbiasa edit video">Sudah terbiasa edit video</option>
                </select>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !participant}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Menghitung & Menyimpan...' : 'Lihat Hasil & Rekomendasi Belajarku'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
