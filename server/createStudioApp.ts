import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  CharacterImagination,
  CharacterRecord,
  DiagnosisRecord,
  FinalEvaluationRecord,
  GradeLevel,
  LearningProgressRecord,
  LearningStageId,
  ParticipantRecord,
  SpeakerId,
  StoryboardRecord,
  StoryboardScene,
  StudioDatabase,
} from '../src/types/studio.ts';
import { AVATAR_PRESETS, POSTTEST_QUESTIONS, PRETEST_QUESTIONS } from '../src/data/curriculum.ts';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp/hlc2-data' : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'studio-db.json');
const BUNDLED_SEED_FILE = path.resolve(process.cwd(), 'data', 'studio-db.json');

const EXISTING_ROSTER_GRADES: GradeLevel[] = ['5', '6', '7', '8', '9'];

function buildInitialParticipants(): ParticipantRecord[] {
  const now = '2026-12-30T08:00:00.000Z';
  return Array.from({ length: 25 }, (_, index) => {
    const num = index + 1;
    const participantId = `HLC2-${String(num).padStart(3, '0')}`;
    const kelas = EXISTING_ROSTER_GRADES[index % EXISTING_ROSTER_GRADES.length];
    return {
      participantId,
      nama: `Peserta ${String(num).padStart(2, '0')}`,
      kelas,
      sekolah: 'Holiday Learning Class Batch 2 · Banyuwangi',
      modePrivasi: 'avatar_tanpa_foto',
      persetujuanWali: true,
      namaWali: 'Data Peserta Terdaftar',
      waktuDaftar: now,
    };
  });
}

function getDefaultProgress(participantId: string): LearningProgressRecord {
  return {
    participantId,
    materiSelesai: [],
    skorKuisMateri: {},
    tahapSelesai: [],
    videoConfig: {
      durasiDetik: [5, 5, 5, 6, 5],
      transisi: 'Crossfade Sinematik',
      musikMood: 'Petualangan Heroik',
      catatanSubtitel: 'Subtitel ramah anak jelas terbaca di bagian bawah layar.',
      checklistEkspor: [false, false, false, false],
      videoSelesai: false,
    },
    presentasiConfig: {
      judulPresentasi: '',
      skripPitch: '',
      siapPresentasi: false,
    },
    sumarliMoralValue: '',
    sumarliFlipbookLink: '',
    waktuUpdate: new Date().toISOString(),
  };
}

function ensureDbFile(): StudioDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    if (IS_VERCEL && fs.existsSync(BUNDLED_SEED_FILE)) {
      try {
        fs.copyFileSync(BUNDLED_SEED_FILE, DB_FILE);
      } catch {
        // Fallback to creating fresh database below
      }
    }
  }
  if (!fs.existsSync(DB_FILE)) {
    const initialParticipants = buildInitialParticipants();
    const initial: StudioDatabase = {
      PESERTA: initialParticipants,
      DIAGNOSIS_AWAL: [],
      KARAKTER_AI: [],
      STORYBOARD: [],
      PROGRES_BELAJAR: initialParticipants.map((p) => getDefaultProgress(p.participantId)),
      EVALUASI_AKHIR: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StudioDatabase>;
    const existingPeserta = Array.isArray(parsed.PESERTA)
      ? parsed.PESERTA
      : buildInitialParticipants();
    return {
      PESERTA: existingPeserta,
      DIAGNOSIS_AWAL: Array.isArray(parsed.DIAGNOSIS_AWAL) ? parsed.DIAGNOSIS_AWAL : [],
      KARAKTER_AI: Array.isArray(parsed.KARAKTER_AI) ? parsed.KARAKTER_AI : [],
      STORYBOARD: Array.isArray(parsed.STORYBOARD) ? parsed.STORYBOARD : [],
      PROGRES_BELAJAR: Array.isArray(parsed.PROGRES_BELAJAR) ? parsed.PROGRES_BELAJAR : [],
      EVALUASI_AKHIR: Array.isArray(parsed.EVALUASI_AKHIR) ? parsed.EVALUASI_AKHIR : [],
    };
  } catch {
    const initialParticipants = buildInitialParticipants();
    return {
      PESERTA: initialParticipants,
      DIAGNOSIS_AWAL: [],
      KARAKTER_AI: [],
      STORYBOARD: [],
      PROGRES_BELAJAR: initialParticipants.map((p) => getDefaultProgress(p.participantId)),
      EVALUASI_AKHIR: [],
    };
  }
}

function saveDb(db: StudioDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
  const fallbackModel = 'gemini-2.5-flash';
  try {
    return await ai.models.generateContent({
      ...params,
      model: primaryModel,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const shouldFallback =
      primaryModel !== fallbackModel &&
      /not found|404|not supported|unknown model/i.test(msg);
    if (!shouldFallback) throw err;
    return await ai.models.generateContent({
      ...params,
      model: fallbackModel,
    });
  }
}

function getValidatedAppsScriptUrl(overrideUrl?: string): string | null {
  const candidate = (overrideUrl !== undefined ? overrideUrl : process.env.APPS_SCRIPT_WEBHOOK_URL)?.trim();
  if (!candidate) return null;
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'script.google.com' ||
      !parsed.pathname.startsWith('/macros/s/')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (raw !== null && typeof raw === 'object') return raw as T;
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeGrade(raw: unknown): GradeLevel {
  const match = /[5-9]/.exec(String(raw ?? '').trim());
  return (match?.[0] as GradeLevel) || '7';
}

function toBool(raw: unknown, fallback = false): boolean {
  if (typeof raw === 'boolean') return raw;
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return fallback;
  return s === 'true' || s === 'ya' || s === 'yes' || s === '1' || s === 'sudah';
}

function pickField(obj: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(obj);
  for (const key of candidates) {
    const exact = entries.find(([k]) => k.trim().toLowerCase() === key);
    if (exact && String(exact[1] ?? '').trim() !== '') return String(exact[1]).trim();
  }
  for (const key of candidates) {
    const partial = entries.find(([k]) => k.trim().toLowerCase().includes(key));
    if (partial && String(partial[1] ?? '').trim() !== '') return String(partial[1]).trim();
  }
  return '';
}

let hydratedOnceInProcess = false;

async function hydrateFromAppsScript(
  forceRefresh = false,
  overrideUrl?: string
): Promise<StudioDatabase | null> {
  const scriptUrl = getValidatedAppsScriptUrl(overrideUrl);
  if (!scriptUrl) return null;
  if (!forceRefresh && hydratedOnceInProcess) return null;

  try {
    const targetUrl = new URL(scriptUrl);
    targetUrl.searchParams.set('action', 'dashboard');

    const res = await fetch(targetUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      peserta?: Array<Record<string, unknown>>;
      diagnosis?: Array<Record<string, unknown>>;
      karakter?: Array<Record<string, unknown>>;
      storyboard?: Array<Record<string, unknown>>;
      progres?: Array<Record<string, unknown>>;
      evaluasi?: Array<Record<string, unknown>>;
    };

    const current = ensureDbFile();

    const parsedPeserta: ParticipantRecord[] = Array.isArray(json.peserta)
      ? json.peserta
          .map((row, idx): ParticipantRecord | null => {
            const nama = pickField(row, ['nama lengkap', 'nama siswa', 'nama peserta', 'nama', 'name']);
            const participantId =
              pickField(row, ['participantid', 'id peserta', 'id_peserta', 'kode', 'id']) ||
              (nama ? `HLC2-${String(idx + 1).padStart(3, '0')}` : '');
            if (!participantId) return null;
            return {
              participantId,
              nama: nama || `Peserta ${String(idx + 1).padStart(2, '0')}`,
              kelas: normalizeGrade(pickField(row, ['kelas', 'grade', 'tingkat'])),
              sekolah:
                pickField(row, ['asal sekolah', 'sekolah', 'school', 'instansi']) ||
                'Holiday Learning Class Batch 2 · Banyuwangi',
              modePrivasi:
                pickField(row, ['modeprivasi', 'privasi']) === 'selfie_dengan_izin'
                  ? 'selfie_dengan_izin'
                  : 'avatar_tanpa_foto',
              persetujuanWali: toBool(row.persetujuanWali, true),
              namaWali: pickField(row, ['namawali', 'nama wali', 'wali']) || 'Data Peserta Google Sheets',
              waktuDaftar: pickField(row, ['waktudaftar', 'waktu daftar']) || new Date().toISOString(),
            };
          })
          .filter((p): p is ParticipantRecord => Boolean(p))
      : [];

    const peserta = parsedPeserta.length > 0 ? parsedPeserta : current.PESERTA;
    const pesertaMap = new Map(peserta.map((p) => [p.participantId, p]));

    const diagnosis: DiagnosisRecord[] = Array.isArray(json.diagnosis)
      ? json.diagnosis
          .filter((r) => String(r.participantId ?? '').trim())
          .map((r) => {
            const pid = String(r.participantId).trim();
            const linked = pesertaMap.get(pid);
            const kat = String(r.kategoriKemampuan ?? '');
            const kategoriKemampuan: DiagnosisRecord['kategoriKemampuan'] =
              kat === 'Animator Muda Siap Produksi' ||
              kat === 'Kreator Berkembang' ||
              kat === 'Pemula Eksploratif'
                ? kat
                : 'Kreator Berkembang';
            return {
              participantId: pid,
              namaSiswa: String(r.namaSiswa ?? '').trim() || linked?.nama,
              asalSekolah: String(r.asalSekolah ?? '').trim() || linked?.sekolah,
              jawabanPengetahuan: safeJsonParse<number[]>(r.jawabanJson, []),
              skorPengetahuan: Number(r.skorPengetahuan || 0),
              skorPerTopik: {},
              pengalaman: {
                pernahPakaiAI:
                  (String(r.pengalamanAI ?? '') as DiagnosisRecord['pengalaman']['pernahPakaiAI']) ||
                  'Belum pernah',
                pengalamanDesain:
                  (String(r.pengalamanDesain ?? '') as DiagnosisRecord['pengalaman']['pengalamanDesain']) ||
                  'Belum pernah',
                pengalamanVideo:
                  (String(r.pengalamanVideo ?? '') as DiagnosisRecord['pengalaman']['pengalamanVideo']) ||
                  'Belum pernah',
              },
              kategoriKemampuan,
              rekomendasiBelajar: safeJsonParse<string[]>(r.rekomendasiBelajar, []),
              waktuSubmit: String(r.waktuSubmit ?? '') || new Date().toISOString(),
            };
          })
      : current.DIAGNOSIS_AWAL;

    const karakter: CharacterRecord[] = Array.isArray(json.karakter)
      ? json.karakter
          .filter((r) => String(r.participantId ?? '').trim() && String(r.namaKarakter ?? '').trim())
          .map((r) => ({
            characterId: String(r.characterId ?? '') || `CHR-${String(r.participantId).trim()}`,
            participantId: String(r.participantId).trim(),
            namaKarakter: String(r.namaKarakter).trim(),
            imajinasi: (String(r.imajinasi ?? 'Superhero') as CharacterImagination) || 'Superhero',
            modeInput: r.modeInput === 'selfie_consent' ? 'selfie_consent' : 'avatar_alternatif',
            avatarDasarId: String(r.avatarDasarId ?? ''),
            persetujuanWali: toBool(r.persetujuanWali, true),
            kekuatanUtama: String(r.kekuatanUtama ?? ''),
            deskripsiVisual: String(r.deskripsiVisual ?? ''),
            detailKostum: String(r.detailKostum ?? ''),
            paletWarna: safeJsonParse<string[]>(r.paletWarna, ['#0284C7', '#F59E0B', '#0F172A']),
            kutipanKarakter: '',
            propertiAndalan: String(r.propertiAndalan ?? ''),
            promptKonsistensi: String(r.promptKonsistensi ?? ''),
            previewImageUrl: '',
            waktuSimpan: String(r.waktuSimpan ?? '') || new Date().toISOString(),
          }))
      : current.KARAKTER_AI;

    const storyboard: StoryboardRecord[] = Array.isArray(json.storyboard)
      ? json.storyboard
          .filter((r) => String(r.participantId ?? '').trim() && String(r.judulCerita ?? '').trim())
          .map((r) => ({
            storyboardId: String(r.storyboardId ?? '') || `STB-${String(r.participantId).trim()}`,
            participantId: String(r.participantId).trim(),
            characterId: String(r.characterId ?? ''),
            judulCerita: String(r.judulCerita).trim(),
            latarCerita: String(r.latarCerita ?? ''),
            ringkasanKonsistensi: String(r.ringkasanKonsistensi ?? ''),
            scenes: safeJsonParse<StoryboardScene[]>(r.scenesJson, []),
            waktuSimpan: String(r.waktuSimpan ?? '') || new Date().toISOString(),
          }))
      : current.STORYBOARD;

    const progresMap = new Map(peserta.map((p) => [p.participantId, getDefaultProgress(p.participantId)]));
    if (Array.isArray(json.progres)) {
      json.progres.forEach((r) => {
        const pid = String(r.participantId ?? '').trim();
        if (!pid) return;
        const base = progresMap.get(pid) || getDefaultProgress(pid);
        progresMap.set(pid, {
          ...base,
          materiSelesai: safeJsonParse<SpeakerId[]>(r.materiSelesaiJson, []),
          skorKuisMateri: safeJsonParse<Record<string, number>>(r.skorKuisJson, {}),
          tahapSelesai: safeJsonParse<LearningStageId[]>(r.tahapSelesaiJson, []),
          videoConfig: {
            ...base.videoConfig,
            videoSelesai: toBool(r.videoSelesai, false),
          },
          presentasiConfig: {
            ...base.presentasiConfig,
            siapPresentasi: toBool(r.presentasiSiap, false),
          },
          sumarliMoralValue: sanitizeText(r.sumarliMoralValue, 400),
          sumarliFlipbookLink: sanitizeHttpUrl(r.sumarliFlipbookLink),
          waktuUpdate: String(r.waktuUpdate ?? '') || new Date().toISOString(),
        });
      });
    }

    const evaluasi: FinalEvaluationRecord[] = Array.isArray(json.evaluasi)
      ? json.evaluasi
          .filter((r) => String(r.participantId ?? '').trim())
          .map((r) => ({
            participantId: String(r.participantId).trim(),
            jawabanPosttest: [],
            skorPosttest: Number(r.skorPosttest || 0),
            skorPretest: Number(r.skorPretest || 0),
            peningkatanSkor: Number(r.peningkatanSkor || 0),
            refleksiMenarik: String(r.refleksiMenarik ?? ''),
            refleksiTantangan: String(r.refleksiTantangan ?? ''),
            refleksiRencana: String(r.refleksiRencana ?? ''),
            waktuSubmit: String(r.waktuSubmit ?? '') || new Date().toISOString(),
          }))
      : current.EVALUASI_AKHIR;

    const hydrated: StudioDatabase = {
      PESERTA: peserta,
      DIAGNOSIS_AWAL: diagnosis,
      KARAKTER_AI: karakter,
      STORYBOARD: storyboard,
      PROGRES_BELAJAR: Array.from(progresMap.values()),
      EVALUASI_AKHIR: evaluasi,
    };

    saveDb(hydrated);
    hydratedOnceInProcess = true;
    return hydrated;
  } catch (err) {
    console.warn(
      'Apps Script state hydration fallback to cache:',
      err instanceof Error ? err.message : 'error'
    );
    return null;
  }
}

interface WebhookSyncStatus {
  configured: boolean;
  ok: boolean;
  result?: Record<string, unknown>;
  error?: string;
}

async function syncToAppsScriptWebhook(
  action: string,
  data: unknown,
  overrideUrl?: string
): Promise<WebhookSyncStatus> {
  const scriptUrl = getValidatedAppsScriptUrl(overrideUrl);
  if (!scriptUrl) {
    return { configured: false, ok: false };
  }
  try {
    const res = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      body: JSON.stringify({ action, data }),
      signal: AbortSignal.timeout(8000),
    });
    const text = await res.text().catch(() => '');
    let parsed: Record<string, unknown> | undefined;
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : undefined;
    } catch {
      parsed = undefined;
    }
    if (!res.ok) {
      return {
        configured: true,
        ok: false,
        result: parsed,
        error: `Apps Script HTTP ${res.status}`,
      };
    }
    if (parsed && parsed.ok === false) {
      return {
        configured: true,
        ok: false,
        result: parsed,
        error: typeof parsed.error === 'string' ? parsed.error : 'Apps Script mengembalikan gagal.',
      };
    }
    return {
      configured: true,
      ok: true,
      result: parsed,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'error';
    console.warn('Optional Apps Script sync skipped:', msg);
    return { configured: true, ok: false, error: msg };
  }
}

function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeHttpUrl(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, maxLen);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function createStudioApp() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      runtime: IS_VERCEL ? 'vercel' : 'node',
      backend: getValidatedAppsScriptUrl() ? 'google_sheets_apps_script' : 'local_json_cache',
    });
  });

  // 1. State bootstrap (hydrates from Google Sheets Apps Script if configured)
  app.get('/api/studio/state', async (_req, res) => {
    const hydrated = await hydrateFromAppsScript(true);
    const db = hydrated || ensureDbFile();
    res.json({
      ok: true,
      db,
      backend: hydrated ? 'google_sheets' : 'cache',
    });
  });

  // 1a. Direct Google Apps Script Web App connection status (tanpa login / tanpa OAuth)
  app.get('/api/apps-script/status', (_req, res) => {
    const configured = Boolean(getValidatedAppsScriptUrl());
    res.json({
      ok: true,
      configured,
      source: configured ? 'env' : 'none',
    });
  });

  // 1a-pull. Muat data langsung dari Google Apps Script doGet?action=dashboard
  app.post('/api/apps-script/pull', async (req, res) => {
    const manualUrl = typeof req.body?.scriptUrl === 'string' ? req.body.scriptUrl.trim() : '';
    const targetUrl = getValidatedAppsScriptUrl(manualUrl || undefined);
    if (!targetUrl) {
      res.status(400).json({
        ok: false,
        error:
          'URL Google Apps Script belum valid. Pastikan diawali https://script.google.com/macros/s/ dan diakhiri /exec.',
      });
      return;
    }

    try {
      const urlObj = new URL(targetUrl);
      urlObj.searchParams.set('action', 'dashboard');
      const remoteRes = await fetch(urlObj.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(12000),
      });
      const contentType = remoteRes.headers.get('content-type') || '';
      if (!remoteRes.ok) {
        res.status(502).json({
          ok: false,
          error: `Google Apps Script mengembalikan HTTP ${remoteRes.status}. Pastikan deployment berstatus "Who has access: Anyone".`,
        });
        return;
      }
      if (contentType.includes('text/html')) {
        res.status(502).json({
          ok: false,
          error:
            'Google Apps Script meminta akses login (halaman HTML). Atur deployment Web App ke "Execute as: Me" dan "Who has access: Anyone", lalu deploy ulang.',
        });
        return;
      }

      const hydrated = await hydrateFromAppsScript(true, targetUrl);
      if (!hydrated) {
        res.status(502).json({
          ok: false,
          error:
            'Data belum terbaca dari Apps Script. Pastikan fungsi doGet(e) pada Code.gs mendukung ?action=dashboard dan mengembalikan JSON.',
        });
        return;
      }

      res.json({
        ok: true,
        db: hydrated,
        counts: {
          peserta: hydrated.PESERTA.length,
          diagnosis: hydrated.DIAGNOSIS_AWAL.length,
          karakter: hydrated.KARAKTER_AI.length,
          storyboard: hydrated.STORYBOARD.length,
          progres: hydrated.PROGRES_BELAJAR.length,
          evaluasi: hydrated.EVALUASI_AKHIR.length,
        },
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? `Gagal menghubungi Apps Script: ${err.message}` : 'Gagal menghubungi Apps Script.',
      });
    }
  });

  // 1a-push. Kirim seluruh 6 tabel langsung ke Google Apps Script doPost (tanpa login / tanpa OAuth)
  app.post('/api/apps-script/push', async (req, res) => {
    const manualUrl = typeof req.body?.scriptUrl === 'string' ? req.body.scriptUrl.trim() : '';
    const targetUrl = getValidatedAppsScriptUrl(manualUrl || undefined);
    if (!targetUrl) {
      res.status(400).json({
        ok: false,
        error:
          'URL Google Apps Script belum valid. Pastikan diawali https://script.google.com/macros/s/ dan diakhiri /exec.',
      });
      return;
    }

    const db = ensureDbFile();
    const bulkResult = await syncToAppsScriptWebhook('syncAll', db, targetUrl);
    if (bulkResult.ok) {
      const totalRows =
        db.PESERTA.length +
        db.DIAGNOSIS_AWAL.length +
        db.KARAKTER_AI.length +
        db.STORYBOARD.length +
        db.PROGRES_BELAJAR.length +
        db.EVALUASI_AKHIR.length;
      res.json({
        ok: true,
        mode: 'syncAll',
        updatedRowsTotal:
          typeof bulkResult.result?.updatedRowsTotal === 'number'
            ? bulkResult.result.updatedRowsTotal
            : totalRows,
      });
      return;
    }

    // Kompatibilitas dengan Code.gs versi lama yang belum punya action syncAll
    const isUnknownAction = Boolean(bulkResult.error && bulkResult.error.includes('Action tidak dikenal'));
    if (!isUnknownAction) {
      res.status(502).json({
        ok: false,
        error:
          bulkResult.error ||
          'Gagal mengirim data ke Google Apps Script. Pastikan Web App di-deploy dengan "Execute as: Me" dan "Who has access: Anyone".',
      });
      return;
    }

    let sentCount = 0;
    const tasks: Array<{ action: string; data: unknown }> = [
      ...db.DIAGNOSIS_AWAL.map((data) => ({ action: 'saveDiagnosis', data })),
      ...db.KARAKTER_AI.map((data) => ({ action: 'saveCharacter', data })),
      ...db.STORYBOARD.map((data) => ({ action: 'saveStoryboard', data })),
      ...db.PROGRES_BELAJAR.map((data) => ({ action: 'saveProgress', data })),
      ...db.EVALUASI_AKHIR.map((data) => ({ action: 'saveEvaluation', data })),
    ];
    for (const task of tasks) {
      const r = await syncToAppsScriptWebhook(task.action, task.data, targetUrl);
      if (r.ok) sentCount += 1;
    }
    res.json({
      ok: true,
      mode: 'legacy_per_record',
      updatedRowsTotal: sentCount,
      note: 'Terkirim lewat mode kompatibilitas. Perbarui Code.gs untuk sinkronisasi 1x klik lebih cepat.',
    });
  });

  // 1b. Merge imported records from connected Google Sheets
  app.post('/api/studio/import-sheets', (req, res) => {
    const incoming = req.body?.importedDb as Partial<StudioDatabase> | undefined;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ ok: false, error: 'Payload data Google Sheets tidak valid.' });
      return;
    }

    const db = ensureDbFile();

    if (Array.isArray(incoming.PESERTA) && incoming.PESERTA.length > 0) {
      const sanitizedPeserta: ParticipantRecord[] = incoming.PESERTA
        .filter((p) => p && typeof p.participantId === 'string' && p.participantId.trim())
        .slice(0, 200)
        .map((p) => ({
          participantId: sanitizeText(p.participantId, 24),
          nama: sanitizeText(p.nama, 80) || sanitizeText(p.participantId, 24),
          kelas: (['5', '6', '7', '8', '9'].includes(String(p.kelas)) ? String(p.kelas) : '7') as GradeLevel,
          sekolah: sanitizeText(p.sekolah, 120) || 'Holiday Learning Class Batch 2 · Banyuwangi',
          modePrivasi: p.modePrivasi === 'selfie_dengan_izin' ? 'selfie_dengan_izin' : 'avatar_tanpa_foto',
          persetujuanWali: Boolean(p.persetujuanWali),
          namaWali: sanitizeText(p.namaWali, 80) || 'Data Peserta Google Sheets',
          waktuDaftar: sanitizeText(p.waktuDaftar, 48) || new Date().toISOString(),
        }));

      if (sanitizedPeserta.length > 0) {
        db.PESERTA = sanitizedPeserta;
        sanitizedPeserta.forEach((p) => {
          if (!db.PROGRES_BELAJAR.some((pr) => pr.participantId === p.participantId)) {
            db.PROGRES_BELAJAR.push(getDefaultProgress(p.participantId));
          }
        });
      }
    }

    if (Array.isArray(incoming.DIAGNOSIS_AWAL) && incoming.DIAGNOSIS_AWAL.length > 0) {
      incoming.DIAGNOSIS_AWAL.forEach((rec) => {
        const pid = sanitizeText(rec?.participantId, 24);
        if (!pid) return;
        const linked = db.PESERTA.find((p) => p.participantId === pid);
        const merged: DiagnosisRecord = {
          participantId: pid,
          namaSiswa: sanitizeText(rec.namaSiswa, 80) || linked?.nama,
          asalSekolah: sanitizeText(rec.asalSekolah, 120) || linked?.sekolah,
          jawabanPengetahuan: Array.isArray(rec.jawabanPengetahuan)
            ? rec.jawabanPengetahuan.map((n) => Number(n))
            : [],
          skorPengetahuan: Number(rec.skorPengetahuan || 0),
          skorPerTopik: rec.skorPerTopik && typeof rec.skorPerTopik === 'object' ? rec.skorPerTopik : {},
          pengalaman: {
            pernahPakaiAI: rec.pengalaman?.pernahPakaiAI || 'Belum pernah',
            pengalamanDesain: rec.pengalaman?.pengalamanDesain || 'Belum pernah',
            pengalamanVideo: rec.pengalaman?.pengalamanVideo || 'Belum pernah',
          },
          kategoriKemampuan: rec.kategoriKemampuan || 'Kreator Berkembang',
          rekomendasiBelajar: Array.isArray(rec.rekomendasiBelajar)
            ? rec.rekomendasiBelajar.map((r) => sanitizeText(r, 200))
            : [],
          waktuSubmit: sanitizeText(rec.waktuSubmit, 48) || new Date().toISOString(),
        };
        const idx = db.DIAGNOSIS_AWAL.findIndex((d) => d.participantId === pid);
        if (idx >= 0) db.DIAGNOSIS_AWAL[idx] = merged;
        else db.DIAGNOSIS_AWAL.push(merged);
      });
    }

    if (Array.isArray(incoming.KARAKTER_AI) && incoming.KARAKTER_AI.length > 0) {
      incoming.KARAKTER_AI.forEach((rec) => {
        const pid = sanitizeText(rec?.participantId, 24);
        if (!pid || !rec?.namaKarakter) return;
        const merged: CharacterRecord = {
          characterId: sanitizeText(rec.characterId, 48) || `CHR-${pid}`,
          participantId: pid,
          namaKarakter: sanitizeText(rec.namaKarakter, 80),
          imajinasi: (rec.imajinasi || 'Superhero') as CharacterImagination,
          modeInput: rec.modeInput === 'selfie_consent' ? 'selfie_consent' : 'avatar_alternatif',
          avatarDasarId: sanitizeText(rec.avatarDasarId, 60),
          persetujuanWali: Boolean(rec.persetujuanWali),
          kekuatanUtama: sanitizeText(rec.kekuatanUtama, 160),
          deskripsiVisual: sanitizeText(rec.deskripsiVisual, 500),
          detailKostum: sanitizeText(rec.detailKostum, 400),
          paletWarna: Array.isArray(rec.paletWarna)
            ? rec.paletWarna.slice(0, 3)
            : ['#0284C7', '#F59E0B', '#0F172A'],
          kutipanKarakter: sanitizeText(rec.kutipanKarakter, 240),
          propertiAndalan: sanitizeText(rec.propertiAndalan, 120),
          promptKonsistensi: sanitizeText(rec.promptKonsistensi, 500),
          previewImageUrl: '',
          waktuSimpan: sanitizeText(rec.waktuSimpan, 48) || new Date().toISOString(),
        };
        const idx = db.KARAKTER_AI.findIndex((c) => c.participantId === pid);
        if (idx >= 0) db.KARAKTER_AI[idx] = merged;
        else db.KARAKTER_AI.push(merged);
      });
    }

    if (Array.isArray(incoming.STORYBOARD) && incoming.STORYBOARD.length > 0) {
      incoming.STORYBOARD.forEach((rec) => {
        const pid = sanitizeText(rec?.participantId, 24);
        if (!pid || !rec?.judulCerita) return;
        const merged: StoryboardRecord = {
          storyboardId: sanitizeText(rec.storyboardId, 48) || `STB-${pid}`,
          participantId: pid,
          characterId: sanitizeText(rec.characterId, 48),
          judulCerita: sanitizeText(rec.judulCerita, 140),
          latarCerita: sanitizeText(rec.latarCerita, 240),
          ringkasanKonsistensi: sanitizeText(rec.ringkasanKonsistensi, 500),
          scenes: Array.isArray(rec.scenes) ? rec.scenes : [],
          waktuSimpan: sanitizeText(rec.waktuSimpan, 48) || new Date().toISOString(),
        };
        const idx = db.STORYBOARD.findIndex((s) => s.participantId === pid);
        if (idx >= 0) db.STORYBOARD[idx] = merged;
        else db.STORYBOARD.push(merged);
      });
    }

    if (Array.isArray(incoming.PROGRES_BELAJAR) && incoming.PROGRES_BELAJAR.length > 0) {
      incoming.PROGRES_BELAJAR.forEach((rec) => {
        const pid = sanitizeText(rec?.participantId, 24);
        if (!pid) return;
        const base =
          db.PROGRES_BELAJAR.find((p) => p.participantId === pid) || getDefaultProgress(pid);
        const merged: LearningProgressRecord = {
          ...base,
          materiSelesai: Array.isArray(rec.materiSelesai) ? rec.materiSelesai : base.materiSelesai,
          skorKuisMateri: rec.skorKuisMateri || base.skorKuisMateri,
          tahapSelesai: Array.isArray(rec.tahapSelesai) ? rec.tahapSelesai : base.tahapSelesai,
          videoConfig: {
            ...base.videoConfig,
            videoSelesai: Boolean(rec.videoConfig?.videoSelesai ?? base.videoConfig.videoSelesai),
          },
          presentasiConfig: {
            ...base.presentasiConfig,
            siapPresentasi: Boolean(
              rec.presentasiConfig?.siapPresentasi ?? base.presentasiConfig.siapPresentasi
            ),
          },
          sumarliMoralValue:
            rec.sumarliMoralValue !== undefined
              ? sanitizeText(rec.sumarliMoralValue, 400)
              : base.sumarliMoralValue || '',
          sumarliFlipbookLink:
            rec.sumarliFlipbookLink !== undefined
              ? sanitizeHttpUrl(rec.sumarliFlipbookLink)
              : base.sumarliFlipbookLink || '',
          waktuUpdate: sanitizeText(rec.waktuUpdate, 48) || new Date().toISOString(),
        };
        const idx = db.PROGRES_BELAJAR.findIndex((p) => p.participantId === pid);
        if (idx >= 0) db.PROGRES_BELAJAR[idx] = merged;
        else db.PROGRES_BELAJAR.push(merged);
      });
    }

    if (Array.isArray(incoming.EVALUASI_AKHIR) && incoming.EVALUASI_AKHIR.length > 0) {
      incoming.EVALUASI_AKHIR.forEach((rec) => {
        const pid = sanitizeText(rec?.participantId, 24);
        if (!pid) return;
        const merged: FinalEvaluationRecord = {
          participantId: pid,
          jawabanPosttest: Array.isArray(rec.jawabanPosttest) ? rec.jawabanPosttest : [],
          skorPosttest: Number(rec.skorPosttest || 0),
          skorPretest: Number(rec.skorPretest || 0),
          peningkatanSkor: Number(rec.peningkatanSkor || 0),
          refleksiMenarik: sanitizeText(rec.refleksiMenarik, 400),
          refleksiTantangan: sanitizeText(rec.refleksiTantangan, 400),
          refleksiRencana: sanitizeText(rec.refleksiRencana, 400),
          waktuSubmit: sanitizeText(rec.waktuSubmit, 48) || new Date().toISOString(),
        };
        const idx = db.EVALUASI_AKHIR.findIndex((e) => e.participantId === pid);
        if (idx >= 0) db.EVALUASI_AKHIR[idx] = merged;
        else db.EVALUASI_AKHIR.push(merged);
      });
    }

    saveDb(db);
    res.json({ ok: true, db });
  });

  // 2. Save Diagnosis Awal (Pretest)
  app.post('/api/diagnosis', async (req, res) => {
    await hydrateFromAppsScript(false);
    const participantId = sanitizeText(req.body?.participantId, 24);
    const namaSiswa = sanitizeText(req.body?.namaSiswa, 80);
    const asalSekolah = sanitizeText(req.body?.asalSekolah, 120);
    const jawabanPengetahuan = Array.isArray(req.body?.jawabanPengetahuan)
      ? req.body.jawabanPengetahuan
      : [];
    const pengalaman = req.body?.pengalaman;

    const db = ensureDbFile();
    const participant = db.PESERTA.find((p) => p.participantId === participantId);
    if (!participant) {
      res.status(404).json({ ok: false, error: 'ID Peserta tidak ditemukan pada daftar peserta.' });
      return;
    }
    if (!namaSiswa || !asalSekolah) {
      res.status(400).json({ ok: false, error: 'Nama lengkap dan asal sekolah wajib diisi oleh peserta.' });
      return;
    }
    if (jawabanPengetahuan.length !== PRETEST_QUESTIONS.length) {
      res.status(400).json({ ok: false, error: 'Seluruh 10 soal diagnosis pengetahuan wajib dijawab.' });
      return;
    }

    let correctCount = 0;
    const topicTotals: Record<string, { right: number; total: number }> = {};
    PRETEST_QUESTIONS.forEach((q, idx) => {
      if (!topicTotals[q.topik]) {
        topicTotals[q.topik] = { right: 0, total: 0 };
      }
      topicTotals[q.topik].total += 1;
      if (Number(jawabanPengetahuan[idx]) === q.jawabanBenar) {
        correctCount += 1;
        topicTotals[q.topik].right += 1;
      }
    });

    const skorPengetahuan = Math.round((correctCount / PRETEST_QUESTIONS.length) * 100);
    const skorPerTopik: Record<string, number> = {};
    const weakTopics: string[] = [];
    Object.entries(topicTotals).forEach(([topik, stat]) => {
      const pct = Math.round((stat.right / stat.total) * 100);
      skorPerTopik[topik] = pct;
      if (pct < 100) weakTopics.push(topik);
    });

    let kategoriKemampuan: DiagnosisRecord['kategoriKemampuan'] = 'Pemula Eksploratif';
    if (skorPengetahuan >= 80) {
      kategoriKemampuan = 'Animator Muda Siap Produksi';
    } else if (skorPengetahuan >= 50) {
      kategoriKemampuan = 'Kreator Berkembang';
    }

    const rekomendasiBelajar: string[] = [];
    if (weakTopics.includes('Literasi AI & Generative AI') || weakTopics.includes('Etika AI')) {
      rekomendasiBelajar.push(
        'Fokus pada sesi Sumarli (AI Literacy & Etika Anak) untuk memperkuat dasar berkarya aman dengan AI.'
      );
    }
    if (weakTopics.includes('Desain Grafis') || weakTopics.includes('Character Design')) {
      rekomendasiBelajar.push(
        'Ikuti latihan template prompt karakter & warna bersama Ahmad Andy sebelum membuat Storyboard.'
      );
    }
    if (weakTopics.includes('Prompt Engineering') || weakTopics.includes('Storyboard & Animasi')) {
      rekomendasiBelajar.push(
        'Perdalam modifikasi prompt kamera & Frames to Video pada sesi Eko Widodo.'
      );
    }
    if (weakTopics.includes('Video Editing')) {
      rekomendasiBelajar.push('Manfaatkan simulasi timeline & audio balance di kelas Charisma W.');
    }
    if (rekomendasiBelajar.length === 0) {
      rekomendasiBelajar.push(
        'Skor dasar sangat kuat! Modifikasi template prompt dengan detail kamera dan pencahayaan Banyuwangi yang lebih kaya.'
      );
    }

    participant.nama = namaSiswa;
    participant.sekolah = asalSekolah;

    const record: DiagnosisRecord = {
      participantId,
      namaSiswa,
      asalSekolah,
      jawabanPengetahuan: jawabanPengetahuan.map((n: unknown) => Number(n)),
      skorPengetahuan,
      skorPerTopik,
      pengalaman: {
        pernahPakaiAI: sanitizeText(pengalaman?.pernahPakaiAI, 60) as DiagnosisRecord['pengalaman']['pernahPakaiAI'],
        pengalamanDesain: sanitizeText(pengalaman?.pengalamanDesain, 60) as DiagnosisRecord['pengalaman']['pengalamanDesain'],
        pengalamanVideo: sanitizeText(pengalaman?.pengalamanVideo, 60) as DiagnosisRecord['pengalaman']['pengalamanVideo'],
      },
      kategoriKemampuan,
      rekomendasiBelajar,
      waktuSubmit: new Date().toISOString(),
    };

    const existingIdx = db.DIAGNOSIS_AWAL.findIndex((d) => d.participantId === participantId);
    if (existingIdx >= 0) db.DIAGNOSIS_AWAL[existingIdx] = record;
    else db.DIAGNOSIS_AWAL.push(record);

    const prog =
      db.PROGRES_BELAJAR.find((p) => p.participantId === participantId) ||
      getDefaultProgress(participantId);
    if (!prog.tahapSelesai.includes('diagnosis')) prog.tahapSelesai.push('diagnosis');
    if (prog.materiSelesai.includes('sumarli') && !prog.tahapSelesai.includes('flipbook_muslim')) {
      prog.tahapSelesai.push('flipbook_muslim');
    }
    prog.waktuUpdate = new Date().toISOString();
    if (!db.PROGRES_BELAJAR.some((p) => p.participantId === participantId)) db.PROGRES_BELAJAR.push(prog);

    saveDb(db);
    await syncToAppsScriptWebhook('saveDiagnosis', record);
    res.json({ ok: true, diagnosis: record, participant });
  });

  // 3. AI Character Generation
  app.post('/api/ai/character', async (req, res) => {
    const participantId = sanitizeText(req.body?.participantId, 24);
    const imajinasi = sanitizeText(req.body?.imajinasi, 50) as CharacterImagination;
    const imajinasiKustom = sanitizeText(req.body?.imajinasiKustom, 120);
    const namaKarakterInput = sanitizeText(req.body?.namaKarakter, 60);
    const kekuatanInput = sanitizeText(req.body?.kekuatanUtama, 120);
    const customPrompt = sanitizeText(req.body?.customPrompt, 1200);
    const modeInput = req.body?.modeInput === 'selfie_consent' ? 'selfie_consent' : 'avatar_alternatif';
    const persetujuanWali = Boolean(req.body?.persetujuanWali);
    const avatarDasarId = sanitizeText(req.body?.avatarDasarId, 60) || AVATAR_PRESETS[0].id;
    const selfieDataUrl = typeof req.body?.selfieDataUrl === 'string' ? req.body.selfieDataUrl : '';
    const variasiSeed = Number(req.body?.variasiSeed || 1);

    if (modeInput === 'selfie_consent' && !persetujuanWali) {
      res.status(400).json({
        ok: false,
        error: 'Persetujuan orang tua/wali wajib dicentang sebelum memproses foto anak (COPPA).',
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error:
          'GEMINI_API_KEY belum tersedia di server. Tambahkan kunci Gemini di Environment Variables untuk menjalankan generasi AI.',
      });
      return;
    }

    const matchedPreset =
      AVATAR_PRESETS.find((a) => a.id === avatarDasarId) ||
      AVATAR_PRESETS.find((a) => a.imajinasiDefault === imajinasi) ||
      AVATAR_PRESETS[0];

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (modeInput === 'selfie_consent' && selfieDataUrl) {
      const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(selfieDataUrl);
      if (!match) {
        res.status(400).json({ ok: false, error: 'Format foto selfie harus JPEG, PNG, atau WebP yang valid.' });
        return;
      }
      if (match[2].length > 5_500_000) {
        res.status(400).json({ ok: false, error: 'Ukuran foto selfie terlalu besar (maksimal 4 MB).' });
        return;
      }
      parts.push({
        inlineData: {
          mimeType: match[1],
          data: match[2],
        },
      });
    }

    const promptInstruction = [
      `Kamu adalah Desainer Karakter 3D untuk siswa Indonesia kelas 5-9 di Holiday Learning Class Batch 2 Banyuwangi.`,
      `Buat rancangan karakter 3D ramah anak (variasi #${variasiSeed}) berdasarkan prompt yang ditulis/dimodifikasi langsung oleh siswa:`,
      customPrompt ? `PROMPT SISWA:\n"${customPrompt}"` : '',
      `- Imajinasi Karakter: ${imajinasi === 'Imajinasi Sendiri' && imajinasiKustom ? imajinasiKustom : imajinasi}`,
      `- Referensi visual: ${modeInput === 'selfie_consent' && selfieDataUrl ? 'Foto selfie siswa terlampir (adaptasi ekspresi ceria, gaya rambut, dan ciri khas ramah anak menjadi tokoh animasi 3D)' : `Avatar 3D "${matchedPreset.nama}" (${matchedPreset.deskripsiSingkat})`}`,
      namaKarakterInput ? `- Nama karakter pilihan siswa: ${namaKarakterInput}` : '- Buat nama karakter pahlawan Nusantara yang keren dan mudah diingat anak.',
      kekuatanInput ? `- Kekuatan/misi pilihan siswa: ${kekuatanInput}` : '- Tentukan 1 kekuatan super positif.',
      `Tuliskan output dalam Bahasa Indonesia ramah anak, kecuali field "promptKonsistensi" ditulis dalam Bahasa Inggris ringkas & presisi agar langsung siap dipakai di Google Flow & Storyboard.`,
    ]
      .filter(Boolean)
      .join('\n');

    parts.push({ text: promptInstruction });

    try {
      const response = await generateWithFallback(ai, {
        contents: { parts },
        config: {
          systemInstruction:
            'Selalu hasilkan konsep karakter animasi 3D yang positif, aman untuk anak usia 10-15 tahun, mengikuti detail prompt siswa, dan mudah dijaga konsistensinya.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              namaKarakter: { type: Type.STRING },
              kekuatanUtama: { type: Type.STRING },
              deskripsiVisual: { type: Type.STRING },
              detailKostum: { type: Type.STRING },
              paletWarna: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              kutipanKarakter: { type: Type.STRING },
              propertiAndalan: { type: Type.STRING },
              promptKonsistensi: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<CharacterRecord>;
      const colors =
        Array.isArray(parsed.paletWarna) && parsed.paletWarna.length >= 3
          ? parsed.paletWarna
              .slice(0, 3)
              .map((c) => (/^#[0-9A-Fa-f]{6}$/.test(c) ? c : matchedPreset.warnaUtama))
          : [matchedPreset.warnaUtama, matchedPreset.warnaSekunder, '#0F172A'];

      const draftCharacter: CharacterRecord = {
        characterId: `CHR-${participantId || 'DRAFT'}-${Date.now()}`,
        participantId,
        namaKarakter: parsed.namaKarakter || namaKarakterInput || matchedPreset.nama,
        imajinasi,
        imajinasiKustom: imajinasi === 'Imajinasi Sendiri' ? imajinasiKustom : undefined,
        modeInput,
        avatarDasarId: matchedPreset.id,
        persetujuanWali,
        kekuatanUtama: parsed.kekuatanUtama || kekuatanInput || 'Inovator Muda Banyuwangi',
        deskripsiVisual: parsed.deskripsiVisual || matchedPreset.deskripsiSingkat,
        detailKostum:
          parsed.detailKostum ||
          'Kostum pahlawan 3D modern dengan aksen motif geometris Banyuwangi.',
        paletWarna: colors,
        kutipanKarakter:
          parsed.kutipanKarakter || 'Dengan kreativitas dan kebaikan, kita jaga masa depan bersama!',
        propertiAndalan: parsed.propertiAndalan || 'Lencana Holo Nusantara',
        promptKonsistensi:
          parsed.promptKonsistensi ||
          `3D Pixar-style animated Indonesian kid hero wearing ${colors[0]} and ${colors[1]} futuristic suit with glowing emblem, cheerful brave expression`,
        previewImageUrl: matchedPreset.imageUrl || '',
        waktuSimpan: new Date().toISOString(),
      };

      res.json({ ok: true, character: draftCharacter });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi Gemini AI.';
      res.status(502).json({ ok: false, error: `Layanan AI tidak dapat memproses permintaan saat ini: ${msg}` });
    }
  });

  // 4. Save Character
  app.post('/api/characters', async (req, res) => {
    const charData = req.body as Partial<CharacterRecord>;
    const participantId = sanitizeText(charData.participantId, 24);
    if (!participantId || !charData.namaKarakter) {
      res.status(400).json({ ok: false, error: 'Peserta aktif dan nama karakter wajib lengkap.' });
      return;
    }

    const db = ensureDbFile();
    const record: CharacterRecord = {
      characterId: sanitizeText(charData.characterId, 48) || `CHR-${participantId}-${Date.now()}`,
      participantId,
      namaKarakter: sanitizeText(charData.namaKarakter, 80),
      imajinasi: (charData.imajinasi || 'Superhero') as CharacterImagination,
      imajinasiKustom: sanitizeText(charData.imajinasiKustom, 120) || undefined,
      modeInput: charData.modeInput === 'selfie_consent' ? 'selfie_consent' : 'avatar_alternatif',
      avatarDasarId: sanitizeText(charData.avatarDasarId, 60),
      persetujuanWali: Boolean(charData.persetujuanWali),
      kekuatanUtama: sanitizeText(charData.kekuatanUtama, 160),
      deskripsiVisual: sanitizeText(charData.deskripsiVisual, 500),
      detailKostum: sanitizeText(charData.detailKostum, 400),
      paletWarna: Array.isArray(charData.paletWarna)
        ? charData.paletWarna.slice(0, 3)
        : ['#0284C7', '#F59E0B', '#0F172A'],
      kutipanKarakter: sanitizeText(charData.kutipanKarakter, 240),
      propertiAndalan: sanitizeText(charData.propertiAndalan, 120),
      promptKonsistensi: sanitizeText(charData.promptKonsistensi, 500),
      previewImageUrl: sanitizeText(charData.previewImageUrl, 450000),
      waktuSimpan: new Date().toISOString(),
    };

    const existingIdx = db.KARAKTER_AI.findIndex((c) => c.participantId === participantId);
    if (existingIdx >= 0) db.KARAKTER_AI[existingIdx] = record;
    else db.KARAKTER_AI.push(record);

    const prog =
      db.PROGRES_BELAJAR.find((p) => p.participantId === participantId) ||
      getDefaultProgress(participantId);
    if (!prog.tahapSelesai.includes('selfie_superhero')) prog.tahapSelesai.push('selfie_superhero');
    if (req.body?.markCharacterDesignDone && !prog.tahapSelesai.includes('character_design')) {
      prog.tahapSelesai.push('character_design');
    }
    prog.waktuUpdate = new Date().toISOString();
    if (!db.PROGRES_BELAJAR.some((p) => p.participantId === participantId)) db.PROGRES_BELAJAR.push(prog);

    saveDb(db);
    await syncToAppsScriptWebhook('saveCharacter', record);
    res.json({ ok: true, character: record });
  });

  // 5. AI Storyboard Generator
  app.post('/api/ai/storyboard', async (req, res) => {
    const participantId = sanitizeText(req.body?.participantId, 24);
    const characterId = sanitizeText(req.body?.characterId, 48);
    const namaKarakter = sanitizeText(req.body?.namaKarakter, 80);
    const promptKonsistensi = sanitizeText(req.body?.promptKonsistensi, 500);
    const latarCerita =
      sanitizeText(req.body?.latarCerita, 240) ||
      'Petualangan ramah lingkungan dan teknologi kreatif di Banyuwangi';
    const propertiAndalan = sanitizeText(req.body?.propertiAndalan, 120);
    const customPrompt = sanitizeText(req.body?.customPrompt, 2400);
    const rawCount = Number(req.body?.sceneCount);
    const sceneCount = Number.isFinite(rawCount)
      ? Math.max(2, Math.min(5, Math.round(rawCount)))
      : 4;
    const perClipBudget = Math.floor(50 / sceneCount);

    const stageLabelsByCount: Record<number, Array<StoryboardRecord['scenes'][number]['stageLabel']>> = {
      2: ['Pembuka & Masalah', 'Aksi & Penyelesaian'],
      3: ['Introduction', 'The Problem & Action', 'The Resolution'],
      4: ['Introduction', 'The Problem', 'The Action', 'The Resolution'],
      5: ['Introduction', 'The Problem', 'The Challenge', 'The Action', 'The Resolution'],
    };
    const stageOrder = stageLabelsByCount[sceneCount] || stageLabelsByCount[4];

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error:
          'GEMINI_API_KEY belum tersedia di server. Tambahkan kunci Gemini di Environment Variables untuk membuat Storyboard AI.',
      });
      return;
    }

    const prompt = [
      `Buat storyboard film animasi pendek TEPAT ${sceneCount} adegan untuk siswa kelas 5-9 (Holiday Learning Class Batch 2).`,
      `BATAS ANGGARAN GOOGLE FLOW: TOTAL TIDAK BOLEH LEBIH DARI 50 KREDIT FLOW (estimasi maksimal ${perClipBudget} kredit/klip, mode hemat Veo Fast ±5 detik per adegan, 1 aksi jelas tanpa perpindahan lokasi rumit).`,
      `UKURAN / RASIO VIDEO & GAMBAR WAJIB: 9:16 (vertikal / portrait untuk Shorts/Reels/HP) pada semua adegan.`,
      `LARANGAN AUDIO & TEKS WAJIB: JANGAN generate musik latar (tanpa BG music / no background music) dan JANGAN generate subtitle atau teks apa pun di layar (tanpa subtitle / no captions / no text overlay).`,
      `ATURAN BAHASA WAJIB: SELURUH HASIL — termasuk judulCerita, ringkasanKonsistensi, judulAdegan, deskripsiVisual, dialog, gerakanKarakter, gerakanKamera, promptGambar, DAN promptVideo — WAJIB DITULIS 100% DALAM BAHASA INDONESIA. JANGAN menulis deskripsi atau kalimat Bahasa Inggris di dalam promptVideo maupun promptGambar! Jika referensi Character Anchor di bawah masih berbahasa Inggris, TERJEMAHKAN dan adaptasikan deskripsi fisik tokohnya ke Bahasa Indonesia yang konsisten.`,
      customPrompt ? `INSTRUKSI PROMPT HASIL MODIFIKASI SISWA:\n"${customPrompt}"` : '',
      `Karakter Utama: ${namaKarakter}`,
      `Properti Andalan: ${propertiAndalan}`,
      `Referensi Visual Karakter (terjemahkan ke Bahasa Indonesia agar konsisten di semua adegan): ${promptKonsistensi}`,
      `Tema & Latar Cerita: ${latarCerita}`,
      ``,
      `Wajib TEPAT ${sceneCount} adegan berurutan dengan stageLabel persis:`,
      ...stageOrder.map((label, idx) => `${idx + 1}. ${label}`),
      ``,
      `Untuk setiap adegan, berikan:`,
      `- judulAdegan (Bahasa Indonesia singkat)`,
      `- deskripsiVisual (Bahasa Indonesia detail suasana & penampilan tokoh konsisten dalam bingkai vertikal 9:16)`,
      `- dialog (1 kalimat percakapan natural & ramah anak dalam BAHASA INDONESIA, maksimal 12 kata agar pas untuk klip 5 detik)`,
      `- gerakanKarakter (1 aksi fisik tunggal & jelas dalam Bahasa Indonesia)`,
      `- gerakanKamera (Bahasa Indonesia, contoh: "Pengambilan vertikal sedang mengikuti langkah tokoh", "Kamera mendekat perlahan ke wajah")`,
      `- promptGambar (WAJIB 100% BAHASA INDONESIA siap tempel untuk membuat gambar ilustrasi storyboard vertikal 9:16 di Gemini/ImageFX: gaya animasi 3D ramah anak, deskripsi fisik tokoh konsisten, pose aksi tunggal, latar Banyuwangi bernuansa hangat Ramadhan, ukuran 9:16 vertikal, dan TANPA teks/tulisan/subtitle/balon kata di dalam gambar).`,
      `- promptVideo (WAJIB 100% BAHASA INDONESIA dan siap tempel ke Google Flow. Sertakan: gaya animasi 3D ramah anak, deskripsi fisik tokoh konsisten dalam Bahasa Indonesia, 1 aksi tunggal, latar Banyuwangi yang sesuai, pencahayaan hangat menyambut Ramadhan, gerakan kamera dalam Bahasa Indonesia, rasio video "9:16 (vertikal / portrait)", mode hemat "Veo Fast 5 detik, 1 pengambilan gambar, hemat ≤${perClipBudget} kredit Flow", perintah suara: Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "<isi dialog>", DAN perintah tegas: TANPA musik latar (no background music), TANPA subtitle/teks di layar (no subtitles, no text overlay)).`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await generateWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            'Kamu adalah sutradara animasi keluarga untuk siswa SD-SMP Banyuwangi. SELURUH output JSON — termasuk promptGambar, promptVideo, dialog, deskripsiVisual, gerakanKarakter, dan gerakanKamera — WAJIB ditulis 100% dalam Bahasa Indonesia (jangan gunakan kalimat Bahasa Inggris, kecuali catatan ringkas "Veo Fast" dan "9:16"). Pastikan ukuran/rasio 9:16 (vertikal / portrait) selalu tercantum, audio percakapan WAJIB diucapkan dalam Bahasa Indonesia, TANPA musik latar (no background music), dan TANPA subtitle/teks di layar (no subtitles, no text overlay). Total kredit Google Flow tidak boleh melebihi 50 kredit (±5 detik per adegan).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              judulCerita: { type: Type.STRING },
              ringkasanKonsistensi: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sceneNumber: { type: Type.INTEGER },
                    stageLabel: { type: Type.STRING },
                    judulAdegan: { type: Type.STRING },
                    deskripsiVisual: { type: Type.STRING },
                    dialog: { type: Type.STRING },
                    gerakanKarakter: { type: Type.STRING },
                    gerakanKamera: { type: Type.STRING },
                    promptGambar: { type: Type.STRING },
                    promptVideo: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<StoryboardRecord>;
      const looksEnglishPrompt = (txt: string) =>
        /\b(3D Pixar-style|wearing|consistent face|tracking shot|establishing shot|dolly in|slow pan|gentle orbit|golden twilight|smiling warmly|scene \d+|in Banyuwangi|with glowing)\b/i.test(
          txt
        );

      const normalizedScenes = stageOrder.map((stage, idx) => {
        const found = Array.isArray(parsed.scenes) ? parsed.scenes[idx] : undefined;
        const dialogId = (found?.dialog || 'Ayo kita selesaikan tantangan ini bersama dengan semangat!').trim();
        const visualId = (found?.deskripsiVisual || `${namaKarakter} berada di ${latarCerita} dengan suasana hangat menyambut Ramadhan.`).trim();
        const gerakId = (found?.gerakanKarakter || 'Melangkah mantap sambil tersenyum ramah.').trim();
        const kameraId = (found?.gerakanKamera || 'Kamera mengikuti tokoh secara perlahan').trim();

        const rawPromptGambar = (found?.promptGambar || '').trim();
        let finalPromptGambar =
          !rawPromptGambar || looksEnglishPrompt(rawPromptGambar)
            ? `Ilustrasi panel storyboard animasi 3D gaya kartun ramah anak, ukuran/rasio 9:16 (vertikal / portrait). Adegan ${idx + 1}: ${visualId} Tokoh ${namaKarakter} membawa ${propertiAndalan || 'lentera Ramadhan bercahaya'}, pose ${gerakId}. Pencahayaan hangat menyambut Ramadhan, komposisi vertikal bersih, TANPA teks, TANPA tulisan, TANPA balon kata, TANPA subtitle di dalam gambar.`
            : rawPromptGambar;
        if (!/9\s*:\s*16/.test(finalPromptGambar)) {
          finalPromptGambar = `${finalPromptGambar.replace(/\.+$/, '')}. Ukuran/rasio gambar: 9:16 (vertikal / portrait).`;
        }
        if (!/tanpa teks|tanpa subtitle/i.test(finalPromptGambar)) {
          finalPromptGambar = `${finalPromptGambar.replace(/\.+$/, '')}. TANPA teks, TANPA balon kata, dan TANPA subtitle di dalam gambar.`;
        }

        const rawPromptVideo = (found?.promptVideo || '').trim();
        const useCleanIndonesianFallback = !rawPromptVideo || looksEnglishPrompt(rawPromptVideo);
        let finalPromptVideo = useCleanIndonesianFallback
          ? `Video animasi 3D gaya kartun ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). Adegan ${idx + 1}: ${visualId} Tokoh ${namaKarakter} membawa ${propertiAndalan || 'lentera Ramadhan bercahaya'}. Gerakan tokoh: ${gerakId} Gerakan kamera: ${kameraId}. Pencahayaan hangat menyambut Ramadhan, mode hemat Veo Fast 5 detik (1 pengambilan gambar, hemat ≤${perClipBudget} kredit Flow).`
          : rawPromptVideo.replace(/16\s*:\s*9/g, '9:16');

        const addons: string[] = [];
        if (!/9\s*:\s*16/.test(finalPromptVideo)) {
          addons.push('Ukuran/rasio video: 9:16 (vertikal / portrait).');
        }
        if (!/kredit|veo fast/i.test(finalPromptVideo)) {
          addons.push(`Mode hemat: Veo Fast 5 detik, hemat ≤${perClipBudget} kredit Flow.`);
        }
        const shortDialogKey = dialogId.slice(0, Math.min(dialogId.length, 18)).toLowerCase();
        const hasDialogText = shortDialogKey.length > 0 && finalPromptVideo.toLowerCase().includes(shortDialogKey);
        const hasSpokenIdRule = /diucapkan dalam bahasa indonesia|berbicara bahasa indonesia|bukan bahasa inggris/i.test(
          finalPromptVideo
        );
        if (!hasSpokenIdRule || !hasDialogText) {
          addons.push(
            `Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "${dialogId}"`
          );
        }
        if (!/tanpa musik latar|no background music|tanpa bg musik/i.test(finalPromptVideo)) {
          addons.push('TANPA musik latar (no background music).');
        }
        if (!/tanpa subtitle|no subtitle/i.test(finalPromptVideo)) {
          addons.push('TANPA subtitle atau teks di layar (no subtitles, no text overlay).');
        }
        if (addons.length > 0) {
          finalPromptVideo = `${finalPromptVideo.replace(/\.+$/, '')}. ${addons.join(' ')}`;
        }

        return {
          sceneNumber: idx + 1,
          stageLabel: stage,
          judulAdegan: found?.judulAdegan || `Adegan ${idx + 1}: ${stage}`,
          deskripsiVisual: visualId,
          dialog: dialogId,
          gerakanKarakter: gerakId,
          gerakanKamera: kameraId,
          promptGambar: finalPromptGambar,
          promptVideo: finalPromptVideo,
        };
      });

      const draftStoryboard: StoryboardRecord = {
        storyboardId: `STB-${participantId || 'DRAFT'}-${Date.now()}`,
        participantId,
        characterId,
        judulCerita: parsed.judulCerita || `Petualangan ${namaKarakter} di Banyuwangi`,
        latarCerita,
        ringkasanKonsistensi: parsed.ringkasanKonsistensi || promptKonsistensi,
        scenes: normalizedScenes,
        waktuSimpan: new Date().toISOString(),
      };

      res.json({ ok: true, storyboard: draftStoryboard, sceneCount, estimatedCredits: sceneCount * 10 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat storyboard.';
      res.status(502).json({ ok: false, error: `Layanan AI storyboard mengalami kendala: ${msg}` });
    }
  });

  // 6. Save Storyboard
  app.post('/api/storyboards', async (req, res) => {
    const body = req.body as Partial<StoryboardRecord>;
    const participantId = sanitizeText(body.participantId, 24);
    if (!participantId || !Array.isArray(body.scenes) || body.scenes.length < 2 || body.scenes.length > 5) {
      res.status(400).json({
        ok: false,
        error: 'Storyboard harus memiliki 2 sampai 5 adegan dan ID peserta yang valid.',
      });
      return;
    }

    const db = ensureDbFile();
    const record: StoryboardRecord = {
      storyboardId: sanitizeText(body.storyboardId, 48) || `STB-${participantId}-${Date.now()}`,
      participantId,
      characterId: sanitizeText(body.characterId, 48),
      judulCerita: sanitizeText(body.judulCerita, 140),
      latarCerita: sanitizeText(body.latarCerita, 240),
      ringkasanKonsistensi: sanitizeText(body.ringkasanKonsistensi, 500),
      scenes: body.scenes.map((s, idx) => ({
        sceneNumber: idx + 1,
        stageLabel: s.stageLabel,
        judulAdegan: sanitizeText(s.judulAdegan, 140),
        deskripsiVisual: sanitizeText(s.deskripsiVisual, 600),
        dialog: sanitizeText(s.dialog, 400),
        gerakanKarakter: sanitizeText(s.gerakanKarakter, 300),
        gerakanKamera: sanitizeText(s.gerakanKamera, 180),
        promptGambar: s.promptGambar ? sanitizeText(s.promptGambar, 1000) : undefined,
        promptVideo: sanitizeText(s.promptVideo, 1200),
        imageUrl: typeof s.imageUrl === 'string' && s.imageUrl.startsWith('data:image/') && s.imageUrl.length < 400_000 ? s.imageUrl : undefined,
      })),
      waktuSimpan: new Date().toISOString(),
    };

    const existingIdx = db.STORYBOARD.findIndex((s) => s.participantId === participantId);
    if (existingIdx >= 0) db.STORYBOARD[existingIdx] = record;
    else db.STORYBOARD.push(record);

    const prog =
      db.PROGRES_BELAJAR.find((p) => p.participantId === participantId) ||
      getDefaultProgress(participantId);
    if (!prog.tahapSelesai.includes('storyboard')) prog.tahapSelesai.push('storyboard');
    prog.waktuUpdate = new Date().toISOString();
    if (!db.PROGRES_BELAJAR.some((p) => p.participantId === participantId)) db.PROGRES_BELAJAR.push(prog);

    saveDb(db);
    await syncToAppsScriptWebhook('saveStoryboard', record);
    res.json({ ok: true, storyboard: record });
  });

  // 7. Update Learning Progress
  app.post('/api/progress', async (req, res) => {
    const body = req.body as Partial<LearningProgressRecord>;
    const participantId = sanitizeText(body.participantId, 24);
    if (!participantId) {
      res.status(400).json({ ok: false, error: 'ID peserta wajib disertakan.' });
      return;
    }

    const db = ensureDbFile();
    const existing =
      db.PROGRES_BELAJAR.find((p) => p.participantId === participantId) ||
      getDefaultProgress(participantId);

    if (
      typeof body.sumarliFlipbookLink === 'string' &&
      body.sumarliFlipbookLink.trim() !== '' &&
      !sanitizeHttpUrl(body.sumarliFlipbookLink)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Tautan Flipbook harus diawali https:// atau http:// yang valid.',
      });
      return;
    }

    const nextMateriSelesai = Array.isArray(body.materiSelesai)
      ? body.materiSelesai
      : existing.materiSelesai;
    const baseTahapSelesai = Array.isArray(body.tahapSelesai)
      ? body.tahapSelesai
      : existing.tahapSelesai;
    const nextTahapSelesai: LearningStageId[] =
      nextMateriSelesai.includes('sumarli') && baseTahapSelesai.includes('diagnosis')
        ? (Array.from(new Set([...baseTahapSelesai, 'flipbook_muslim'])) as LearningStageId[])
        : baseTahapSelesai;

    const updated: LearningProgressRecord = {
      participantId,
      materiSelesai: nextMateriSelesai,
      skorKuisMateri: body.skorKuisMateri ? body.skorKuisMateri : existing.skorKuisMateri,
      tahapSelesai: nextTahapSelesai,
      videoConfig: body.videoConfig ? body.videoConfig : existing.videoConfig,
      presentasiConfig: body.presentasiConfig ? body.presentasiConfig : existing.presentasiConfig,
      sumarliMoralValue:
        body.sumarliMoralValue !== undefined
          ? sanitizeText(body.sumarliMoralValue, 400)
          : existing.sumarliMoralValue || '',
      sumarliFlipbookLink:
        body.sumarliFlipbookLink !== undefined
          ? sanitizeHttpUrl(body.sumarliFlipbookLink)
          : existing.sumarliFlipbookLink || '',
      waktuUpdate: new Date().toISOString(),
    };

    const idx = db.PROGRES_BELAJAR.findIndex((p) => p.participantId === participantId);
    if (idx >= 0) db.PROGRES_BELAJAR[idx] = updated;
    else db.PROGRES_BELAJAR.push(updated);

    saveDb(db);
    await syncToAppsScriptWebhook('saveProgress', updated);
    res.json({ ok: true, progress: updated });
  });

  // 8. Save Final Evaluation
  app.post('/api/evaluation', async (req, res) => {
    await hydrateFromAppsScript(false);
    const participantId = sanitizeText(req.body?.participantId, 24);
    const jawabanPosttest = Array.isArray(req.body?.jawabanPosttest) ? req.body.jawabanPosttest : [];
    const refleksiMenarik = sanitizeText(req.body?.refleksiMenarik, 400);
    const refleksiTantangan = sanitizeText(req.body?.refleksiTantangan, 400);
    const refleksiRencana = sanitizeText(req.body?.refleksiRencana, 400);

    const db = ensureDbFile();
    const participant = db.PESERTA.find((p) => p.participantId === participantId);
    if (!participant) {
      res.status(404).json({ ok: false, error: 'ID Peserta tidak ditemukan.' });
      return;
    }
    if (jawabanPosttest.length !== POSTTEST_QUESTIONS.length) {
      res.status(400).json({ ok: false, error: 'Seluruh 10 soal posttest wajib dijawab.' });
      return;
    }

    let rightCount = 0;
    POSTTEST_QUESTIONS.forEach((q, idx) => {
      if (Number(jawabanPosttest[idx]) === q.jawabanBenar) rightCount += 1;
    });

    const skorPosttest = Math.round((rightCount / POSTTEST_QUESTIONS.length) * 100);
    const diag = db.DIAGNOSIS_AWAL.find((d) => d.participantId === participantId);
    const skorPretest = diag ? diag.skorPengetahuan : 0;
    const peningkatanSkor = skorPosttest - skorPretest;

    const record: FinalEvaluationRecord = {
      participantId,
      jawabanPosttest: jawabanPosttest.map((n: unknown) => Number(n)),
      skorPosttest,
      skorPretest,
      peningkatanSkor,
      refleksiMenarik,
      refleksiTantangan,
      refleksiRencana,
      waktuSubmit: new Date().toISOString(),
    };

    const existingIdx = db.EVALUASI_AKHIR.findIndex((e) => e.participantId === participantId);
    if (existingIdx >= 0) db.EVALUASI_AKHIR[existingIdx] = record;
    else db.EVALUASI_AKHIR.push(record);

    const prog =
      db.PROGRES_BELAJAR.find((p) => p.participantId === participantId) ||
      getDefaultProgress(participantId);
    if (!prog.tahapSelesai.includes('evaluasi')) prog.tahapSelesai.push('evaluasi');
    prog.waktuUpdate = new Date().toISOString();
    if (!db.PROGRES_BELAJAR.some((p) => p.participantId === participantId)) db.PROGRES_BELAJAR.push(prog);

    saveDb(db);
    await syncToAppsScriptWebhook('saveEvaluation', record);
    res.json({ ok: true, evaluation: record });
  });

  // 9. Delete Participant Data Across All 6 Tables (Facilitator Action)
  app.delete('/api/participants/:participantId', async (req, res) => {
    const rawId = sanitizeText(req.params?.participantId, 24);
    if (!rawId || !/^[A-Za-z0-9_-]{1,24}$/.test(rawId)) {
      res.status(400).json({ ok: false, error: 'ID peserta tidak valid.' });
      return;
    }

    const db = ensureDbFile();
    const existsInDb =
      db.PESERTA.some((p) => p.participantId === rawId) ||
      db.DIAGNOSIS_AWAL.some((d) => d.participantId === rawId) ||
      db.KARAKTER_AI.some((c) => c.participantId === rawId) ||
      db.STORYBOARD.some((s) => s.participantId === rawId) ||
      db.PROGRES_BELAJAR.some((pr) => pr.participantId === rawId) ||
      db.EVALUASI_AKHIR.some((e) => e.participantId === rawId);

    if (!existsInDb) {
      res.status(404).json({ ok: false, error: 'Data peserta tidak ditemukan.' });
      return;
    }

    const updatedDb: StudioDatabase = {
      PESERTA: db.PESERTA.filter((p) => p.participantId !== rawId),
      DIAGNOSIS_AWAL: db.DIAGNOSIS_AWAL.filter((d) => d.participantId !== rawId),
      KARAKTER_AI: db.KARAKTER_AI.filter((c) => c.participantId !== rawId),
      STORYBOARD: db.STORYBOARD.filter((s) => s.participantId !== rawId),
      PROGRES_BELAJAR: db.PROGRES_BELAJAR.filter((pr) => pr.participantId !== rawId),
      EVALUASI_AKHIR: db.EVALUASI_AKHIR.filter((e) => e.participantId !== rawId),
    };

    saveDb(updatedDb);
    const webhookSync = await syncToAppsScriptWebhook('deleteParticipant', { participantId: rawId });

    res.json({
      ok: true,
      deletedParticipantId: rawId,
      db: updatedDb,
      webhookConfigured: webhookSync.configured,
      webhookSync,
    });
  });

  return app;
}
