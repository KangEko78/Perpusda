export type GradeLevel = '5' | '6' | '7' | '8' | '9';

export type PrivacyMode = 'avatar_tanpa_foto' | 'selfie_dengan_izin';

export type CharacterImagination =
  | 'Superhero'
  | 'Pahlawan Lingkungan'
  | 'Penjelajah Antariksa'
  | 'Ksatria Masa Depan'
  | 'Karakter Fantasi'
  | 'Imajinasi Sendiri';

export type LearningStageId =
  | 'diagnosis'
  | 'flipbook_muslim'
  | 'selfie_superhero'
  | 'character_design'
  | 'storyboard'
  | 'google_flow'
  | 'video_editing'
  | 'presentasi'
  | 'evaluasi';

export type SpeakerId = 'sumarli' | 'ahmad_andy' | 'eko_widodo' | 'charisma_w';

export interface ParticipantRecord {
  participantId: string;
  nama: string;
  kelas: GradeLevel;
  sekolah: string;
  modePrivasi: PrivacyMode;
  persetujuanWali: boolean;
  namaWali: string;
  waktuDaftar: string;
}

export interface ExperienceSurvey {
  pernahPakaiAI: 'Belum pernah' | 'Pernah 1–3 kali' | 'Sering mencoba';
  pengalamanDesain: 'Belum pernah' | 'Menggambar manual/Canva dasar' | 'Sudah sering desain digital';
  pengalamanVideo: 'Belum pernah' | 'Pernah potong video di HP' | 'Sudah terbiasa edit video';
}

export interface DiagnosisRecord {
  participantId: string;
  namaSiswa?: string;
  asalSekolah?: string;
  jawabanPengetahuan: number[];
  skorPengetahuan: number;
  skorPerTopik: Record<string, number>;
  pengalaman: ExperienceSurvey;
  kategoriKemampuan: 'Pemula Eksploratif' | 'Kreator Berkembang' | 'Animator Muda Siap Produksi';
  rekomendasiBelajar: string[];
  waktuSubmit: string;
}

export interface CharacterRecord {
  characterId: string;
  participantId: string;
  namaKarakter: string;
  imajinasi: CharacterImagination;
  imajinasiKustom?: string;
  modeInput: 'selfie_consent' | 'avatar_alternatif';
  avatarDasarId: string;
  persetujuanWali: boolean;
  kekuatanUtama: string;
  deskripsiVisual: string;
  detailKostum: string;
  paletWarna: string[];
  kutipanKarakter: string;
  propertiAndalan: string;
  promptKonsistensi: string;
  previewImageUrl: string;
  waktuSimpan: string;
}

export interface StoryboardScene {
  sceneNumber: number;
  stageLabel:
    | 'Introduction'
    | 'The Problem'
    | 'The Challenge'
    | 'The Action'
    | 'The Resolution'
    | 'The Problem & Action'
    | 'Pembuka & Masalah'
    | 'Aksi & Penyelesaian';
  judulAdegan: string;
  deskripsiVisual: string;
  dialog: string;
  gerakanKarakter: string;
  gerakanKamera: string;
  promptGambar?: string;
  promptVideo: string;
  imageUrl?: string;
}

export interface StoryboardRecord {
  storyboardId: string;
  participantId: string;
  characterId: string;
  judulCerita: string;
  latarCerita: string;
  ringkasanKonsistensi: string;
  scenes: StoryboardScene[];
  waktuSimpan: string;
}

export interface VideoEditingConfig {
  durasiDetik: number[];
  transisi: 'Cut Halus' | 'Crossfade Sinematik' | 'Zoom Dinamis' | 'Whip Pan';
  musikMood:
    | 'Petualangan Heroik'
    | 'Ceria Ramah Anak'
    | 'Futuristik Sains'
    | 'Nusantara Hangat'
    | 'Nasyid Akustik Ramadhan';
  catatanSubtitel: string;
  checklistEkspor: boolean[];
  videoSelesai: boolean;
}

export interface PresentationConfig {
  judulPresentasi: string;
  skripPitch: string;
  siapPresentasi: boolean;
}

export interface LearningProgressRecord {
  participantId: string;
  materiSelesai: SpeakerId[];
  skorKuisMateri: Record<string, number>;
  tahapSelesai: LearningStageId[];
  videoConfig: VideoEditingConfig;
  presentasiConfig: PresentationConfig;
  sumarliMoralValue?: string;
  sumarliFlipbookLink?: string;
  waktuUpdate: string;
}

export interface FinalEvaluationRecord {
  participantId: string;
  jawabanPosttest: number[];
  skorPosttest: number;
  skorPretest: number;
  peningkatanSkor: number;
  refleksiMenarik: string;
  refleksiTantangan: string;
  refleksiRencana: string;
  waktuSubmit: string;
}

export interface StudioDatabase {
  PESERTA: ParticipantRecord[];
  DIAGNOSIS_AWAL: DiagnosisRecord[];
  KARAKTER_AI: CharacterRecord[];
  STORYBOARD: StoryboardRecord[];
  PROGRES_BELAJAR: LearningProgressRecord[];
  EVALUASI_AKHIR: FinalEvaluationRecord[];
}

export interface QuizQuestion {
  id: string;
  topik: string;
  pertanyaan: string;
  pilihan: string[];
  jawabanBenar: number;
  penjelasan: string;
}

export interface SpeakerModule {
  id: SpeakerId;
  pemateri: string;
  judul: string;
  subjudul: string;
  durasiMenit: number;
  hariSesi: string;
  warnaAksen: 'sky' | 'amber' | 'emerald' | 'indigo';
  tujuan: string[];
  penjelasan: { judul: string; isi: string }[];
  contohPrompt?: { judul: string; prompt: string; catatan: string };
  aktivitas: { judul: string; langkah: string[] };
  kuis: QuizQuestion[];
}

export interface AvatarPreset {
  id: string;
  nama: string;
  imajinasiDefault: CharacterImagination;
  imageUrl?: string;
  warnaUtama: string;
  warnaSekunder: string;
  deskripsiSingkat: string;
}
