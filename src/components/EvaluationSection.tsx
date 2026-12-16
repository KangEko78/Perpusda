import React, { useState } from 'react';
import { Award, CheckCircle2, TrendingUp } from 'lucide-react';
import type { DiagnosisRecord, FinalEvaluationRecord, ParticipantRecord } from '../types/studio.ts';
import { POSTTEST_QUESTIONS } from '../data/curriculum.ts';

interface EvaluationSectionProps {
  participant: ParticipantRecord | null;
  diagnosis: DiagnosisRecord | null;
  existingEvaluation: FinalEvaluationRecord | null;
  onSaved: (record: FinalEvaluationRecord) => void;
}

export const EvaluationSection: React.FC<EvaluationSectionProps> = ({
  participant,
  diagnosis,
  existingEvaluation,
  onSaved,
}) => {
  const [answers, setAnswers] = useState<(number | null)[]>(
    existingEvaluation?.jawabanPosttest ?? Array(POSTTEST_QUESTIONS.length).fill(null)
  );
  const [refleksiMenarik, setRefleksiMenarik] = useState(existingEvaluation?.refleksiMenarik || '');
  const [refleksiTantangan, setRefleksiTantangan] = useState(existingEvaluation?.refleksiTantangan || '');
  const [refleksiRencana, setRefleksiRencana] = useState(existingEvaluation?.refleksiRencana || '');
  const [retakeMode, setRetakeMode] = useState(!existingEvaluation);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const answeredCount = answers.filter((a) => a !== null).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!participant) {
      setErrorMsg('Sesi peserta sedang disiapkan. Tunggu sebentar lalu coba lagi.');
      return;
    }
    if (answers.some((a) => a === null)) {
      setErrorMsg(`Lengkapi semua 10 soal posttest (tersisa ${POSTTEST_QUESTIONS.length - answeredCount} soal).`);
      return;
    }
    if (!refleksiMenarik.trim() || !refleksiRencana.trim()) {
      setErrorMsg('Isi refleksi belajarmu sebelum mengirim evaluasi akhir.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId: participant.participantId,
          jawabanPosttest: answers,
          refleksiMenarik: refleksiMenarik.trim(),
          refleksiTantangan: refleksiTantangan.trim(),
          refleksiRencana: refleksiRencana.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Gagal menyimpan evaluasi akhir.');
      } else {
        onSaved(json.evaluation);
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
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
            Langkah 08 · Kuis Akhir &amp; Cerita Pengalaman Belajar
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Kuis Akhir (Posttest) &amp; Refleksi Siswa
          </h2>
          <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-2xl leading-relaxed">
            Hebat, kamu sudah sampai langkah terakhir! Ayo kerjakan 10 soal akhir ini dan lihat
            seberapa banyak pengetahuanmu bertambah sejak hari pertama.
          </p>
        </div>
        {existingEvaluation && !retakeMode && (
          <button
            type="button"
            onClick={() => setRetakeMode(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white hover:bg-white/10 cursor-pointer transition-colors"
          >
            Perbarui Posttest &amp; Refleksi
          </button>
        )}
      </div>

      {/* Comparison Dashboard */}
      {existingEvaluation && !retakeMode && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              <span>Evaluasi Akhir Tercatat</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#070B14]/80 border border-white/10">
                <div className="text-xs text-slate-400">Skor Awal (Pretest)</div>
                <div className="text-3xl font-bold text-slate-100 mt-1 tabular-nums">
                  {existingEvaluation.skorPretest}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-sky-500/15 border border-sky-400/30">
                <div className="text-xs text-sky-300 font-medium">Skor Akhir (Posttest)</div>
                <div className="text-3xl font-bold text-white mt-1 tabular-nums">
                  {existingEvaluation.skorPosttest}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <span>Peningkatan Skor</span>
              </div>
              <span className="text-xl font-bold text-emerald-300 tabular-nums">
                {existingEvaluation.peningkatanSkor >= 0
                  ? `+${existingEvaluation.peningkatanSkor}`
                  : existingEvaluation.peningkatanSkor}{' '}
                poin
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span>Perbandingan Awal vs Akhir &amp; Refleksi</span>
            </h3>

            {/* Visual Comparison Bars */}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                  <span>Diagnosis Awal (Pretest)</span>
                  <span className="tabular-nums font-semibold text-slate-200">{existingEvaluation.skorPretest}%</span>
                </div>
                <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-400 rounded-full transition-all"
                    style={{ width: `${Math.max(4, existingEvaluation.skorPretest)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium text-amber-300 mb-1.5">
                  <span>Evaluasi Akhir (Posttest)</span>
                  <span className="tabular-nums font-semibold text-amber-300">{existingEvaluation.skorPosttest}%</span>
                </div>
                <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all"
                    style={{ width: `${Math.max(4, existingEvaluation.skorPosttest)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3 text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-400">Hal Paling Menarik</div>
                <p className="text-slate-100 mt-0.5 leading-relaxed">{existingEvaluation.refleksiMenarik}</p>
              </div>
              {existingEvaluation.refleksiTantangan && (
                <div>
                  <div className="text-xs font-semibold text-slate-400">Tantangan yang Berhasil Diatasi</div>
                  <p className="text-slate-100 mt-0.5 leading-relaxed">{existingEvaluation.refleksiTantangan}</p>
                </div>
              )}
              <div>
                <div className="text-xs font-semibold text-slate-400">Rencana Karya Berikutnya</div>
                <p className="text-slate-100 mt-0.5 leading-relaxed">{existingEvaluation.refleksiRencana}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Posttest Form */}
      {retakeMode && (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-3 pb-5 border-b border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg sm:text-xl font-bold text-white">10 Soal Kuis Akhir</h3>
                <span className="text-xs sm:text-sm font-semibold text-amber-300 tabular-nums">
                  Sudah dijawab {answeredCount} dari {POSTTEST_QUESTIONS.length} soal
                  {diagnosis ? ` · Nilai Awal: ${diagnosis.skorPengetahuan}` : ''}
                </span>
              </div>
              <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden" aria-label="Progres soal akhir">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all"
                  style={{ width: `${Math.round((answeredCount / POSTTEST_QUESTIONS.length) * 100)}%` }}
                />
              </div>
            </div>

            {POSTTEST_QUESTIONS.map((q, qIdx) => (
              <fieldset key={q.id} className="pb-6 border-b border-white/10 last:border-b-0 last:pb-0">
                <div className="text-xs sm:text-sm font-medium text-amber-300 mb-1.5">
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
                            : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5 hover:border-white/25 hover:text-white'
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

          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4">
            <h3 className="text-lg font-bold text-white">Refleksi Siswa</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Apa bagian paling seru selama pelatihan?
                </label>
                <textarea
                  rows={3}
                  value={refleksiMenarik}
                  onChange={(e) => setRefleksiMenarik(e.target.value)}
                  placeholder="Contoh: Membuat karakter pahlawan 3D dan menghidupkannya..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 placeholder:text-slate-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Tantangan apa yang sempat kamu temui?
                </label>
                <textarea
                  rows={3}
                  value={refleksiTantangan}
                  onChange={(e) => setRefleksiTantangan(e.target.value)}
                  placeholder="Contoh: Menjaga warna kostum karakter tetap konsisten..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 placeholder:text-slate-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Karya animasi apa yang ingin kamu buat setelah ini?
                </label>
                <textarea
                  rows={3}
                  value={refleksiRencana}
                  onChange={(e) => setRefleksiRencana(e.target.value)}
                  placeholder="Contoh: Cerita rakyat Banyuwangi versi animasi pendek..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 placeholder:text-slate-500 text-sm"
                />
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
              className="min-h-[48px] px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {submitting ? 'Menyimpan Evaluasi...' : 'Kirim Kuis Akhir & Refleksiku'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
