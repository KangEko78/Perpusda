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
} from '../types/studio.ts';

export const DEFAULT_GOOGLE_SHEET_ID =
  (import.meta.env.VITE_GOOGLE_SHEET_ID as string | undefined)?.trim() ||
  '1UL7alOG9L9E-SLARo4BkqTATUgdfIZvLU_F1yEiTZx8';

export const GOOGLE_OAUTH_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID as string | undefined)?.trim() || '';

export const GOOGLE_SHEETS_SCOPE =
  'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';

export interface GoogleAccountUser {
  email: string;
  displayName: string;
}

export const SHEET_HEADERS = {
  PESERTA: [
    'participantId',
    'nama',
    'kelas',
    'sekolah',
    'modePrivasi',
    'persetujuanWali',
    'namaWali',
    'waktuDaftar',
  ],
  DIAGNOSIS_AWAL: [
    'participantId',
    'skorPengetahuan',
    'kategoriKemampuan',
    'pengalamanAI',
    'pengalamanDesain',
    'pengalamanVideo',
    'rekomendasiBelajar',
    'jawabanJson',
    'waktuSubmit',
  ],
  KARAKTER_AI: [
    'characterId',
    'participantId',
    'namaKarakter',
    'imajinasi',
    'modeInput',
    'avatarDasarId',
    'persetujuanWali',
    'kekuatanUtama',
    'deskripsiVisual',
    'detailKostum',
    'paletWarna',
    'propertiAndalan',
    'promptKonsistensi',
    'waktuSimpan',
  ],
  STORYBOARD: [
    'storyboardId',
    'participantId',
    'characterId',
    'judulCerita',
    'latarCerita',
    'ringkasanKonsistensi',
    'scenesJson',
    'waktuSimpan',
  ],
  PROGRES_BELAJAR: [
    'participantId',
    'materiSelesaiJson',
    'skorKuisJson',
    'tahapSelesaiJson',
    'videoSelesai',
    'presentasiSiap',
    'waktuUpdate',
  ],
  EVALUASI_AKHIR: [
    'participantId',
    'skorPosttest',
    'skorPretest',
    'peningkatanSkor',
    'refleksiMenarik',
    'refleksiTantangan',
    'refleksiRencana',
    'waktuSubmit',
  ],
} as const;

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GisGlobal {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (resp: GisTokenResponse) => void;
        error_callback?: (err: { type?: string; message?: string }) => void;
      }) => GisTokenClient;
      revoke: (token: string, done?: () => void) => void;
    };
  };
}

// Simpan token & profil hanya di memori (tidak pernah di localStorage/sessionStorage).
let cachedAccessToken: string | null = null;
let currentGoogleUser: GoogleAccountUser | null = null;
const authListeners = new Set<(user: GoogleAccountUser | null) => void>();

function notifyAuthListeners(): void {
  authListeners.forEach((cb) => cb(currentGoogleUser));
}

function loadGoogleIdentityScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as { google?: GisGlobal };
    if (win.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-gis-client="true"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Gagal memuat skrip Google Sign-In. Periksa koneksi internet Anda.')),
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gisClient = 'true';
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Gagal memuat skrip Google Sign-In. Periksa koneksi internet Anda.'));
    document.head.appendChild(script);
  });
}

async function fetchGoogleProfile(accessToken: string): Promise<GoogleAccountUser> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      return { email: 'Akun Google Terhubung', displayName: 'Pengguna Google' };
    }
    const profile = (await res.json()) as { email?: string; name?: string };
    return {
      email: profile.email || 'Akun Google Terhubung',
      displayName: profile.name || profile.email || 'Pengguna Google',
    };
  } catch {
    return { email: 'Akun Google Terhubung', displayName: 'Pengguna Google' };
  }
}

export function getCachedSheetsAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedSheetsAccessToken(): void {
  cachedAccessToken = null;
  currentGoogleUser = null;
  notifyAuthListeners();
}

export function subscribeGoogleAuth(
  callback: (user: GoogleAccountUser | null) => void
): () => void {
  authListeners.add(callback);
  callback(currentGoogleUser);
  return () => {
    authListeners.delete(callback);
  };
}

export async function signInWithGoogleForSheets(): Promise<{
  user: GoogleAccountUser;
  accessToken: string;
}> {
  if (!GOOGLE_OAUTH_CLIENT_ID) {
    throw new Error(
      'Login Google langsung belum diaktifkan. Tambahkan Environment Variable VITE_GOOGLE_OAUTH_CLIENT_ID di pengaturan Vercel, atau gunakan sinkronisasi otomatis lewat Google Apps Script Webhook (APPS_SCRIPT_WEBHOOK_URL) tanpa Firebase.'
    );
  }

  await loadGoogleIdentityScript();
  const win = window as unknown as { google?: GisGlobal };
  const oauth2 = win.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Layanan Google Identity belum siap. Silakan muat ulang halaman.');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_OAUTH_CLIENT_ID,
      scope: GOOGLE_SHEETS_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          if (resp.error === 'access_denied') {
            reject(new Error('Izin akses Google Sheets ditolak atau dibatalkan.'));
            return;
          }
          reject(
            new Error(
              resp.error_description ||
                resp.error ||
                'Token akses Google Sheets tidak diterima. Silakan coba masuk kembali.'
            )
          );
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new Error('Proses masuk dibatalkan sebelum selesai.'));
          return;
        }
        if (err.type === 'popup_failed_to_open') {
          reject(
            new Error('Jendela masuk Google diblokir oleh browser. Izinkan pop-up untuk melanjutkan.')
          );
          return;
        }
        reject(new Error(err.message || 'Gagal membuka jendela login Google.'));
      },
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });

  const user = await fetchGoogleProfile(accessToken);
  cachedAccessToken = accessToken;
  currentGoogleUser = user;
  notifyAuthListeners();
  return { user, accessToken };
}

export async function signOutGoogleSheets(): Promise<void> {
  const tokenToRevoke = cachedAccessToken;
  cachedAccessToken = null;
  currentGoogleUser = null;
  notifyAuthListeners();

  if (tokenToRevoke && typeof window !== 'undefined') {
    const win = window as unknown as { google?: GisGlobal };
    try {
      win.google?.accounts?.oauth2?.revoke(tokenToRevoke);
    } catch {
      // Abaikan jika skrip GIS belum dimuat
    }
  }
}

export function extractSpreadsheetId(rawInput: string): string {
  const trimmed = rawInput.trim();
  const urlMatch = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(trimmed);
  if (urlMatch?.[1]) return urlMatch[1];
  return trimmed;
}

async function sheetsFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('Sesi akses Google Sheets berakhir. Silakan Sign in with Google kembali.');
  }
  if (res.status === 403) {
    throw new Error(
      'Akun Google ini belum memiliki izin editor pada spreadsheet tersebut, atau akses ditolak.'
    );
  }
  if (res.status === 404) {
    throw new Error('Spreadsheet tidak ditemukan. Periksa kembali ID Google Sheets Anda.');
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg = (json as { error?: { message?: string } })?.error?.message;
    throw new Error(apiMsg || `Gagal mengakses Google Sheets (HTTP ${res.status}).`);
  }
  return json as T;
}

export interface SpreadsheetOverview {
  spreadsheetId: string;
  title: string;
  sheetNames: string[];
}

export async function getSpreadsheetOverview(
  spreadsheetId: string,
  token: string
): Promise<SpreadsheetOverview> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const data = await sheetsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}?fields=spreadsheetId,properties.title,sheets.properties.title`,
    token
  );

  return {
    spreadsheetId: data.spreadsheetId || cleanId,
    title: data.properties?.title || 'Spreadsheet Tanpa Judul',
    sheetNames: (data.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)),
  };
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeGrade(raw: unknown): GradeLevel {
  const str = String(raw ?? '').trim();
  const match = /[5-9]/.exec(str);
  return (match?.[0] as GradeLevel) || '7';
}

function toBoolean(raw: unknown, defaultVal = false): boolean {
  if (typeof raw === 'boolean') return raw;
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return defaultVal;
  return s === 'true' || s === 'ya' || s === 'yes' || s === '1' || s === 'sudah';
}

function parseParticipantRows(rows: unknown[][]): ParticipantRecord[] {
  if (!rows || rows.length <= 1) return [];
  const headers = rows[0].map((h) => String(h ?? '').trim().toLowerCase());

  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const idIdx = findCol(['participantid', 'id peserta', 'id_peserta', 'kode', 'id']);
  const namaIdx = findCol(['nama lengkap', 'nama siswa', 'nama peserta', 'nama', 'name']);
  const kelasIdx = findCol(['kelas', 'grade', 'tingkat']);
  const sekolahIdx = findCol(['asal sekolah', 'sekolah', 'school', 'instansi']);
  const privasiIdx = findCol(['modeprivasi', 'privasi', 'mode privasi']);
  const izinIdx = findCol(['persetujuanwali', 'izin wali', 'persetujuan']);
  const waliIdx = findCol(['namawali', 'nama wali', 'orang tua', 'wali']);
  const waktuIdx = findCol(['waktudaftar', 'waktu daftar', 'timestamp']);

  const parsed: ParticipantRecord[] = [];
  rows.slice(1).forEach((row, i) => {
    const rawName = namaIdx >= 0 ? String(row[namaIdx] ?? '').trim() : '';
    const rawId = idIdx >= 0 ? String(row[idIdx] ?? '').trim() : '';
    if (!rawName && !rawId) return;

    const participantId = rawId || `HLC2-${String(i + 1).padStart(3, '0')}`;
    const nama = rawName || `Peserta ${String(i + 1).padStart(2, '0')}`;
    const sekolah =
      sekolahIdx >= 0 && String(row[sekolahIdx] ?? '').trim()
        ? String(row[sekolahIdx]).trim()
        : 'Holiday Learning Class Batch 2 · Banyuwangi';
    const rawPrivasi = privasiIdx >= 0 ? String(row[privasiIdx] ?? '').trim() : '';

    parsed.push({
      participantId,
      nama,
      kelas: kelasIdx >= 0 ? normalizeGrade(row[kelasIdx]) : '7',
      sekolah,
      modePrivasi: rawPrivasi === 'selfie_dengan_izin' ? 'selfie_dengan_izin' : 'avatar_tanpa_foto',
      persetujuanWali: izinIdx >= 0 ? toBoolean(row[izinIdx], true) : true,
      namaWali:
        waliIdx >= 0 && String(row[waliIdx] ?? '').trim()
          ? String(row[waliIdx]).trim()
          : 'Data Peserta Google Sheets',
      waktuDaftar:
        waktuIdx >= 0 && String(row[waktuIdx] ?? '').trim()
          ? String(row[waktuIdx]).trim()
          : new Date().toISOString(),
    });
  });

  return parsed;
}

function rowsToHeaderMap(rows: unknown[][]): Array<Record<string, string>> {
  if (!rows || rows.length <= 1) return [];
  const headers = rows[0].map((h) => String(h ?? '').trim());
  return rows
    .slice(1)
    .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))
    .map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = String(row[idx] ?? '').trim();
      });
      return obj;
    });
}

export interface SheetImportSummary {
  spreadsheetId: string;
  title: string;
  sheetNames: string[];
  sourcePesertaTab: string | null;
  importedDb: Partial<StudioDatabase>;
  counts: {
    peserta: number;
    diagnosis: number;
    karakter: number;
    storyboard: number;
    progres: number;
    evaluasi: number;
  };
}

export async function loadStudioDataFromSheet(
  spreadsheetId: string,
  token: string
): Promise<SheetImportSummary> {
  const overview = await getSpreadsheetOverview(spreadsheetId, token);
  const cleanId = overview.spreadsheetId;

  const knownTabs = [
    'PESERTA',
    'DIAGNOSIS_AWAL',
    'KARAKTER_AI',
    'STORYBOARD',
    'PROGRES_BELAJAR',
    'EVALUASI_AKHIR',
  ];

  const existingKnownTabs = knownTabs.filter((name) => overview.sheetNames.includes(name));
  const fallbackFirstTab =
    !overview.sheetNames.includes('PESERTA') && overview.sheetNames.length > 0
      ? overview.sheetNames[0]
      : null;

  const tabsToRead = [...existingKnownTabs];
  if (fallbackFirstTab && !tabsToRead.includes(fallbackFirstTab)) {
    tabsToRead.unshift(fallbackFirstTab);
  }

  if (tabsToRead.length === 0) {
    return {
      spreadsheetId: cleanId,
      title: overview.title,
      sheetNames: overview.sheetNames,
      sourcePesertaTab: null,
      importedDb: {},
      counts: { peserta: 0, diagnosis: 0, karakter: 0, storyboard: 0, progres: 0, evaluasi: 0 },
    };
  }

  const rangeParams = tabsToRead
    .map((tab) => `ranges=${encodeURIComponent(`'${tab.replace(/'/g, "''")}'!A1:Z500`)}`)
    .join('&');

  const batchData = await sheetsFetch<{
    valueRanges?: Array<{ range?: string; values?: unknown[][] }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values:batchGet?${rangeParams}`,
    token
  );

  const valuesByTab = new Map<string, unknown[][]>();
  tabsToRead.forEach((tab, idx) => {
    valuesByTab.set(tab, batchData.valueRanges?.[idx]?.values ?? []);
  });

  const pesertaTab = overview.sheetNames.includes('PESERTA') ? 'PESERTA' : fallbackFirstTab;
  const pesertaRows = pesertaTab ? valuesByTab.get(pesertaTab) ?? [] : [];
  const pesertaList = parseParticipantRows(pesertaRows);

  const participantNameMap = new Map(pesertaList.map((p) => [p.participantId, p]));

  const diagnosisList: DiagnosisRecord[] = rowsToHeaderMap(
    valuesByTab.get('DIAGNOSIS_AWAL') ?? []
  )
    .filter((r) => r.participantId)
    .map((r) => {
      const linked = participantNameMap.get(r.participantId);
      const kategoriRaw = r.kategoriKemampuan;
      const kategori: DiagnosisRecord['kategoriKemampuan'] =
        kategoriRaw === 'Animator Muda Siap Produksi' ||
        kategoriRaw === 'Kreator Berkembang' ||
        kategoriRaw === 'Pemula Eksploratif'
          ? kategoriRaw
          : 'Kreator Berkembang';
      return {
        participantId: r.participantId,
        namaSiswa: linked?.nama,
        asalSekolah: linked?.sekolah,
        jawabanPengetahuan: safeJsonParse<number[]>(r.jawabanJson, []),
        skorPengetahuan: Number(r.skorPengetahuan || 0),
        skorPerTopik: {},
        pengalaman: {
          pernahPakaiAI:
            (r.pengalamanAI as DiagnosisRecord['pengalaman']['pernahPakaiAI']) || 'Belum pernah',
          pengalamanDesain:
            (r.pengalamanDesain as DiagnosisRecord['pengalaman']['pengalamanDesain']) ||
            'Belum pernah',
          pengalamanVideo:
            (r.pengalamanVideo as DiagnosisRecord['pengalaman']['pengalamanVideo']) ||
            'Belum pernah',
        },
        kategoriKemampuan: kategori,
        rekomendasiBelajar: safeJsonParse<string[]>(r.rekomendasiBelajar, []),
        waktuSubmit: r.waktuSubmit || new Date().toISOString(),
      };
    });

  const karakterList: CharacterRecord[] = rowsToHeaderMap(valuesByTab.get('KARAKTER_AI') ?? [])
    .filter((r) => r.participantId && r.namaKarakter)
    .map((r) => ({
      characterId: r.characterId || `CHR-${r.participantId}`,
      participantId: r.participantId,
      namaKarakter: r.namaKarakter,
      imajinasi: (r.imajinasi as CharacterImagination) || 'Superhero',
      modeInput: r.modeInput === 'selfie_consent' ? 'selfie_consent' : 'avatar_alternatif',
      avatarDasarId: r.avatarDasarId || '',
      persetujuanWali: toBoolean(r.persetujuanWali, true),
      kekuatanUtama: r.kekuatanUtama || '',
      deskripsiVisual: r.deskripsiVisual || '',
      detailKostum: r.detailKostum || '',
      paletWarna: safeJsonParse<string[]>(r.paletWarna, ['#0284C7', '#F59E0B', '#0F172A']),
      kutipanKarakter: '',
      propertiAndalan: r.propertiAndalan || '',
      promptKonsistensi: r.promptKonsistensi || '',
      previewImageUrl: '',
      waktuSimpan: r.waktuSimpan || new Date().toISOString(),
    }));

  const storyboardList: StoryboardRecord[] = rowsToHeaderMap(valuesByTab.get('STORYBOARD') ?? [])
    .filter((r) => r.participantId && r.judulCerita)
    .map((r) => ({
      storyboardId: r.storyboardId || `STB-${r.participantId}`,
      participantId: r.participantId,
      characterId: r.characterId || '',
      judulCerita: r.judulCerita,
      latarCerita: r.latarCerita || '',
      ringkasanKonsistensi: r.ringkasanKonsistensi || '',
      scenes: safeJsonParse<StoryboardScene[]>(r.scenesJson, []),
      waktuSimpan: r.waktuSimpan || new Date().toISOString(),
    }));

  const progresList: LearningProgressRecord[] = rowsToHeaderMap(
    valuesByTab.get('PROGRES_BELAJAR') ?? []
  )
    .filter((r) => r.participantId)
    .map((r) => ({
      participantId: r.participantId,
      materiSelesai: safeJsonParse<SpeakerId[]>(r.materiSelesaiJson, []),
      skorKuisMateri: safeJsonParse<Record<string, number>>(r.skorKuisJson, {}),
      tahapSelesai: safeJsonParse<LearningStageId[]>(r.tahapSelesaiJson, []),
      videoConfig: {
        durasiDetik: [5, 5, 5, 6, 5],
        transisi: 'Crossfade Sinematik',
        musikMood: 'Petualangan Heroik',
        catatanSubtitel: 'Subtitel ramah anak jelas terbaca di bagian bawah layar.',
        checklistEkspor: [false, false, false, false],
        videoSelesai: toBoolean(r.videoSelesai, false),
      },
      presentasiConfig: {
        judulPresentasi: '',
        skripPitch: '',
        siapPresentasi: toBoolean(r.presentasiSiap, false),
      },
      waktuUpdate: r.waktuUpdate || new Date().toISOString(),
    }));

  const evaluasiList: FinalEvaluationRecord[] = rowsToHeaderMap(
    valuesByTab.get('EVALUASI_AKHIR') ?? []
  )
    .filter((r) => r.participantId)
    .map((r) => ({
      participantId: r.participantId,
      jawabanPosttest: [],
      skorPosttest: Number(r.skorPosttest || 0),
      skorPretest: Number(r.skorPretest || 0),
      peningkatanSkor: Number(r.peningkatanSkor || 0),
      refleksiMenarik: r.refleksiMenarik || '',
      refleksiTantangan: r.refleksiTantangan || '',
      refleksiRencana: r.refleksiRencana || '',
      waktuSubmit: r.waktuSubmit || new Date().toISOString(),
    }));

  const importedDb: Partial<StudioDatabase> = {};
  if (pesertaList.length > 0) importedDb.PESERTA = pesertaList;
  if (diagnosisList.length > 0) importedDb.DIAGNOSIS_AWAL = diagnosisList;
  if (karakterList.length > 0) importedDb.KARAKTER_AI = karakterList;
  if (storyboardList.length > 0) importedDb.STORYBOARD = storyboardList;
  if (progresList.length > 0) importedDb.PROGRES_BELAJAR = progresList;
  if (evaluasiList.length > 0) importedDb.EVALUASI_AKHIR = evaluasiList;

  return {
    spreadsheetId: cleanId,
    title: overview.title,
    sheetNames: overview.sheetNames,
    sourcePesertaTab: pesertaList.length > 0 ? pesertaTab : null,
    importedDb,
    counts: {
      peserta: pesertaList.length,
      diagnosis: diagnosisList.length,
      karakter: karakterList.length,
      storyboard: storyboardList.length,
      progres: progresList.length,
      evaluasi: evaluasiList.length,
    },
  };
}

export async function syncStudioDatabaseToSheet(
  spreadsheetId: string,
  db: StudioDatabase,
  token: string
): Promise<{
  spreadsheetId: string;
  title: string;
  createdTabs: string[];
  updatedRowsTotal: number;
}> {
  const overview = await getSpreadsheetOverview(spreadsheetId, token);
  const cleanId = overview.spreadsheetId;

  const targetTabs = Object.keys(SHEET_HEADERS) as Array<keyof typeof SHEET_HEADERS>;
  const missingTabs = targetTabs.filter((tab) => !overview.sheetNames.includes(tab));

  if (missingTabs.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}:batchUpdate`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: {
              properties: {
                title,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          })),
        }),
      }
    );
  }

  // Bersihkan range tiap tab sebelum menulis ulang agar tidak ada baris sisa yang usang.
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values:batchClear`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: targetTabs.map((tab) => `${tab}!A1:Z1000`),
      }),
    }
  );

  const pesertaValues: unknown[][] = [
    [...SHEET_HEADERS.PESERTA],
    ...db.PESERTA.map((p) => [
      p.participantId,
      p.nama,
      p.kelas,
      p.sekolah,
      p.modePrivasi,
      p.persetujuanWali,
      p.namaWali,
      p.waktuDaftar,
    ]),
  ];

  const diagnosisValues: unknown[][] = [
    [...SHEET_HEADERS.DIAGNOSIS_AWAL],
    ...db.DIAGNOSIS_AWAL.map((d) => [
      d.participantId,
      d.skorPengetahuan,
      d.kategoriKemampuan,
      d.pengalaman?.pernahPakaiAI || '',
      d.pengalaman?.pengalamanDesain || '',
      d.pengalaman?.pengalamanVideo || '',
      JSON.stringify(d.rekomendasiBelajar || []),
      JSON.stringify(d.jawabanPengetahuan || []),
      d.waktuSubmit,
    ]),
  ];

  // COPPA: Foto selfie mentah anak (previewImageUrl) TIDAK PERNAH ditulis ke Google Sheets.
  const karakterValues: unknown[][] = [
    [...SHEET_HEADERS.KARAKTER_AI],
    ...db.KARAKTER_AI.map((c) => [
      c.characterId,
      c.participantId,
      c.namaKarakter,
      c.imajinasiKustom || c.imajinasi,
      c.modeInput,
      c.avatarDasarId,
      Boolean(c.persetujuanWali),
      c.kekuatanUtama,
      c.deskripsiVisual,
      c.detailKostum,
      JSON.stringify(c.paletWarna || []),
      c.propertiAndalan,
      c.promptKonsistensi,
      c.waktuSimpan,
    ]),
  ];

  const storyboardValues: unknown[][] = [
    [...SHEET_HEADERS.STORYBOARD],
    ...db.STORYBOARD.map((s) => [
      s.storyboardId,
      s.participantId,
      s.characterId,
      s.judulCerita,
      s.latarCerita,
      s.ringkasanKonsistensi,
      JSON.stringify(s.scenes || []),
      s.waktuSimpan,
    ]),
  ];

  const progresValues: unknown[][] = [
    [...SHEET_HEADERS.PROGRES_BELAJAR],
    ...db.PROGRES_BELAJAR.map((pr) => [
      pr.participantId,
      JSON.stringify(pr.materiSelesai || []),
      JSON.stringify(pr.skorKuisMateri || {}),
      JSON.stringify(pr.tahapSelesai || []),
      Boolean(pr.videoConfig?.videoSelesai),
      Boolean(pr.presentasiConfig?.siapPresentasi),
      pr.waktuUpdate,
    ]),
  ];

  const evaluasiValues: unknown[][] = [
    [...SHEET_HEADERS.EVALUASI_AKHIR],
    ...db.EVALUASI_AKHIR.map((ev) => [
      ev.participantId,
      ev.skorPosttest,
      ev.skorPretest,
      ev.peningkatanSkor,
      ev.refleksiMenarik,
      ev.refleksiTantangan,
      ev.refleksiRencana,
      ev.waktuSubmit,
    ]),
  ];

  const valueRanges = [
    { range: 'PESERTA!A1', values: pesertaValues },
    { range: 'DIAGNOSIS_AWAL!A1', values: diagnosisValues },
    { range: 'KARAKTER_AI!A1', values: karakterValues },
    { range: 'STORYBOARD!A1', values: storyboardValues },
    { range: 'PROGRES_BELAJAR!A1', values: progresValues },
    { range: 'EVALUASI_AKHIR!A1', values: evaluasiValues },
  ];

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cleanId)}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: valueRanges,
      }),
    }
  );

  const updatedRowsTotal =
    db.PESERTA.length +
    db.DIAGNOSIS_AWAL.length +
    db.KARAKTER_AI.length +
    db.STORYBOARD.length +
    db.PROGRES_BELAJAR.length +
    db.EVALUASI_AKHIR.length;

  return {
    spreadsheetId: cleanId,
    title: overview.title,
    createdTabs: missingTabs,
    updatedRowsTotal,
  };
}


