import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Dices,
  ExternalLink,
  Film,
  Flame,
  Layers,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { CharacterImagination, CharacterRecord, ParticipantRecord } from '../types/studio.ts';
import { BANYUWANGI_SCENE_MOODS, CHARACTER_CHALLENGES, ISLAMIC_HERO_PRESETS, RAMADHAN_DOA_PRESETS, type IslamicHeroPreset, type RamadhanDoaPreset } from '../data/curriculum.ts';

interface CharacterStudioSectionProps {
  participant: ParticipantRecord | null;
  existingCharacter: CharacterRecord | null;
  initialFocus: 'selfie_superhero' | 'character_design';
  prefilledPrompt?: string;
  onSaved: (char: CharacterRecord) => void;
  onGoStoryboard: () => void;
}

const IMAGINATIONS: { label: CharacterImagination; hint: string }[] = [
  { label: 'Superhero', hint: 'Pahlawan super penolong kota' },
  { label: 'Pahlawan Lingkungan', hint: 'Penjaga pantai, laut, & hutan' },
  { label: 'Penjelajah Antariksa', hint: 'Astronaut cilik penjelajah bintang' },
  { label: 'Ksatria Masa Depan', hint: 'Penjaga teknologi ramah alam' },
  { label: 'Karakter Fantasi', hint: 'Pembawa kuas atau lentera ajaib' },
  { label: 'Imajinasi Sendiri', hint: 'Tulis ide unik buatanmu sendiri' },
];

const FUN_IDEAS_BANK: {
  nama: string;
  imajinasi: CharacterImagination;
  warna: string;
  properti: string;
  kekuatan: string;
  moodId: string;
  gayaBusana?: 'bebas' | 'koko_peci' | 'gamis_kerudung';
}[] = [
  {
    nama: 'Naufal Penjaga Lentera',
    imajinasi: 'Ksatria Masa Depan',
    warna: 'hijau zamrud, putih mutiara, dan kuning emas',
    properti: 'lentera cahaya Ramadhan bermotif bintang delapan',
    kekuatan: 'menuntun teman berbuat baik dan menjaga kebersihan masjid',
    moodId: 'masjid_blambangan',
    gayaBusana: 'koko_peci',
  },
  {
    nama: 'Aisyah Sahabat Berbagi',
    imajinasi: 'Pahlawan Lingkungan',
    warna: 'toska lembut, putih mutiara, dan kuning emas',
    properti: 'tas takjil ramah lingkungan dan lencana bulan sabit',
    kekuatan: 'berbagi kebaikan di bulan Ramadhan tanpa sampah plastik',
    moodId: 'kampung_berkah',
    gayaBusana: 'gamis_kerudung',
  },
  {
    nama: 'Zaid Penjelajah Ilmu',
    imajinasi: 'Karakter Fantasi',
    warna: 'biru langit, putih mutiara, dan emas',
    properti: 'kompas cahaya dan buku catatan kisah akhlak mulia',
    kekuatan: 'mengajak teman bersikap jujur, sabar, dan saling menolong',
    moodId: 'masjid_blambangan',
    gayaBusana: 'koko_peci',
  },
  {
    nama: 'Garuda Samudra',
    imajinasi: 'Superhero',
    warna: 'biru laut, kuning emas, dan putih',
    properti: 'jam tangan hologram gelombang',
    kekuatan: 'membersihkan sampah plastik di laut dengan cepat',
    moodId: 'pantai_boom',
    gayaBusana: 'bebas',
  },
  {
    nama: 'Rimba Lestari',
    imajinasi: 'Pahlawan Lingkungan',
    warna: 'hijau daun, kuning matahari, dan cokelat kayu',
    properti: 'tas benih mangrove bercahaya',
    kekuatan: 'menumbuhkan pohon pelindung pantai dan hutan',
    moodId: 'alas_purwo',
    gayaBusana: 'bebas',
  },
  {
    nama: 'Bintang Ijen',
    imajinasi: 'Penjelajah Antariksa',
    warna: 'biru langit, perak, dan oranye terang',
    properti: 'helm kaca bintang dan sepatu roket kecil',
    kekuatan: 'mengamati bumi dan menjaga langit tetap cerah',
    moodId: 'kawah_ijen',
    gayaBusana: 'bebas',
  },
  {
    nama: 'Satria Osing',
    imajinasi: 'Ksatria Masa Depan',
    warna: 'toska cerah, emas, dan biru tua',
    properti: 'tameng bermotif batik Gajah Oling bercahaya',
    kekuatan: 'melindungi teman dan desa dengan perisai cahaya',
    moodId: 'baluran',
    gayaBusana: 'bebas',
  },
];

const MODEST_OUTFIT_OPTIONS: {
  id: 'bebas' | 'koko_peci' | 'gamis_kerudung';
  label: string;
  idPrompt: string;
  enPrompt: string;
}[] = [
  {
    id: 'bebas',
    label: 'Gaya Bebas',
    idPrompt: '',
    enPrompt: '',
  },
  {
    id: 'koko_peci',
    label: 'Baju Koko Batik & Peci',
    idPrompt: 'dengan busana santun baju koko batik modern, celana rapi, dan peci modern bernuansa Ramadhan',
    enPrompt: 'wearing a modest modern Indonesian batik koko tunic and neat peci cap',
  },
  {
    id: 'gamis_kerudung',
    label: 'Gamis & Kerudung Anggun',
    idPrompt: 'dengan busana santun gamis futuristik ramah gerak dan kerudung anggun bernuansa Ramadhan',
    enPrompt: 'wearing a modest modern Indonesian gamis outfit and neat hijab',
  },
];

function extractPosterColors(warnaText: string, fallbackA: string, fallbackB: string): [string, string] {
  const lower = warnaText.toLowerCase();
  const map: { key: string; hex: string }[] = [
    { key: 'zamrud', hex: '#059669' },
    { key: 'biru', hex: '#0284C7' },
    { key: 'hijau', hex: '#059669' },
    { key: 'emas', hex: '#F59E0B' },
    { key: 'kuning', hex: '#EAB308' },
    { key: 'merah', hex: '#E11D48' },
    { key: 'ungu', hex: '#7C3AED' },
    { key: 'oranye', hex: '#EA580C' },
    { key: 'toska', hex: '#0D9488' },
    { key: 'putih', hex: '#E2E8F0' },
    { key: 'perak', hex: '#94A3B8' },
    { key: 'cokelat', hex: '#B45309' },
  ];
  const matched = map.filter((m) => lower.includes(m.key)).map((m) => m.hex);
  return [matched[0] || fallbackA, matched[1] || fallbackB];
}

export const CharacterStudioSection: React.FC<CharacterStudioSectionProps> = ({
  participant,
  existingCharacter,
  initialFocus,
  prefilledPrompt,
  onSaved,
  onGoStoryboard,
}) => {
  const [modeInput, setModeInput] = useState<'selfie_consent' | 'avatar_alternatif'>(
    existingCharacter?.modeInput ?? 'selfie_consent'
  );
  const [imajinasi, setImajinasi] = useState<CharacterImagination>(
    existingCharacter?.imajinasi || ISLAMIC_HERO_PRESETS[0].imajinasi
  );
  const [imajinasiKustom, setImajinasiKustom] = useState(existingCharacter?.imajinasiKustom || '');
  const [namaKarakter, setNamaKarakter] = useState(
    existingCharacter?.namaKarakter || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`
  );
  const [ciriAnak, setCiriAnak] = useState('anak Indonesia kelas 5-9 yang santun, senyum ramah, mata berbinar');
  const [warnaKostum, setWarnaKostum] = useState(ISLAMIC_HERO_PRESETS[0].warna);
  const [propertiAndalan, setPropertiAndalan] = useState(
    existingCharacter?.propertiAndalan || ISLAMIC_HERO_PRESETS[0].properti
  );
  const [kekuatanUtama, setKekuatanUtama] = useState(
    existingCharacter?.kekuatanUtama || ISLAMIC_HERO_PRESETS[0].nilaiUtama
  );
  const [selectedMoodId, setSelectedMoodId] = useState<string>(BANYUWANGI_SCENE_MOODS[0].id);
  const [latarVisual, setLatarVisual] = useState(ISLAMIC_HERO_PRESETS[0].latarCerita);
  const [gayaBusana, setGayaBusana] = useState<'bebas' | 'koko_peci' | 'gamis_kerudung'>(
    ISLAMIC_HERO_PRESETS[0].gayaBusana
  );
  const [selectedDoaId, setSelectedDoaId] = useState<string>('');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(ISLAMIC_HERO_PRESETS[0].id);
  const [heroGenderFilter, setHeroGenderFilter] = useState<'semua' | 'putra' | 'putri'>('semua');
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeApplied, setChallengeApplied] = useState(false);

  const selectedDoa = RAMADHAN_DOA_PRESETS.find((d) => d.id === selectedDoaId) || null;
  const selectedIslamicHero = ISLAMIC_HERO_PRESETS.find((h) => h.id === selectedHeroId) || null;
  const filteredIslamicHeroes = ISLAMIC_HERO_PRESETS.filter(
    (h) => heroGenderFilter === 'semua' || h.gender === heroGenderFilter
  );

  const activeMood =
    BANYUWANGI_SCENE_MOODS.find((m) => m.id === selectedMoodId) || BANYUWANGI_SCENE_MOODS[0];
  const activeChallenge = CHARACTER_CHALLENGES[challengeIdx % CHARACTER_CHALLENGES.length];
  const activeOutfit =
    MODEST_OUTFIT_OPTIONS.find((o) => o.id === gayaBusana) || MODEST_OUTFIT_OPTIONS[0];

  const roleLabel =
    imajinasi === 'Imajinasi Sendiri' && imajinasiKustom.trim()
      ? imajinasiKustom.trim()
      : imajinasi;

  const buildPromptGeminiGambar = (extraChallenge?: string, outfitOverride = activeOutfit) => {
    const refPart =
      modeInput === 'selfie_consent'
        ? 'Gunakan foto selfie yang saya unggah sebagai referensi wajah, rambut, dan ekspresi senyum ramah agar tetap mirip diriku.'
        : `Buat tokoh ${ciriAnak} tanpa memakai foto asli.`;
    const outfitNote = outfitOverride.idPrompt ? ` ${outfitOverride.idPrompt}` : '';
    const challengeNote = extraChallenge ? `, ${extraChallenge}` : '';
    return `${refPart} Ubah menjadi karakter animasi 3D gaya film keluarga Pixar/Disney sebagai ${roleLabel} bernama "${
      namaKarakter.trim() || 'Pahlawan Muda'
    }". Memakai kostum keren bernuansa ${warnaKostum}${outfitNote} sambil membawa ${propertiAndalan} dengan kekuatan ${kekuatanUtama}${challengeNote}. Latar belakang di ${latarVisual} (${activeMood.cahayaKataKunci}), disertai sentuhan cahaya lentera lembut bernuansa hangat menyambut bulan Ramadhan, ramah anak, santun, dan penuh semangat.`;
  };

  const buildPromptGeminiCanvas = (outfitOverride = activeOutfit) => {
    const nama = namaKarakter.trim() || 'Pahlawan Muda';
    const outfitNote = outfitOverride.idPrompt ? ` (${outfitOverride.idPrompt})` : '';
    return `Buatkan lembar desain karakter (Character Design Sheet) untuk tokoh 3D "${nama}" (${roleLabel}) dengan wajah, gaya rambut, dan kostum ${warnaKostum}${outfitNote} + ${propertiAndalan} yang SAMA PERSIS dengan gambar sebelumnya. Tampilkan dalam 3 sudut pandang bersih di latar studio hangat bernuansa Ramadhan lembut: tampak depan tersenyum santun, tampak samping berjalan, dan 2 ekspresi wajah (bersemangat dan kaget lucu).`;
  };

  const buildAnchorPrompt = (outfitOverride = activeOutfit) => {
    const outfitEn = outfitOverride.enPrompt ? `, ${outfitOverride.enPrompt}` : '';
    return `3D Pixar-style animated Indonesian kid ${roleLabel} named ${
      namaKarakter.trim() || `Pahlawan Muda ala ${ISLAMIC_HERO_PRESETS[0].nama}`
    }${outfitEn}, wearing ${warnaKostum} hero outfit with ${propertiAndalan}, polite cheerful smile, subtle warm Ramadhan lantern atmosphere, ${activeMood.cahayaKataKunci}, consistent face and costume`;
  };

  const [promptGambar, setPromptGambar] = useState<string>(prefilledPrompt || buildPromptGeminiGambar());
  const [promptCanvas, setPromptCanvas] = useState<string>(buildPromptGeminiCanvas());
  const [promptKonsistensi, setPromptKonsistensi] = useState<string>(
    existingCharacter?.promptKonsistensi || buildAnchorPrompt()
  );

  const [copiedKey, setCopiedKey] = useState<'' | 'gambar' | 'canvas' | 'anchor'>('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (prefilledPrompt) {
      setPromptGambar(prefilledPrompt);
    }
  }, [prefilledPrompt]);

  useEffect(() => {
    if (existingCharacter) {
      setNamaKarakter(existingCharacter.namaKarakter);
      setImajinasi(existingCharacter.imajinasi);
      if (existingCharacter.imajinasiKustom) setImajinasiKustom(existingCharacter.imajinasiKustom);
      if (existingCharacter.propertiAndalan) setPropertiAndalan(existingCharacter.propertiAndalan);
      if (existingCharacter.kekuatanUtama) setKekuatanUtama(existingCharacter.kekuatanUtama);
      if (existingCharacter.promptKonsistensi) setPromptKonsistensi(existingCharacter.promptKonsistensi);
    }
  }, [existingCharacter]);

  const syncAllPromptsFromFields = (extraChallenge?: string, outfitOverride = activeOutfit) => {
    setPromptGambar(buildPromptGeminiGambar(extraChallenge, outfitOverride));
    setPromptCanvas(buildPromptGeminiCanvas(outfitOverride));
    setPromptKonsistensi(buildAnchorPrompt(outfitOverride));
  };

  const handleSelectOutfit = (outfitId: 'bebas' | 'koko_peci' | 'gamis_kerudung') => {
    setGayaBusana(outfitId);
    const chosen = MODEST_OUTFIT_OPTIONS.find((o) => o.id === outfitId) || MODEST_OUTFIT_OPTIONS[0];
    syncAllPromptsFromFields(challengeApplied ? activeChallenge.tambahanPrompt : undefined, chosen);
  };

  const handleSelectDoaPreset = (doa: RamadhanDoaPreset) => {
    setSelectedDoaId(doa.id);
    setSelectedHeroId('');
    setKekuatanUtama(doa.pesanMoral);
    setLatarVisual(doa.latarCerita);
    const refPart =
      modeInput === 'selfie_consent'
        ? 'Gunakan foto selfie yang saya unggah sebagai referensi wajah, rambut, dan ekspresi senyum ramah agar tetap mirip diriku.'
        : `Buat tokoh ${ciriAnak} tanpa memakai foto asli.`;
    const outfitNote = activeOutfit.idPrompt ? ` ${activeOutfit.idPrompt}` : '';
    const outfitEn = activeOutfit.enPrompt ? `, ${activeOutfit.enPrompt}` : '';
    const challengeNote = challengeApplied ? `, ${activeChallenge.tambahanPrompt}` : '';
    setPromptGambar(
      `${refPart} Ubah menjadi karakter animasi 3D gaya film keluarga Pixar/Disney sebagai ${roleLabel} bernama "${
        namaKarakter.trim() || 'Pahlawan Muda'
      }" yang ${doa.poseKarakterPrompt}. Memakai kostum keren bernuansa ${warnaKostum}${outfitNote} sambil membawa ${propertiAndalan} dengan misi ${doa.pesanMoral}${challengeNote}. Latar belakang di ${doa.latarCerita}, bernuansa hangat Ramadhan, ramah anak, dan cocok untuk kartu edukasi ${doa.judul}.`
    );
    setPromptCanvas(buildPromptGeminiCanvas(activeOutfit));
    setPromptKonsistensi(
      `3D Pixar-style animated Indonesian kid ${roleLabel} named ${
        namaKarakter.trim() || 'Garuda Samudra'
      }${outfitEn}, wearing ${warnaKostum} hero outfit with ${propertiAndalan}, ${doa.flowActionEn}, ${doa.flowLatarEn}, consistent face and costume`
    );
    setStatusMsg(`Tema doa "${doa.judul}" dimasukkan ke pose karakter & prompt!`);
  };

  const handleSelectIslamicHero = (hero: IslamicHeroPreset) => {
    setSelectedHeroId(hero.id);
    setSelectedDoaId('');
    setImajinasi(hero.imajinasi);
    setImajinasiKustom('');
    const nextName = `Pahlawan Muda ala ${hero.nama}`;
    setNamaKarakter(nextName);
    setWarnaKostum(hero.warna);
    setPropertiAndalan(hero.properti);
    setKekuatanUtama(hero.nilaiUtama);
    setGayaBusana(hero.gayaBusana);
    setLatarVisual(hero.latarCerita);
    setChallengeApplied(false);

    const nextOutfit =
      MODEST_OUTFIT_OPTIONS.find((o) => o.id === hero.gayaBusana) || MODEST_OUTFIT_OPTIONS[0];
    const refPart =
      modeInput === 'selfie_consent'
        ? 'Gunakan foto selfie yang saya unggah sebagai referensi wajah, rambut, dan ekspresi senyum ramah agar tetap mirip diriku.'
        : `Buat tokoh ${ciriAnak} tanpa memakai foto asli.`;
    const outfitNote = nextOutfit.idPrompt ? ` ${nextOutfit.idPrompt}` : '';
    const outfitEn = nextOutfit.enPrompt ? `, ${nextOutfit.enPrompt}` : '';

    setPromptGambar(
      `${refPart} Ubah menjadi karakter animasi 3D gaya film keluarga Pixar/Disney sebagai pahlawan muda yang terinspirasi teladan ${hero.nama} (${hero.julukan}) bernama "${nextName}". Tokoh ${hero.posePromptId}, memakai kostum keren bernuansa ${hero.warna}${outfitNote} sambil membawa ${hero.properti}, membawa pesan moral: ${hero.pesanMoral} Latar belakang di ${hero.latarCerita}, ramah anak, santun, tanpa senjata tajam.`
    );
    setPromptCanvas(
      `Buatkan lembar desain karakter (Character Design Sheet) untuk tokoh 3D "${nextName}" (inspirasi ${hero.nama}) dengan wajah, gaya rambut, dan kostum ${hero.warna}${outfitNote ? ` (${nextOutfit.idPrompt})` : ''} + ${hero.properti} yang SAMA PERSIS dengan gambar sebelumnya. Tampilkan dalam 3 sudut pandang bersih di latar studio hangat bernuansa Ramadhan lembut: tampak depan tersenyum santun, tampak samping berjalan, dan 2 ekspresi wajah (bersemangat dan ramah).`
    );
    setPromptKonsistensi(
      `3D Pixar-style animated Indonesian kid hero inspired by ${hero.nama} named ${nextName}${outfitEn}, wearing ${hero.warna} noble outfit with ${hero.properti}, ${hero.flowActionEn}, ${hero.flowLatarEn}, consistent face and costume`
    );
    setStatusMsg(`Teladan "${hero.nama}" terpilih! Pesan moral & prompt karakter sudah siap.`);
  };

  const handleSelectMood = (moodId: string) => {
    const mood = BANYUWANGI_SCENE_MOODS.find((m) => m.id === moodId);
    if (!mood) return;
    setSelectedMoodId(mood.id);
    setLatarVisual(mood.latarTeks);
    const refPart =
      modeInput === 'selfie_consent'
        ? 'Gunakan foto selfie yang saya unggah sebagai referensi wajah, rambut, dan ekspresi senyum ramah agar tetap mirip diriku.'
        : `Buat tokoh ${ciriAnak} tanpa memakai foto asli.`;
    const outfitNote = activeOutfit.idPrompt ? ` ${activeOutfit.idPrompt}` : '';
    const outfitEn = activeOutfit.enPrompt ? `, ${activeOutfit.enPrompt}` : '';
    const challengeNote = challengeApplied ? `, ${activeChallenge.tambahanPrompt}` : '';
    setPromptGambar(
      `${refPart} Ubah menjadi karakter animasi 3D gaya film keluarga Pixar/Disney sebagai ${roleLabel} bernama "${
        namaKarakter.trim() || 'Pahlawan Muda'
      }". Memakai kostum keren bernuansa ${warnaKostum}${outfitNote} sambil membawa ${propertiAndalan} dengan kekuatan ${kekuatanUtama}${challengeNote}. Latar belakang di ${mood.latarTeks} (${mood.cahayaKataKunci}), disertai sentuhan cahaya lentera lembut bernuansa hangat menyambut bulan Ramadhan, ramah anak, santun, dan penuh semangat.`
    );
    setPromptKonsistensi(
      `3D Pixar-style animated Indonesian kid ${roleLabel} named ${
        namaKarakter.trim() || 'Garuda Samudra'
      }${outfitEn}, wearing ${warnaKostum} hero outfit with ${propertiAndalan}, polite cheerful smile, subtle warm Ramadhan lantern atmosphere, ${mood.cahayaKataKunci}, consistent face and costume`
    );
  };

  const handleApplyChallenge = () => {
    setChallengeApplied(true);
    syncAllPromptsFromFields(activeChallenge.tambahanPrompt);
    setStatusMsg(`Tantangan "${activeChallenge.judul}" berhasil dimasukkan ke dalam Prompt A!`);
  };

  const handleRandomIdea = () => {
    if (Math.random() < 0.6) {
      const heroPick = ISLAMIC_HERO_PRESETS[Math.floor(Math.random() * ISLAMIC_HERO_PRESETS.length)];
      handleSelectIslamicHero(heroPick);
      setErrorMsg('');
      return;
    }
    const pick = FUN_IDEAS_BANK[Math.floor(Math.random() * FUN_IDEAS_BANK.length)];
    const mood = BANYUWANGI_SCENE_MOODS.find((m) => m.id === pick.moodId) || BANYUWANGI_SCENE_MOODS[0];
    const nextOutfitId = pick.gayaBusana || 'bebas';
    const nextOutfit =
      MODEST_OUTFIT_OPTIONS.find((o) => o.id === nextOutfitId) || MODEST_OUTFIT_OPTIONS[0];
    setSelectedHeroId('');
    setSelectedDoaId('');
    setNamaKarakter(pick.nama);
    setImajinasi(pick.imajinasi);
    setImajinasiKustom('');
    setWarnaKostum(pick.warna);
    setPropertiAndalan(pick.properti);
    setKekuatanUtama(pick.kekuatan);
    setSelectedMoodId(mood.id);
    setLatarVisual(mood.latarTeks);
    setGayaBusana(nextOutfitId);
    setChallengeApplied(false);

    const refPart =
      modeInput === 'selfie_consent'
        ? 'Gunakan foto selfie yang saya unggah sebagai referensi wajah, rambut, dan ekspresi senyum ramah agar tetap mirip diriku.'
        : `Buat tokoh ${ciriAnak} tanpa memakai foto asli.`;
    const outfitNote = nextOutfit.idPrompt ? ` ${nextOutfit.idPrompt}` : '';
    const outfitEn = nextOutfit.enPrompt ? `, ${nextOutfit.enPrompt}` : '';
    setPromptGambar(
      `${refPart} Ubah menjadi karakter animasi 3D gaya film keluarga Pixar/Disney sebagai ${pick.imajinasi} bernama "${pick.nama}". Memakai kostum keren bernuansa ${pick.warna}${outfitNote} sambil membawa ${pick.properti} dengan kekuatan ${pick.kekuatan}. Latar belakang di ${mood.latarTeks} (${mood.cahayaKataKunci}), disertai sentuhan cahaya lentera lembut bernuansa hangat menyambut bulan Ramadhan, ramah anak, santun, dan penuh semangat.`
    );
    setPromptCanvas(
      `Buatkan lembar desain karakter (Character Design Sheet) untuk tokoh 3D "${pick.nama}" (${pick.imajinasi}) dengan wajah, gaya rambut, dan kostum ${pick.warna}${outfitNote ? ` (${nextOutfit.idPrompt})` : ''} + ${pick.properti} yang SAMA PERSIS dengan gambar sebelumnya. Tampilkan dalam 3 sudut pandang bersih di latar studio hangat bernuansa Ramadhan lembut: tampak depan tersenyum santun, tampak samping berjalan, dan 2 ekspresi wajah (bersemangat dan kaget lucu).`
    );
    setPromptKonsistensi(
      `3D Pixar-style animated Indonesian kid ${pick.imajinasi} named ${pick.nama}${outfitEn}, wearing ${pick.warna} hero outfit with ${pick.properti}, polite cheerful smile, subtle warm Ramadhan lantern atmosphere, ${mood.cahayaKataKunci}, consistent face and costume`
    );
    setStatusMsg(`Ide acak "${pick.nama}" siap! Lihat Poster Film Live dan salin prompt-nya.`);
    setErrorMsg('');
  };

  const handleCopy = async (key: 'gambar' | 'canvas' | 'anchor', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setCopiedKey('');
    }
  };

  const handleSaveCharacterPrompt = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (!participant) {
      setErrorMsg('Sesi peserta sedang disiapkan. Tunggu sebentar lalu coba lagi.');
      return;
    }
    if (!namaKarakter.trim()) {
      setErrorMsg('Tuliskan nama tokohmu terlebih dahulu sebelum menyimpan.');
      return;
    }
    if (imajinasi === 'Imajinasi Sendiri' && !imajinasiKustom.trim()) {
      setErrorMsg('Tuliskan peran imajinasi sendirimu terlebih dahulu.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterId: existingCharacter?.characterId,
          participantId: participant.participantId,
          namaKarakter: namaKarakter.trim(),
          imajinasi,
          imajinasiKustom: imajinasi === 'Imajinasi Sendiri' ? imajinasiKustom.trim() : undefined,
          modeInput,
          avatarDasarId: selectedMoodId,
          persetujuanWali: true,
          kekuatanUtama: kekuatanUtama.trim(),
          deskripsiVisual: promptGambar.trim(),
          detailKostum: `${warnaKostum} · Benda: ${propertiAndalan}`,
          paletWarna: [posterColorA, posterColorB, '#0F172A'],
          kutipanKarakter: `Aku ${namaKarakter.trim()}, siap ${kekuatanUtama.trim()}!`,
          propertiAndalan: propertiAndalan.trim(),
          promptKonsistensi: promptKonsistensi.trim(),
          previewImageUrl: '',
          markCharacterDesignDone: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Gagal menyimpan catatan prompt karakter.');
      } else {
        onSaved(json.character);
        setStatusMsg(
          'Ide & Prompt Karakter tersimpan! Sekarang kamu bisa lanjut ke Storyboard 5 Adegan.'
        );
      }
    } catch {
      setErrorMsg('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  // Prompt Power Meter evaluation
  const lowerPrompt = promptGambar.toLowerCase();
  const powerChecks = [
    {
      label: 'Nama / Peran Tokoh',
      ok: Boolean(namaKarakter.trim()) && lowerPrompt.includes(namaKarakter.trim().toLowerCase()),
    },
    {
      label: 'Warna & Benda Andalan',
      ok: Boolean(warnaKostum.trim()) && Boolean(propertiAndalan.trim()) && lowerPrompt.length > 60,
    },
    {
      label: 'Latar & Pencahayaan',
      ok: lowerPrompt.includes('latar') || lowerPrompt.includes('banyuwangi') || lowerPrompt.includes('light') || lowerPrompt.includes('glow'),
    },
    {
      label: 'Detail Kaya (>=140 huruf)',
      ok: promptGambar.trim().length >= 140,
    },
  ];
  const powerCount = powerChecks.filter((c) => c.ok).length;
  const powerPct = Math.round((powerCount / powerChecks.length) * 100);
  const [posterColorA, posterColorB] = extractPosterColors(
    warnaKostum,
    activeMood.warnaA,
    activeMood.warnaB
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
              {initialFocus === 'character_design'
                ? 'Pos 3 · Bengkel Desain Karakter (Gemini Canvas)'
                : 'Pos 2 · Gerbang Pantai Boom · Selfie to Superhero (Gemini Gambar)'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              Studio Prompt: Selfie to Superhero &amp; Desain Karakter 3D
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-1.5 max-w-3xl leading-relaxed">
              Pilih peran pahlawanmu, lempar dadu ide, atau terima tantangan rahasia—lihat{' '}
              <strong>Poster Film Live</strong> berubah seketika sebelum menyalin prompt ke{' '}
              <strong>Gemini Gambar &amp; Canvas</strong>!
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs sm:text-sm text-emerald-300 font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Aman untuk Anak · Tidak ada foto diunggah ke web ini</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Idea Builder, Mood Cards & Secret Challenge */}
        <div className="lg:col-span-6 space-y-6">
          {/* Secret Imagination Challenge Card */}
          <div className="bg-[#0F172A]/90 border border-amber-400/35 rounded-3xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Kartu Tantangan Rahasia · {activeChallenge.judul}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setChallengeIdx((i) => i + 1);
                  setChallengeApplied(false);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Ambil Tantangan Lain
              </button>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{activeChallenge.misi}</p>
            <button
              type="button"
              onClick={handleApplyChallenge}
              className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                challengeApplied
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>{challengeApplied ? 'Tantangan Sudah Masuk Prompt ✓' : 'Terima Tantangan & Masukkan ke Prompt'}</span>
            </button>
          </div>

          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-white">1. Cara Membuat Tokoh di Gemini Nanti</h3>
              <button
                type="button"
                onClick={handleRandomIdea}
                className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 text-xs sm:text-sm font-bold hover:bg-sky-500/25 transition-colors cursor-pointer"
              >
                <Dices className="w-4 h-4 text-sky-300" />
                <span>Acak Ide Seru</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 bg-[#070B14] border border-white/10 rounded-2xl">
              <button
                type="button"
                onClick={() => setModeInput('selfie_consent')}
                className={`min-h-[46px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  modeInput === 'selfie_consent'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Pakai Foto Selfie (Nanti di Gemini)
              </button>
              <button
                type="button"
                onClick={() => setModeInput('avatar_alternatif')}
                className={`min-h-[46px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  modeInput === 'avatar_alternatif'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Tanpa Foto (Tulis Ciri Tokoh)
              </button>
            </div>

            {modeInput === 'selfie_consent' ? (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs sm:text-sm text-amber-100 leading-relaxed">
                <strong>Catatan Keamanan Anak:</strong> Kamu tidak perlu mengunggah foto di web
                ini. Saat membuka Gemini nanti, unggah foto selfie didampingi guru atau orang tua ya!
              </div>
            ) : (
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                  Ciri Wajah &amp; Rambut Tokoh (Tanpa Foto)
                </label>
                <input
                  type="text"
                  value={ciriAnak}
                  onChange={(e) => setCiriAnak(e.target.value)}
                  className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                />
              </div>
            )}

            <div className="pt-2 border-t border-white/10 space-y-4">
              <h3 className="text-lg font-bold text-white">2. Pilih Peran, Kostum &amp; Suasana Banyuwangi</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {IMAGINATIONS.map((item) => {
                  const active = imajinasi === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setImajinasi(item.label)}
                      className={`min-h-[56px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-400 border-amber-400 text-slate-950'
                          : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-bold">{item.label}</div>
                      <div className={`text-xs mt-0.5 ${active ? 'text-slate-900/85' : 'text-slate-400'}`}>
                        {item.hint}
                      </div>
                    </button>
                  );
                })}
              </div>

              {imajinasi === 'Imajinasi Sendiri' && (
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    Tulis Peran Imajinasi Sendiri
                  </label>
                  <input
                    type="text"
                    value={imajinasiKustom}
                    onChange={(e) => setImajinasiKustom(e.target.value)}
                    placeholder="Contoh: Penjaga Terumbu Karang Robotik dengan Sayap Cahaya"
                    className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    Nama Tokoh
                  </label>
                  <input
                    type="text"
                    value={namaKarakter}
                    onChange={(e) => setNamaKarakter(e.target.value)}
                    placeholder="Contoh: Pahlawan Muda ala Muhammad Al-Fatih"
                    className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    Benda Andalan
                  </label>
                  <input
                    type="text"
                    value={propertiAndalan}
                    onChange={(e) => setPropertiAndalan(e.target.value)}
                    placeholder="Contoh: kompas astrolab bercahaya"
                    className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    3 Warna Kostum
                  </label>
                  <input
                    type="text"
                    value={warnaKostum}
                    onChange={(e) => setWarnaKostum(e.target.value)}
                    className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                    Kekuatan / Misi Kebaikan
                  </label>
                  <input
                    type="text"
                    value={kekuatanUtama}
                    onChange={(e) => setKekuatanUtama(e.target.value)}
                    className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                  />
                </div>
              </div>

              {/* Nuansa Busana Santun & Ramadhan Selector */}
              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-semibold text-slate-200">
                  Nuansa Busana Santun &amp; Ramadhan (Opsional 1 Klik)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {MODEST_OUTFIT_OPTIONS.map((opt) => {
                    const active = gayaBusana === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOutfit(opt.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-400 border-emerald-400 text-slate-950'
                            : 'bg-[#070B14]/75 border-white/15 text-slate-200 hover:bg-white/5'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 1-Click Ramadhan Prayer Pose & Theme Selector */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-[#070B14]/80 border border-emerald-400/25">
                <label className="block text-xs sm:text-sm font-semibold text-emerald-300">
                  Pose &amp; Tema Doa Selama Ramadhan (Opsional 1 Klik)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {RAMADHAN_DOA_PRESETS.map((doa) => {
                    const active = selectedDoaId === doa.id;
                    return (
                      <button
                        key={doa.id}
                        type="button"
                        onClick={() => handleSelectDoaPreset(doa)}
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
                  <div className="p-3 rounded-xl bg-[#0F172A] border border-white/10 space-y-1 mt-1">
                    <div className="text-right font-semibold text-base text-amber-200 leading-loose" dir="rtl">
                      {selectedDoa.arab}
                    </div>
                    <div className="text-xs font-semibold text-emerald-300">{selectedDoa.latin}</div>
                    <div className="text-xs text-slate-300">{selectedDoa.arti}</div>
                  </div>
                )}
              </div>

              {/* 1-Click Islamic Historical Heroes & Moral Lesson Presets */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-[#070B14]/85 border border-amber-400/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs sm:text-sm font-semibold text-amber-300">
                    Teladan Pahlawan Islam &amp; Pesan Moral (14 Tokoh Putra &amp; Putri)
                  </label>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0F172A] border border-white/10">
                    {([
                      { id: 'semua', label: 'Semua' },
                      { id: 'putra', label: 'Putra' },
                      { id: 'putri', label: 'Putri' },
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setHeroGenderFilter(tab.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          heroGenderFilter === tab.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                  {filteredIslamicHeroes.map((hero) => {
                    const active = selectedHeroId === hero.id;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => handleSelectIslamicHero(hero)}
                        className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-400 border-amber-400 text-slate-950 font-bold'
                            : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{hero.nama}</div>
                        <div className={`text-[11px] truncate ${active ? 'text-slate-900/80' : 'text-slate-400'}`}>
                          {hero.julukan}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {selectedIslamicHero && (
                  <div className="p-3 rounded-xl bg-[#0F172A] border border-amber-400/25 space-y-1">
                    <div className="text-xs font-bold text-amber-300">
                      Pesan Moral · {selectedIslamicHero.nama} ({selectedIslamicHero.julukan})
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {selectedIslamicHero.pesanMoral}
                    </p>
                  </div>
                )}
              </div>

              {/* Banyuwangi & Ramadhan Scene Mood Picker */}
              <div className="space-y-2.5">
                <label className="text-xs sm:text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-sky-400" />
                  <span>Pilih Suasana Banyuwangi &amp; Ramadhan (1 Klik Ganti Pencahayaan)</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {BANYUWANGI_SCENE_MOODS.map((mood) => {
                    const picked = selectedMoodId === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => handleSelectMood(mood.id)}
                        className={`min-h-[60px] p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                          picked
                            ? 'border-amber-400 bg-amber-400/15'
                            : 'border-white/15 bg-[#070B14]/75 hover:bg-white/5'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-lg shrink-0 border border-white/25"
                          style={{
                            background: `linear-gradient(135deg, ${mood.warnaA}, ${mood.warnaB})`,
                          }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-white truncate">
                            {mood.judul}
                          </div>
                          <div className="text-xs text-slate-300 truncate">{mood.subjudul}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-200 mb-1.5">
                  Teks Latar Tempat (Bisa Diedit Sendiri)
                </label>
                <input
                  type="text"
                  value={latarVisual}
                  onChange={(e) => setLatarVisual(e.target.value)}
                  className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#070B14] text-slate-100 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={() => syncAllPromptsFromFields(challengeApplied ? activeChallenge.tambahanPrompt : undefined)}
                className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Susun Ulang ke Kotak Prompt &amp; Poster Live</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Movie Poster + Prompt Power Meter + 2 Prompts + Guide */}
        <div className="lg:col-span-6 space-y-6">
          {/* Live Cinema Concept Poster Preview */}
          <div
            className="relative rounded-3xl overflow-hidden border border-white/15 p-6 sm:p-7 space-y-4"
            style={{
              background: `linear-gradient(145deg, #070B14 15%, ${posterColorA}55 60%, ${posterColorB}40 100%)`,
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-mono text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Film className="w-4 h-4" />
                <span>PRATINJAU POSTER FILM LIVE</span>
              </span>
              <span>{activeMood.judul}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pt-1">
              <div className="sm:col-span-4 flex items-center justify-center">
                <svg viewBox="0 0 140 140" className="w-32 h-32 rounded-2xl border border-white/20 bg-[#070B14]/70" role="img" aria-label="Lambang Pahlawan Live">
                  <defs>
                    <linearGradient id="posterShield" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={posterColorA} />
                      <stop offset="100%" stopColor={posterColorB} />
                    </linearGradient>
                  </defs>
                  <circle cx="70" cy="70" r="48" fill="url(#posterShield)" opacity="0.22" />
                  <path
                    d="M70 20 L108 38 V74 C108 98 90 114 70 122 C50 114 32 98 32 74 V38 Z"
                    fill="url(#posterShield)"
                    stroke="#FFFFFF"
                    strokeOpacity="0.45"
                    strokeWidth="2.5"
                  />
                  {gayaBusana !== 'bebas' ||
                  selectedMoodId === 'masjid_blambangan' ||
                  selectedMoodId === 'kampung_berkah' ? (
                    <g fill="#FFFFFF">
                      <path d="M74 44 A22 22 0 1 0 92 80 A18 18 0 1 1 74 44 Z" />
                      <polygon points="84,54 86,60 92,60 87,64 89,70 84,66 79,70 81,64 76,60 82,60" />
                    </g>
                  ) : (
                    <polygon
                      points="70,42 77,60 96,60 81,71 86,89 70,79 54,89 59,71 44,60 63,60"
                      fill="#FFFFFF"
                    />
                  )}
                </svg>
              </div>
              <div className="sm:col-span-8 space-y-2">
                <div className="text-xs font-semibold text-sky-300">
                  {roleLabel} · Karya {participant?.nama || 'Kreator Muda'}
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                  Petualangan {namaKarakter.trim() || 'Pahlawan Muda'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  Membawa <strong>{propertiAndalan || 'benda andalan'}</strong> untuk{' '}
                  {kekuatanUtama || 'menolong sesama'} di <strong>{latarVisual}</strong>.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs text-slate-300">Warna Kostum:</span>
                  <span
                    className="w-5 h-5 rounded-md border border-white/30"
                    style={{ backgroundColor: posterColorA }}
                  />
                  <span
                    className="w-5 h-5 rounded-md border border-white/30"
                    style={{ backgroundColor: posterColorB }}
                  />
                  <span className="text-xs text-slate-300 truncate">{warnaKostum}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#0F172A]/90 border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span>3. Hasil Prompt Siap Pakai di Gemini</span>
              </h3>
              <a
                href="https://gemini.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 border border-sky-400/35 text-sky-200 text-xs font-bold hover:bg-sky-500/30 transition-colors whitespace-nowrap"
              >
                <span>Buka Gemini</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Prompt Power Meter */}
            <div className="p-4 rounded-2xl bg-[#070B14]/85 border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-white">
                  Meteran Kekuatan Prompt
                </span>
                <span
                  className={`text-xs sm:text-sm font-bold tabular-nums ${
                    powerCount === 4 ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {powerCount === 4 ? 'Prompt Siap Tayang! (4/4)' : `Kekuatan ${powerCount} / 4`}
                </span>
              </div>
              <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    powerCount === 4 ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${Math.max(8, powerPct)}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {powerChecks.map((chk) => (
                  <div
                    key={chk.label}
                    className={`flex items-center gap-1.5 ${
                      chk.ok ? 'text-emerald-300 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{chk.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Prompt A: Selfie to Superhero (Gemini Gambar) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs sm:text-sm font-bold text-amber-300">
                  Prompt A · Selfie to Superhero (Untuk Gemini Gambar)
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy('gambar', promptGambar)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
                >
                  {copiedKey === 'gambar' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'gambar' ? 'Prompt A Tersalin!' : 'Salin Prompt A'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={promptGambar}
                onChange={(e) => setPromptGambar(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-white/15 bg-[#070B14] font-mono text-xs sm:text-sm text-sky-200 leading-relaxed"
              />
            </div>

            {/* Prompt B: Character Design Sheet (Gemini Canvas) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  <span>Prompt B · Lembar Desain Karakter (Untuk Gemini Canvas)</span>
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy('canvas', promptCanvas)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
                >
                  {copiedKey === 'canvas' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'canvas' ? 'Prompt B Tersalin!' : 'Salin Prompt B'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={promptCanvas}
                onChange={(e) => setPromptCanvas(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-white/15 bg-[#070B14] font-mono text-xs sm:text-sm text-emerald-200 leading-relaxed"
              />
            </div>

            {/* Character Anchor Prompt */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs sm:text-sm font-bold text-slate-200">
                  Kalimat Kunci Karakter (Dibawa ke Storyboard &amp; Google Flow)
                </label>
                <button
                  type="button"
                  onClick={() => handleCopy('anchor', promptKonsistensi)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-slate-200 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                >
                  {copiedKey === 'anchor' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'anchor' ? 'Tersalin!' : 'Salin Kunci'}</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={promptKonsistensi}
                onChange={(e) => setPromptKonsistensi(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-white/15 bg-[#070B14] font-mono text-xs sm:text-sm text-amber-200 leading-relaxed"
              />
            </div>

            {errorMsg && (
              <div role="alert" className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs sm:text-sm font-medium text-rose-200">
                {errorMsg}
              </div>
            )}
            {statusMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs sm:text-sm font-medium text-emerald-200">
                {statusMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveCharacterPrompt}
                className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Ide & Prompt Karakter'}</span>
              </button>
              <button
                type="button"
                onClick={onGoStoryboard}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-amber-400 text-slate-950 text-sm sm:text-base font-bold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <span>Lanjut ke Storyboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
