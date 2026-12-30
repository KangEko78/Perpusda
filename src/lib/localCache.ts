import type {
  CharacterRecord,
  DiagnosisRecord,
  FinalEvaluationRecord,
  LearningProgressRecord,
  LearningStageId,
  ParticipantRecord,
  SpeakerId,
  StoryboardRecord,
  StudioDatabase,
} from '../types/studio.ts';

const STUDIO_CACHE_KEY = 'hlc2_studio_cache_v1';

function parseTime(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function isPlaceholderName(name?: string): boolean {
  if (!name || !name.trim()) return true;
  return /^Peserta \d+$/i.test(name.trim());
}

export function loadLocalStudioCache(): StudioDatabase | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STUDIO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioDatabase>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      PESERTA: Array.isArray(parsed.PESERTA) ? parsed.PESERTA : [],
      DIAGNOSIS_AWAL: Array.isArray(parsed.DIAGNOSIS_AWAL) ? parsed.DIAGNOSIS_AWAL : [],
      KARAKTER_AI: Array.isArray(parsed.KARAKTER_AI) ? parsed.KARAKTER_AI : [],
      STORYBOARD: Array.isArray(parsed.STORYBOARD) ? parsed.STORYBOARD : [],
      PROGRES_BELAJAR: Array.isArray(parsed.PROGRES_BELAJAR) ? parsed.PROGRES_BELAJAR : [],
      EVALUASI_AKHIR: Array.isArray(parsed.EVALUASI_AKHIR) ? parsed.EVALUASI_AKHIR : [],
    };
  } catch {
    return null;
  }
}

export function saveLocalStudioCache(db: StudioDatabase): void {
  if (typeof window === 'undefined') return;
  if (
    db.PESERTA.length === 0 &&
    db.DIAGNOSIS_AWAL.length === 0 &&
    db.KARAKTER_AI.length === 0 &&
    db.STORYBOARD.length === 0 &&
    db.PROGRES_BELAJAR.length === 0 &&
    db.EVALUASI_AKHIR.length === 0
  ) {
    return;
  }
  try {
    window.localStorage.setItem(STUDIO_CACHE_KEY, JSON.stringify(db));
  } catch {
    // Abaikan jika kuota localStorage penuh atau mode privat membatasi penyimpanan
  }
}

export function removeParticipantFromLocalCache(participantId: string): void {
  const cached = loadLocalStudioCache();
  if (!cached) return;
  const cleaned: StudioDatabase = {
    PESERTA: cached.PESERTA.filter((p) => p.participantId !== participantId),
    DIAGNOSIS_AWAL: cached.DIAGNOSIS_AWAL.filter((d) => d.participantId !== participantId),
    KARAKTER_AI: cached.KARAKTER_AI.filter((c) => c.participantId !== participantId),
    STORYBOARD: cached.STORYBOARD.filter((s) => s.participantId !== participantId),
    PROGRES_BELAJAR: cached.PROGRES_BELAJAR.filter((p) => p.participantId !== participantId),
    EVALUASI_AKHIR: cached.EVALUASI_AKHIR.filter((e) => e.participantId !== participantId),
  };
  saveLocalStudioCache(cleaned);
}

function mergeByParticipantId<T extends { participantId: string }>(
  serverList: T[],
  localList: T[],
  getTime: (rec: T) => number
): T[] {
  const map = new Map<string, T>();
  for (const item of serverList) {
    if (item?.participantId) map.set(item.participantId, item);
  }
  for (const localItem of localList) {
    if (!localItem?.participantId) continue;
    const existing = map.get(localItem.participantId);
    if (!existing || getTime(localItem) >= getTime(existing)) {
      map.set(localItem.participantId, localItem);
    }
  }
  return Array.from(map.values());
}

function mergeProgressLists(
  serverList: LearningProgressRecord[],
  localList: LearningProgressRecord[]
): LearningProgressRecord[] {
  const map = new Map<string, LearningProgressRecord>();
  for (const item of serverList) {
    if (item?.participantId) map.set(item.participantId, item);
  }
  for (const localItem of localList) {
    if (!localItem?.participantId) continue;
    const existing = map.get(localItem.participantId);
    if (!existing) {
      map.set(localItem.participantId, localItem);
      continue;
    }
    const localNewer = parseTime(localItem.waktuUpdate) >= parseTime(existing.waktuUpdate);
    const primary = localNewer ? localItem : existing;
    const secondary = localNewer ? existing : localItem;

    const mergedMateri = Array.from(
      new Set([...(existing.materiSelesai || []), ...(localItem.materiSelesai || [])])
    ) as SpeakerId[];
    const mergedTahap = Array.from(
      new Set([...(existing.tahapSelesai || []), ...(localItem.tahapSelesai || [])])
    ) as LearningStageId[];

    if (mergedMateri.includes('sumarli') && mergedTahap.includes('diagnosis') && !mergedTahap.includes('flipbook_muslim')) {
      mergedTahap.push('flipbook_muslim');
    }

    map.set(localItem.participantId, {
      ...primary,
      materiSelesai: mergedMateri,
      tahapSelesai: mergedTahap,
      skorKuisMateri: {
        ...(secondary.skorKuisMateri || {}),
        ...(primary.skorKuisMateri || {}),
      },
      sumarliMoralValue: primary.sumarliMoralValue || secondary.sumarliMoralValue || '',
      sumarliFlipbookLink: primary.sumarliFlipbookLink || secondary.sumarliFlipbookLink || '',
    });
  }
  return Array.from(map.values());
}

function mergeParticipants(
  serverList: ParticipantRecord[],
  localList: ParticipantRecord[]
): ParticipantRecord[] {
  const map = new Map<string, ParticipantRecord>();
  for (const s of serverList) {
    if (s?.participantId) map.set(s.participantId, s);
  }
  for (const l of localList) {
    if (!l?.participantId) continue;
    const existing = map.get(l.participantId);
    if (!existing) {
      map.set(l.participantId, l);
      continue;
    }
    const preferLocalName = isPlaceholderName(existing.nama) && !isPlaceholderName(l.nama);
    const preferLocalSchool =
      existing.sekolah === 'Holiday Learning Class Batch 2 · Banyuwangi' &&
      l.sekolah !== 'Holiday Learning Class Batch 2 · Banyuwangi';
    map.set(l.participantId, {
      ...existing,
      nama: preferLocalName ? l.nama : existing.nama,
      sekolah: preferLocalSchool ? l.sekolah : existing.sekolah,
    });
  }
  return Array.from(map.values());
}

/**
 * Menggabungkan data server dengan cache lokal perangkat tanpa menghilangkan progres siswa
 * ketika hosting serverless (Vercel) mengalami cold start / reset penyimpanan sementara.
 */
export function mergeStudioDatabases(
  serverDb: StudioDatabase,
  localDb: StudioDatabase | null
): StudioDatabase {
  if (!localDb) return serverDb;
  return {
    PESERTA: mergeParticipants(serverDb.PESERTA, localDb.PESERTA),
    DIAGNOSIS_AWAL: mergeByParticipantId<DiagnosisRecord>(
      serverDb.DIAGNOSIS_AWAL,
      localDb.DIAGNOSIS_AWAL,
      (d) => parseTime(d.waktuSubmit)
    ),
    KARAKTER_AI: mergeByParticipantId<CharacterRecord>(
      serverDb.KARAKTER_AI,
      localDb.KARAKTER_AI,
      (c) => parseTime(c.waktuSimpan)
    ),
    STORYBOARD: mergeByParticipantId<StoryboardRecord>(
      serverDb.STORYBOARD,
      localDb.STORYBOARD,
      (s) => parseTime(s.waktuSimpan)
    ),
    PROGRES_BELAJAR: mergeProgressLists(serverDb.PROGRES_BELAJAR, localDb.PROGRES_BELAJAR),
    EVALUASI_AKHIR: mergeByParticipantId<FinalEvaluationRecord>(
      serverDb.EVALUASI_AKHIR,
      localDb.EVALUASI_AKHIR,
      (e) => parseTime(e.waktuSubmit)
    ),
  };
}
