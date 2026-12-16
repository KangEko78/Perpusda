import type { AvatarPreset, CharacterImagination, LearningStageId, QuizQuestion, SpeakerId, SpeakerModule } from '../types/studio.ts';

export const LEARNING_STAGES: {
  id: LearningStageId;
  nomor: string;
  judul: string;
  singkat: string;
  hari: string;
}[] = [
  { id: 'diagnosis', nomor: '01', judul: 'Diagnosis Awal', singkat: 'Ukur bekal awal & minat', hari: 'Hari 1' },
  { id: 'selfie_superhero', nomor: '02', judul: 'Selfie to Superhero', singkat: 'Template prompt karakter 3D', hari: 'Hari 1' },
  { id: 'character_design', nomor: '03', judul: 'Character Design', singkat: 'Kunci kostum & prompt anchor', hari: 'Hari 1' },
  { id: 'storyboard', nomor: '04', judul: 'Storyboard 5 Adegan', singkat: 'Modifikasi prompt 5 adegan', hari: 'Hari 1' },
  { id: 'google_flow', nomor: '05', judul: 'Google Flow', singkat: 'Prompt video & gerak kamera', hari: 'Hari 2' },
  { id: 'video_editing', nomor: '06', judul: 'Video Editing', singkat: 'Susun klip, audio & teks', hari: 'Hari 2' },
  { id: 'presentasi', nomor: '07', judul: 'Presentasi Karya', singkat: 'Siapkan pitch & tayangan', hari: 'Hari 2' },
  { id: 'evaluasi', nomor: '08', judul: 'Evaluasi Akhir', singkat: 'Posttest & refleksi belajar', hari: 'Hari 2' },
];

export function isStageUnlocked(
  stageId: LearningStageId,
  completedStages: LearningStageId[]
): boolean {
  const idx = LEARNING_STAGES.findIndex((s) => s.id === stageId);
  if (idx <= 0) return true; // Pos 01 (diagnosis) selalu terbuka sebagai titik awal
  for (let i = 0; i < idx; i++) {
    if (!completedStages.includes(LEARNING_STAGES[i].id)) {
      return false;
    }
  }
  return true;
}

export function getNextUnlockedStage(completedStages: LearningStageId[]) {
  return (
    LEARNING_STAGES.find((s) => !completedStages.includes(s.id)) ||
    LEARNING_STAGES[LEARNING_STAGES.length - 1]
  );
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'avatar_superhero_nusantara',
    nama: 'Surya Nusantara',
    imajinasiDefault: 'Superhero',
    imageUrl: '/src/assets/images/avatar_superhero_nusantara_1797160704667.jpg',
    warnaUtama: '#0284C7',
    warnaSekunder: '#F59E0B',
    deskripsiSingkat: 'Pahlawan energi surya dengan jubah biru-emas berlogo Garuda geometris.',
  },
  {
    id: 'avatar_eco_guardian',
    nama: 'Rimba Lestari',
    imajinasiDefault: 'Pahlawan Lingkungan',
    imageUrl: '/src/assets/images/avatar_eco_guardian_1797160705965.jpg',
    warnaUtama: '#059669',
    warnaSekunder: '#EAB308',
    deskripsiSingkat: 'Penjaga hutan dan pantai Banyuwangi dengan lencana daun bercahaya.',
  },
  {
    id: 'avatar_space_explorer',
    nama: 'Bintang Orbit',
    imajinasiDefault: 'Penjelajah Antariksa',
    imageUrl: '/src/assets/images/avatar_space_explorer_1797160705416.jpg',
    warnaUtama: '#2563EB',
    warnaSekunder: '#F97316',
    deskripsiSingkat: 'Penjelajah ruang angkasa muda dengan baju antariksa putih-biru-oranye.',
  },
  {
    id: 'avatar_cyber_knight',
    nama: 'Satria Batik',
    imajinasiDefault: 'Ksatria Masa Depan',
    imageUrl: '/src/assets/images/avatar_cyber_knight_1797160707219.jpg',
    warnaUtama: '#0D9488',
    warnaSekunder: '#D97706',
    deskripsiSingkat: 'Ksatria teknologi masa depan dengan zirah ringan bermotif batik bercahaya.',
  },
  {
    id: 'avatar_fantasy_weaver',
    nama: 'Laras Imaji',
    imajinasiDefault: 'Karakter Fantasi',
    warnaUtama: '#4F46E5',
    warnaSekunder: '#F59E0B',
    deskripsiSingkat: 'Seniman fantasi pembawa kuas cahaya yang menghidupkan gambar menjadi animasi.',
  },
];

export interface PromptTemplateLab {
  judulLab: string;
  tujuanLiterasi: string;
  targetStage: LearningStageId;
  tombolStudioLabel: string;
  templateAwal: string;
  variabel: { label: string; placeholder: string; defaultVal: string }[];
  panduanModifikasi: string[];
}

export const SPEAKER_PROMPT_LABS: Record<SpeakerId, PromptTemplateLab> = {
  sumarli: {
    judulLab: 'Lab Literasi Prompt Ideasi & Storyboard 5 Adegan',
    tujuanLiterasi: 'Siswa berlatih mengubah kalimat ide biasa menjadi prompt cerita terstruktur (Who + Where + Problem + Value) secara mandiri di perangkatnya.',
    targetStage: 'storyboard',
    tombolStudioLabel: 'Lanjut Praktik di Storyboard',
    variabel: [
      { label: 'Nama & Peran Tokoh', placeholder: 'Pahlawan Muda ala Muhammad Al-Fatih', defaultVal: 'Pahlawan Muda ala Muhammad Al-Fatih (Pemimpin Muda & Ahli Strategi)' },
      { label: 'Lokasi Banyuwangi', placeholder: 'Pantai Boom / Kawah Ijen', defaultVal: 'Pelataran taman edukasi dan pelabuhan Pantai Boom Banyuwangi dengan cahaya lentera senja Ramadhan' },
      { label: 'Masalah Utama', placeholder: 'masalah lingkungan atau sosial', defaultVal: 'kegiatan bersih pantai hampir gagal karena jalur pengangkutan terhambat, sehingga perlu rencana cerdas dan kerja sama tim' },
      { label: 'Pesan Kebaikan', placeholder: 'pesan moral teladan tokoh', defaultVal: 'Meneladani Muhammad Al-Fatih: bermimpi besar, rajin belajar berbagai ilmu, menjaga shalat, dan pantang menyerah saat menghadapi tantangan' },
    ],
    templateAwal:
      'Buatkan alur cerita animasi anak 5 adegan (Introduction, The Problem, The Challenge, The Action, The Resolution) dengan tokoh [Nama & Peran Tokoh] di [Lokasi Banyuwangi]. Masalahnya adalah [Masalah Utama]. Tonjolkan nilai [Pesan Kebaikan] dengan sentuhan akhlak santun dan nuansa hangat menyambut bulan Ramadhan, bahasa ramah anak kelas 5-9, serta akhiri tiap adegan dengan prompt video singkat.',
    panduanModifikasi: [
      'Ganti bagian dalam tanda kurung siku [...] atau pilih langsung salah satu dari 14 Tokoh Pahlawan Islam di atas.',
      'Tambahkan suasana emosi (misalnya: ceria, penuh semangat, hangat) agar AI paham nuansa ceritanya.',
      'Menyambut Ramadhan: kamu juga bisa memilih pesan kebaikan seperti jujur, berbagi takjil ramah lingkungan, dan anti-hoaks!',
      'Salin prompt hasil modifikasimu ke AI di perangkatmu atau bawa ke Studio Storyboard.',
    ],
  },
  ahmad_andy: {
    judulLab: 'Lab Literasi Prompt Selfie to Superhero & Character Design',
    tujuanLiterasi: 'Siswa memahami cara menulis prompt visual yang presisi (Subjek + Gaya 3D + Kostum + Warna + Properti + Latar) sehingga hasil karakter konsisten.',
    targetStage: 'selfie_superhero',
    tombolStudioLabel: 'Buka Studio Selfie to Superhero',
    variabel: [
      { label: 'Imajinasi Karakter', placeholder: 'Ksatria Masa Depan ala Muhammad Al-Fatih', defaultVal: 'Ksatria Masa Depan terinspirasi Muhammad Al-Fatih' },
      { label: 'Ciri Wajah / Rambut', placeholder: 'anak Indonesia ceria rambut rapi', defaultVal: 'anak Indonesia usia 12 tahun, senyum santun ramah, rambut rapi' },
      { label: 'Kostum & 3 Warna', placeholder: 'hijau zamrud, kuning emas, dan putih mutiara', defaultVal: 'busana santun hijau zamrud aksen batik, kuning emas, dan putih mutiara' },
      { label: 'Properti Andalan', placeholder: 'kompas astrolab bercahaya', defaultVal: 'kompas astrolab bercahaya dan gulungan peta strategi' },
    ],
    templateAwal:
      'Ubah referensi foto/avatar menjadi karakter animasi 3D Pixar-style sebagai [Imajinasi Karakter]. Ciri fisik: [Ciri Wajah / Rambut]. Memakai [Kostum & 3 Warna] sambil membawa [Properti Andalan]. Latar studio cerah bernuansa pantai Banyuwangi dengan cahaya lentera senja yang hangat menyambut Ramadhan, ramah anak dan santun.',
    panduanModifikasi: [
      'Pastikan hanya menyebut maksimal 3 warna utama agar desain karakter tidak terlalu ramai.',
      'Untuk nuansa Ramadhan santun, kamu bisa menambahkan detail seperti baju koko batik, gamis futuristik, peci modern, kerudung anggun, atau lentera bercahaya.',
      'Salin kalimat "Ciri fisik + Kostum" sebagai Character Anchor Prompt di seluruh adegan nanti.',
    ],
  },
  eko_widodo: {
    judulLab: 'Lab Literasi Prompt Google Flow (Text & Frames to Video)',
    tujuanLiterasi: 'Siswa berlatih menyusun prompt video berbahasa jelas dengan memadukan aksi tunggal, gerakan kamera, dan kunci konsistensi visual.',
    targetStage: 'google_flow',
    tombolStudioLabel: 'Buka Google Flow Studio',
    variabel: [
      { label: 'Character Anchor', placeholder: '3D kid hero inspired by Muhammad Al-Fatih', defaultVal: '3D Pixar-style Indonesian kid hero inspired by Muhammad Al-Fatih wearing emerald green batik vest, peci cap, and gold-white outfit' },
      { label: 'Aksi Tunggal', placeholder: 'holding glowing astrolabe compass', defaultVal: 'holding a glowing brass astrolabe compass and pointing forward with calm confident smile' },
      { label: 'Latar & Cahaya', placeholder: 'Banyuwangi coastline, warm twilight', defaultVal: 'scenic Banyuwangi harbor at warm golden Ramadhan twilight with gentle glowing lanterns' },
      { label: 'Gerakan Kamera', placeholder: 'Smooth Dolly In / Tracking Shot', defaultVal: 'Smooth Tracking Shot following the hero forward' },
    ],
    templateAwal:
      '[Character Anchor], [Aksi Tunggal], set in [Latar & Cahaya], crisp 3D animation texture, warm peaceful Ramadhan lantern atmosphere, consistent character outfit and face, [Gerakan Kamera].',
    panduanModifikasi: [
      'Gunakan 1 aksi saja per klip 5 detik agar gerakan karakter di Google Flow tidak berubah-ubah.',
      'Pilih mode Frames to Video saat mengunggah gambar karakter hasil desainmu, lalu tempel prompt yang sudah dimodifikasi ini.',
      'Ubah kata kamera di bagian akhir (misal: Slow Pan Right, Dolly In, Gentle Orbit) untuk variasi adegan.',
    ],
  },
  charisma_w: {
    judulLab: 'Lab Literasi Prompt Narasi, Subtitel & Presentasi Video',
    tujuanLiterasi: 'Siswa menyusun prompt untuk membuat naskah narasi singkat, subtitel ramah penonton, serta skrip presentasi 2 menit untuk karyanya.',
    targetStage: 'video_editing',
    tombolStudioLabel: 'Buka Lab Video Editing',
    variabel: [
      { label: 'Judul Film', placeholder: 'Teladan Muhammad Al-Fatih Muda', defaultVal: 'Teladan Muhammad Al-Fatih: Pemimpin Muda & Ahli Strategi' },
      { label: 'Durasi Total', placeholder: '25–30 detik', defaultVal: '26 detik (5 klip adegan)' },
      { label: 'Gaya Musik & Suara', placeholder: 'nasyid akustik lembut', defaultVal: 'nasyid akustik penuh semangat volume 20% di bawah suara narator' },
      { label: 'Pesan Penutup', placeholder: 'pesan moral untuk penonton', defaultVal: 'Meneladani Muhammad Al-Fatih: bermimpi besar, rajin belajar, menjaga ibadah, dan pantang menyerah menyambut Ramadhan' },
    ],
    templateAwal:
      'Buatkan naskah narasi voiceover ramah anak berdurasi [Durasi Total] untuk film animasi berjudul "[Judul Film]" dengan sentuhan salam santun dan semangat kebaikan menyambut bulan Ramadhan. Bagi menjadi 5 kalimat singkat sesuai 5 adegan, sertakan saran timing subtitel, nuansa [Gaya Musik & Suara], dan kalimat penutup: "[Pesan Penutup]".',
    panduanModifikasi: [
      'Sesuaikan jumlah kata narasi dengan durasi tiap klip (sekitar 8–12 kata untuk klip 5 detik).',
      'Salin naskah hasil AI untuk direkam sebagai voiceover di aplikasi editing video pilihanmu.',
      'Lanjutkan ke Lab Video Editing untuk mengatur urutan durasi klip dan checklist ekspor.',
    ],
  },
};

export const PRETEST_QUESTIONS: QuizQuestion[] = [
  {
    id: 'pre_1',
    topik: 'Literasi AI & Generative AI',
    pertanyaan: 'Apa yang dimaksud dengan Generative AI (AI Generatif)?',
    pilihan: [
      'Program yang hanya menyalin file dari satu folder ke folder lain',
      'Kecerdasan buatan yang dapat menghasilkan teks, gambar, suara, atau video baru dari instruksi',
      'Mesin pencari yang hanya menampilkan daftar alamat situs web',
      'Kamera khusus untuk merekam video beresolusi tinggi',
    ],
    jawabanBenar: 1,
    penjelasan: 'Generative AI mempelajari pola dari data untuk menciptakan karya baru seperti gambar, cerita, dan video sesuai prompt.',
  },
  {
    id: 'pre_2',
    topik: 'Prompt Engineering',
    pertanyaan: 'Manakah contoh prompt yang paling baik agar AI menghasilkan gambar karakter yang jelas?',
    pilihan: [
      'Buatkan gambar anak keren.',
      'Gambar anak SD.',
      'Karakter animasi 3D siswa Indonesia memakai jaket hijau penjelajah lingkungan, tersenyum di tepi pantai Banyuwangi saat matahari terbit, pencahayaan hangat.',
      'Anak, pantai, bagus, cepat.',
    ],
    jawabanBenar: 2,
    penjelasan: 'Prompt yang spesifik menyebutkan subjek, gaya visual, pakaian, latar tempat, dan pencahayaan akan menghasilkan gambar lebih akurat.',
  },
  {
    id: 'pre_3',
    topik: 'Desain Grafis',
    pertanyaan: 'Mengapa pemilihan palet warna yang serasi penting dalam desain poster atau karakter anak?',
    pilihan: [
      'Agar ukuran file gambar menjadi lebih kecil saat disimpan',
      'Supaya informasi mudah dibaca, karakter mudah dikenali, dan suasana emosi tersampaikan',
      'Karena komputer hanya bisa menampilkan maksimal dua warna',
      'Agar gambar bisa langsung diputar menjadi lagu',
    ],
    jawabanBenar: 1,
    penjelasan: 'Palet warna yang terencana memperkuat identitas karakter serta membantu audiens membaca pesan visual dengan nyaman.',
  },
  {
    id: 'pre_4',
    topik: 'Character Design',
    pertanyaan: 'Apa tujuan utama menjaga "konsistensi karakter" dalam proyek animasi multi-adegan?',
    pilihan: [
      'Supaya penonton tetap mengenali tokoh yang sama dari adegan pertama hingga akhir',
      'Agar warna baju tokoh selalu berubah-ubah di setiap adegan',
      'Supaya tokoh tidak perlu memiliki nama atau sifat',
      'Agar setiap adegan menggunakan tokoh yang berbeda-beda',
    ],
    jawabanBenar: 0,
    penjelasan: 'Konsistensi ciri wajah, gaya rambut, warna kostum, dan aksesori membuat cerita animasi terasa menyatu dan profesional.',
  },
  {
    id: 'pre_5',
    topik: 'Storyboard & Animasi',
    pertanyaan: 'Dalam struktur cerita 5 adegan, apa fungsi dari bagian "The Problem" (Masalah)?',
    pilihan: [
      'Menampilkan ucapan terima kasih di akhir video',
      'Memperkenalkan konflik atau kejadian penting yang harus diselesaikan tokoh utama',
      'Menjelaskan cara menginstal aplikasi editing video',
      'Menampilkan kredit nama pembuat film sebelum cerita dimulai',
    ],
    jawabanBenar: 1,
    penjelasan: 'Bagian The Problem memicu alur cerita karena tokoh utama menghadapi situasi atau masalah yang perlu diatasi.',
  },
  {
    id: 'pre_6',
    topik: 'Storyboard & Animasi',
    pertanyaan: 'Gerakan kamera "Tracking Shot" dalam pembuatan video animasi berarti kamera...',
    pilihan: [
      'Dimatikan sepenuhnya selama adegan berlangsung',
      'Bergerak mengikuti langkah atau perpindahan karakter utama',
      'Berputar acak hingga gambar menjadi kabur',
      'Hanya memotret langit tanpa memperlihatkan tokoh',
    ],
    jawabanBenar: 1,
    penjelasan: 'Tracking shot membuat kamera ikut bergerak sejajar atau mengikuti karakter yang berlari, berjalan, atau terbang.',
  },
  {
    id: 'pre_7',
    topik: 'Video Editing',
    pertanyaan: 'Apa fungsi utama "transisi" dan "musik latar" saat menyunting klip animasi?',
    pilihan: [
      'Menghapus suara dialog tokoh utama seluruhnya',
      'Menghubungkan antaradegan dengan halus dan membangun emosi penonton',
      'Mengubah format video menjadi dokumen teks',
      'Memperpanjang video menjadi kosong tanpa gambar',
    ],
    jawabanBenar: 1,
    penjelasan: 'Transisi menjaga perpindahan adegan terasa mulus, sementara musik latar memperkuat suasana tegang, ceria, atau haru.',
  },
  {
    id: 'pre_8',
    topik: 'Prompt Engineering',
    pertanyaan: 'Jika ingin menganimasikan gambar karakter yang sudah jadi di Google Flow, fitur mana yang paling tepat?',
    pilihan: [
      'Frames to Video dengan mengunggah gambar karakter sebagai acuan frame',
      'Spreadsheet Calculator',
      'Hanya mengetikkan satu kata tanpa deskripsi gerakan',
      'Mengubah gambar menjadi file audio MP3',
    ],
    jawabanBenar: 0,
    penjelasan: 'Frames to Video memakai gambar referensi sebagai frame awal/acuan sehingga penampilan karakter lebih terjaga saat bergerak.',
  },
  {
    id: 'pre_9',
    topik: 'Etika AI',
    pertanyaan: 'Manakah sikap yang BENAR terkait etika AI dan keamanan data pribadi anak?',
    pilihan: [
      'Mengunggah foto teman tanpa izin untuk dijadikan bahan lelucon',
      'Meminta izin orang tua/wali sebelum mengunggah foto pribadi dan tidak membagikan alamat rumah ke AI',
      'Mengaku karya buatan AI sepenuhnya sebagai gambar tangan tanpa jujur berkolaborasi',
      'Membagikan password akun sekolah ke dalam kolom prompt AI',
    ],
    jawabanBenar: 1,
    penjelasan: 'Anak harus melindungi data pribadi, meminta persetujuan orang tua/wali untuk foto, dan menghormati privasi orang lain.',
  },
  {
    id: 'pre_10',
    topik: 'Etika AI',
    pertanyaan: 'Bagaimana peran manusia yang ideal saat berkarya dengan bantuan AI?',
    pilihan: [
      'Manusia menjadi sutradara ide, kurator etika, dan penyunting akhir karya',
      'Menyerahkan semua keputusan tanpa memeriksa apakah hasilnya aman dan masuk akal',
      'Meniru persis karya teman lalu mengganti namanya saja',
      'Menggunakan AI untuk membuat konten yang merugikan orang lain',
    ],
    jawabanBenar: 0,
    penjelasan: 'AI adalah alat bantu kreatif; imajinasi, nilai moral, dan sentuhan akhir tetap dipimpin oleh kreatornya.',
  },
];

export const POSTTEST_QUESTIONS: QuizQuestion[] = [
  {
    id: 'post_1',
    topik: 'Literasi AI & Generative AI',
    pertanyaan: 'Mengapa AI Generatif dapat membantu siswa membuat animasi lebih cepat, namun tetap membutuhkan ide siswa?',
    pilihan: [
      'Karena AI hanya bekerja jika komputer tidak tersambung internet',
      'Karena AI mengeksekusi visual sesuai arahan kreatif, pesan cerita, dan nilai yang dirancang siswa',
      'Karena AI otomatis mengetahui isi hati siswa tanpa diberi prompt',
      'Karena animasi tidak memerlukan cerita sama sekali',
    ],
    jawabanBenar: 1,
    penjelasan: 'AI mempercepat visualisasi, sedangkan ide orisinal, karakter, dan pesan moral berasal dari kreativitas siswa.',
  },
  {
    id: 'post_2',
    topik: 'Prompt Engineering',
    pertanyaan: 'Urutan komponen prompt video yang lengkap untuk menghasilkan klip animasi terarah adalah...',
    pilihan: [
      'Warna acak + angka rahasia + nama file',
      'Subjek karakter konsisten + aksi/gerakan + latar tempat + pencahayaan + gerakan kamera',
      'Nama sekolah + tanggal lahir + kata sifat saja',
      'Judul film saja tanpa menjelaskan isi adegan',
    ],
    jawabanBenar: 1,
    penjelasan: 'Menyertakan subjek, aksi, latar, pencahayaan, dan kamera membantu model video menghasilkan gerakan yang sesuai storyboard.',
  },
  {
    id: 'post_3',
    topik: 'Desain Grafis',
    pertanyaan: 'Dalam tata letak kartu karakter atau poster digital, mengapa hierarki visual (judul jelas, fokus tokoh, ruang lega) penting?',
    pilihan: [
      'Agar mata penonton langsung tertuju pada tokoh utama dan pesan intinya tidak tenggelam',
      'Supaya seluruh layar penuh sesak dengan teks kecil',
      'Agar semua elemen berwarna abu-abu polos',
      'Supaya ukuran layar mengecil otomatis',
    ],
    jawabanBenar: 0,
    penjelasan: 'Hierarki visual mengatur perhatian penonton sehingga judul, tokoh utama, dan informasi pendukung mudah dipahami.',
  },
  {
    id: 'post_4',
    topik: 'Character Design',
    pertanyaan: 'Saat menulis deskripsi karakter di lima adegan berbeda, cara terbaik menjaga tampilan tokoh tetap sama adalah...',
    pilihan: [
      'Mengganti warna kostum setiap kali berganti adegan',
      'Menyalin kalimat ciri khas fisik, warna kostum, dan aksesori tokoh secara identik di setiap prompt adegan',
      'Menghapus deskripsi karakter pada adegan ke-3 hingga ke-5',
      'Mengubah usia karakter dari anak-anak menjadi kakek di adegan ke-2',
    ],
    jawabanBenar: 1,
    penjelasan: 'Menggunakan blok deskripsi karakter yang konsisten (character anchor prompt) menjaga identitas tokoh di seluruh adegan.',
  },
  {
    id: 'post_5',
    topik: 'Storyboard & Animasi',
    pertanyaan: 'Pada struktur Storyboard 5 adegan, bagian mana yang menunjukkan puncak usaha tokoh menyelesaikan masalah?',
    pilihan: [
      'Introduction',
      'The Action',
      'Daftar pustaka',
      'Penutup layar hitam',
    ],
    jawabanBenar: 1,
    penjelasan: 'The Action menampilkan tindakan nyata dan puncak perjuangan tokoh mengatasi tantangan sebelum menuju The Resolution.',
  },
  {
    id: 'post_6',
    topik: 'Storyboard & Animasi',
    pertanyaan: 'Jika kamu ingin menampilkan keindahan pemandangan Gunung Ijen dan laut Banyuwangi secara luas di adegan pembuka, sudut kamera yang tepat adalah...',
    pilihan: [
      'Extreme Close-Up pada sepatu tokoh',
      'Wide Establishing Shot dengan Pan perlahan',
      'Kamera menatap lantai kayu saja',
      'Zoom sangat cepat hingga latar belakang tidak terlihat',
    ],
    jawabanBenar: 1,
    penjelasan: 'Wide Establishing Shot memperkenalkan suasana dan lokasi cerita kepada penonton secara menyeluruh.',
  },
  {
    id: 'post_7',
    topik: 'Video Editing',
    pertanyaan: 'Saat menyusun lima klip hasil Google Flow di editor video, apa yang sebaiknya diperiksa sebelum mengekspor video final?',
    pilihan: [
      'Urutan adegan 1–5 sesuai alur, kejelasan teks/subtitel, keseimbangan volume musik dengan narasi, serta durasi yang rapi',
      'Memastikan urutan adegan diacak agar penonton bingung',
      'Membuat volume musik 10 kali lebih keras dari suara dialog',
      'Menghapus adegan resolusi sebelum diekspor',
    ],
    jawabanBenar: 0,
    penjelasan: 'Pengecekan alur, audio balance, dan keterbacaan teks membuat film pendek nyaman ditonton saat presentasi.',
  },
  {
    id: 'post_8',
    topik: 'Prompt Engineering',
    pertanyaan: 'Apa perbedaan utama mode "Text to Video" dan "Frames to Video" saat memproduksi klip animasi?',
    pilihan: [
      'Text to Video hanya memakai teks prompt, sedangkan Frames to Video memadukan gambar referensi awal/akhir dengan prompt gerakan',
      'Text to Video hanya menghasilkan foto diam',
      'Frames to Video tidak menerima instruksi gerakan sama sekali',
      'Keduanya hanya bisa digunakan untuk mengedit file musik',
    ],
    jawabanBenar: 0,
    penjelasan: 'Frames to Video memakai visual referensi sehingga desain karakter lebih konsisten dibanding membuat video murni dari teks.',
  },
  {
    id: 'post_9',
    topik: 'Etika AI',
    pertanyaan: 'Mengapa aplikasi ramah anak menerapkan pilihan Avatar Alternatif Tanpa Foto dan meminta persetujuan orang tua/wali?',
    pilihan: [
      'Untuk mematuhi perlindungan privasi anak (COPPA) agar foto dan identitas anak di bawah umur tetap aman',
      'Karena kamera laptop selalu rusak saat liburan sekolah',
      'Agar siswa tidak bisa membuat karakter sama sekali',
      'Supaya foto pribadi siswa langsung disebarkan ke publik',
    ],
    jawabanBenar: 0,
    penjelasan: 'Perlindungan data anak memastikan tidak ada foto minor yang diproses atau disimpan tanpa izin wali dan selalu ada opsi aman tanpa foto.',
  },
  {
    id: 'post_10',
    topik: 'Etika AI',
    pertanyaan: 'Saat mempresentasikan film animasi buatanmu di kelas, sikap kreator digital yang bertanggung jawab adalah...',
    pilihan: [
      'Menjelaskan konsep cerita ciptaan sendiri sekaligus jujur menyebut alat AI yang membantu proses visual dan animasi',
      'Menyembunyikan proses pembuatan storyboard agar terlihat ajaib',
      'Mengambil karya kelompok lain dan mengakuinya sebagai karya pribadi',
      'Menampilkan data pribadi teman di dalam video tanpa izin',
    ],
    jawabanBenar: 0,
    penjelasan: 'Transparansi dan penghargaan terhadap ide orisinal adalah bagian penting dari literasi digital yang beretika.',
  },
];

export const SPEAKER_MODULES: SpeakerModule[] = [
  {
    id: 'sumarli',
    pemateri: 'Sumarli',
    judul: 'AI Literacy & Creative Ideation',
    subjudul: 'Memahami AI Generatif, Etika Anak, dan Merangkai Prompt Ide Cerita Nusantara',
    durasiMenit: 90,
    hariSesi: 'Hari 1 · Sesi Pagi (08.30 – 10.00 WIB)',
    warnaAksen: 'sky',
    tujuan: [
      'Memahami cara kerja AI Generatif sebagai mitra berkarya bagi siswa kelas 5–9.',
      'Menerapkan prinsip etika digital dan perlindungan privasi anak (COPPA) saat memakai AI.',
      'Berlatih memodifikasi template prompt ideasi 3W untuk merangkai cerita 5 adegan berlatar Banyuwangi.',
    ],
    penjelasan: [
      {
        judul: 'AI sebagai Kuas Ajaib, Bukan Pengganti Imajinasi',
        isi: 'AI Generatif bekerja dengan mempelajari pola gambar dan bahasa. Kamu tetap menjadi sutradara yang menentukan pesan kebaikan, sifat tokoh, dan alur cerita melalui prompt yang jelas.',
      },
      {
        judul: 'Formula Ideasi 3W untuk Cerita Anak',
        isi: 'Gunakan rumus Who (Siapa tokohmu?), Where (Di mana petualangannya, misalnya Kawah Ijen atau Pantai Boom?), dan What If (Masalah seru apa yang harus dipecahkan?).',
      },
      {
        judul: 'Aturan Emas Privasi, Akhlak & Anti-Hoaks AI',
        isi: 'Jangan memasukkan alamat rumah, nomor telepon, atau foto tanpa izin orang tua/wali. Selalu periksa hasil AI agar santun, jujur, bebas hoaks, dan menebarkan kebaikan—terutama saat membuat karya bertema menyambut bulan Ramadhan.',
      },
    ],
    contohPrompt: {
      judul: 'Contoh Prompt Ideasi Cerita Teladan Islam',
      prompt: 'Buatkan ide karakter Pahlawan Muda kelas 7 di Banyuwangi yang meneladani semangat Muhammad Al-Fatih (cerdas, ahli strategi, pantang menyerah) atau Fatimah Al-Fihri (penjaga cahaya ilmu) saat menjaga kebersihan pesisir dan taman baca menjelang bulan Ramadhan.',
      catatan: 'Gunakan Lab Modifikasi Prompt di sebelah kanan untuk memilih langsung 14 tokoh pahlawan Islam!',
    },
    aktivitas: {
      judul: 'Aktivitas Mandiri: Modifikasi Template Prompt Cerita',
      langkah: [
        'Ubah variabel Tokoh, Lokasi Banyuwangi, dan Masalah pada Lab Template Prompt di kanan.',
        'Baca ulang kalimat prompt lengkapnya agar kamu paham struktur instruksi AI.',
        'Salin prompt untuk dicoba di perangkatmu atau lanjutkan ke Studio Storyboard.',
      ],
    },
    kuis: [
      {
        id: 'sum_q1',
        topik: 'AI Literacy',
        pertanyaan: 'Siapa yang menjadi pengendali utama ide dan nilai moral saat membuat karya dengan AI?',
        pilihan: ['Siswa/kreatornya sendiri', 'Mesin secara acak', 'Browser internet'],
        jawabanBenar: 0,
        penjelasan: 'AI membantu memvisualisasikan, tetapi arah cerita dan pesan positif ditentukan oleh siswa.',
      },
      {
        id: 'sum_q2',
        topik: 'Etika Privasi',
        pertanyaan: 'Data apa yang TIDAK boleh ditulis sembarangan ke dalam prompt AI?',
        pilihan: ['Warna kostum superhero', 'Alamat rumah dan kata sandi akun', 'Latar pemandangan pantai'],
        jawabanBenar: 1,
        penjelasan: 'Informasi pribadi seperti alamat rumah dan password harus selalu dirahasiakan.',
      },
      {
        id: 'sum_q3',
        topik: 'Ideasi Cerita',
        pertanyaan: 'Rumus ideasi 3W terdiri dari...',
        pilihan: ['Who, Where, What If', 'Win, Wait, Walk', 'Web, WiFi, Word'],
        jawabanBenar: 0,
        penjelasan: 'Who (tokoh), Where (latar), dan What If (tantangan cerita) mempermudah merancang storyboard.',
      },
    ],
  },
  {
    id: 'ahmad_andy',
    pemateri: 'Ahmad Andy',
    judul: 'AI Graphic Design & Character Design',
    subjudul: 'Merancang Karakter 3D lewat Template Prompt Selfie to Superhero & Konsistensi Visual',
    durasiMenit: 90,
    hariSesi: 'Hari 1 · Sesi Siang (10.15 – 11.45 WIB)',
    warnaAksen: 'amber',
    tujuan: [
      'Menyusun dan memodifikasi prompt desain karakter 3D yang detail (siluet, ekspresi, kostum, aksesori).',
      'Memilih kombinasi maksimal 3 warna utama agar karakter mudah diingat penonton.',
      'Membuat "Character Anchor Prompt" agar tokoh konsisten di 5 adegan storyboard.',
    ],
    penjelasan: [
      {
        judul: '3 Pilar Character Design yang Kuat',
        isi: 'Karakter yang bagus punya Siluet khas (mudah dikenali dari bayangannya), Palet Warna maksimal 3 warna inti, dan Properti Andalan (misalnya kacamata holo, tas daun, atau kompas bintang).',
      },
      {
        judul: 'Selfie to Superhero & Avatar Alternatif lewat Prompt',
        isi: 'Baik memakai foto selfie (dengan persetujuan orang tua/wali) maupun Avatar Alternatif tanpa foto, kunci kualitas gambar 3D terletak pada seberapa jelas kamu menulis deskripsi kostum, ekspresi, dan gaya animasi pada prompt.',
      },
      {
        judul: 'Mengunci Konsistensi Visual',
        isi: 'Simpan deskripsi baku karaktermu (usia, gaya rambut, baju, warna sepatu) dalam satu kalimat kunci agar tidak berubah saat dibawa ke Storyboard dan Google Flow.',
      },
    ],
    contohPrompt: {
      judul: 'Contoh Character Anchor Prompt',
      prompt: 'Anak Indonesia usia 12 tahun terinspirasi teladan Muhammad Al-Fatih, berpeci/kerudung santun rapi, memakai jubah ksatria hijau zamrud bermotif batik dan lencana bulan sabit emas, membawa kompas astrolab bercahaya, gaya animasi 3D Pixar-style, senyum ramah penuh semangat menyambut Ramadhan.',
      catatan: 'Kalimat ini akan ditempel di setiap adegan storyboard supaya tokohmu selalu tampil seragam.',
    },
    aktivitas: {
      judul: 'Aktivitas Mandiri: Rakit Prompt Karakter 3D',
      langkah: [
        'Isi 4 kolom variabel prompt karakter di Lab kanan (Imajinasi, Ciri Wajah, Kostum 3 Warna, Properti).',
        'Modifikasi langsung isi kotak prompt sesuai gaya kreasimu.',
        'Salin prompt untuk praktik di perangkatmu atau jalankan di Studio Selfie to Superhero.',
      ],
    },
    kuis: [
      {
        id: 'andy_q1',
        topik: 'Character Design',
        pertanyaan: 'Berapa jumlah warna inti yang ideal agar desain karakter tetap rapi dan mudah diingat?',
        pilihan: ['15 warna mencolok sekaligus', 'Maksimal 3 warna utama yang harmonis', 'Hanya putih polos'],
        jawabanBenar: 1,
        penjelasan: 'Aturan 2–3 warna utama membuat desain karakter bersih, ikonik, dan mudah dikenali.',
      },
      {
        id: 'andy_q2',
        topik: 'Konsistensi Karakter',
        pertanyaan: 'Mengapa kita membuat "Character Anchor Prompt"?',
        pilihan: [
          'Agar wajah, rambut, dan kostum tokoh tetap sama di semua adegan',
          'Agar tokoh berubah menjadi robot di adegan kedua tanpa alasan',
          'Untuk menghapus latar belakang pemandangan',
        ],
        jawabanBenar: 0,
        penjelasan: 'Character Anchor Prompt menjaga identitas visual tokoh dari Scene 1 sampai Scene 5.',
      },
      {
        id: 'andy_q3',
        topik: 'Desain Grafis',
        pertanyaan: 'Yang termasuk properti andalan (signature prop) karakter adalah...',
        pilihan: ['Kuas cahaya atau gelang sensor laut', 'Ukuran font kertas', 'Nomor halaman PDF'],
        jawabanBenar: 0,
        penjelasan: 'Properti unik membantu menceritakan kekuatan dan kepribadian tokoh secara visual.',
      },
    ],
  },
  {
    id: 'eko_widodo',
    pemateri: 'Eko Widodo',
    judul: 'Google Flow & AI Video Generation',
    subjudul: 'Memodifikasi Prompt Video untuk Text to Video & Frames to Video di Google Flow',
    durasiMenit: 90,
    hariSesi: 'Hari 2 · Sesi Pagi (08.30 – 10.00 WIB)',
    warnaAksen: 'emerald',
    tujuan: [
      'Membedakan penggunaan Text to Video dan Frames to Video di Google Flow.',
      'Memodifikasi template prompt video dengan gerakan karakter dan gerakan kamera yang tepat.',
      'Menjaga konsistensi visual karakter saat menghasilkan klip adegan 1 hingga 5.',
    ],
    penjelasan: [
      {
        judul: 'Text to Video vs Frames to Video',
        isi: 'Text to Video membuat klip langsung dari deskripsi teks—cocok untuk adegan pemandangan atau pengenalan suasana. Frames to Video menggunakan gambar karakter sebagai frame acuan agar tokohmu tidak berubah bentuk saat bergerak!',
      },
      {
        judul: 'Bahasa Gerakan Kamera (Camera Movement)',
        isi: 'Gunakan istilah jelas di akhir prompt: "Slow Pan Right" untuk menyapu pemandangan Banyuwangi, "Dolly In" untuk mendekati ekspresi tokoh, atau "Tracking Shot" untuk mengikuti tokoh yang berlari.',
      },
      {
        judul: 'Menjaga Konsistensi di Google Flow',
        isi: 'Selalu sertakan deskripsi kostum dari Character Design, pilih 1 aksi utama per klip (jangan terlalu banyak aksi dalam 5 detik), dan hindari kontradiksi pencahayaan antaradegan.',
      },
    ],
    contohPrompt: {
      judul: 'Contoh Prompt Siap Pakai Google Flow (Scene 4 - The Action)',
      prompt: '3D animated Indonesian kid hero inspired by Muhammad Al-Fatih in emerald green batik vest and peci cap holding a glowing brass astrolabe compass near Banyuwangi harbor at warm Ramadhan twilight, dynamic sparks of light, smooth tracking shot following the hero forward, cinematic warm lantern glow.',
      catatan: 'Salin prompt dari Lab sebelah kanan lalu buka Google Flow secara langsung di perangkatmu.',
    },
    aktivitas: {
      judul: 'Aktivitas Mandiri: Racik Prompt Gerak & Kamera',
      langkah: [
        'Gabungkan Character Anchor + 1 Aksi Tunggal + Latar Banyuwangi + 1 Gerakan Kamera di Lab kanan.',
        'Cek apakah ada instruksi ganda yang membingungkan model video.',
        'Salin prompt dan uji di Google Flow (labs.google/fx/tools/flow) pada perangkatmu.',
      ],
    },
    kuis: [
      {
        id: 'eko_q1',
        topik: 'Google Flow',
        pertanyaan: 'Fitur Google Flow manakah yang paling membantu menjaga bentuk karakter sesuai gambar hasil desain kita?',
        pilihan: ['Frames to Video', 'Audio Mute Only', 'Random Color Invert'],
        jawabanBenar: 0,
        penjelasan: 'Frames to Video menjadikan gambar karakter sebagai referensi awal klip video.',
      },
      {
        id: 'eko_q2',
        topik: 'Gerakan Kamera',
        pertanyaan: 'Jika ingin kamera bergerak perlahan mendekati wajah karakter yang sedang terkejut, istilah kameranya adalah...',
        pilihan: ['Dolly In / Slow Zoom In', 'Static Wide Landscape', 'Camera Off'],
        jawabanBenar: 0,
        penjelasan: 'Dolly In membawa kamera mendekati subjek untuk menekankan ekspresi atau momen penting.',
      },
      {
        id: 'eko_q3',
        topik: 'Prompt Video',
        pertanyaan: 'Mengapa setiap klip video sebaiknya fokus pada 1 aksi utama?',
        pilihan: [
          'Agar gerakan karakter terlihat halus, jelas, dan tidak membingungkan model video AI',
          'Agar video berdurasi 2 jam',
          'Supaya tidak ada gerakan sama sekali',
        ],
        jawabanBenar: 0,
        penjelasan: 'Satu aksi spesifik per klip berdurasi pendek menghasilkan animasi yang lebih natural dan stabil.',
      },
    ],
  },
  {
    id: 'charisma_w',
    pemateri: 'Charisma W',
    judul: 'Digital Animation & Video Editing',
    subjudul: 'Menyusun Klip, Musik, Narasi, dan Prompt Skrip Presentasi Karya',
    durasiMenit: 90,
    hariSesi: 'Hari 2 · Sesi Siang (10.15 – 11.45 WIB)',
    warnaAksen: 'indigo',
    tujuan: [
      'Menyusun 5 klip video adegan secara berurutan pada timeline editing.',
      'Menulis & memodifikasi prompt untuk narasi voiceover, subtitel, serta musik latar yang seimbang.',
      'Mengekspor video animasi final (MP4 1080p) dan menyiapkan presentasi 2 menit di kelas.',
    ],
    penjelasan: [
      {
        judul: 'Struktur Timeline Film Pendek 5 Adegan',
        isi: 'Susun klip dari Adegan 1 (Introduction, ±4–5 detik) hingga Adegan 5 (Resolution, ±5 detik). Potong bagian awal atau akhir klip jika ada jeda yang terlalu lama agar ritme cerita tetap seru.',
      },
      {
        judul: 'Harmoni Audio: Suara Cerita vs Musik Latar',
        isi: 'Jika kamu merekam suara narasi atau dialog, turunkan volume musik latar ke sekitar 15%–25% agar suara tokoh dan ceritamu terdengar jernih.',
      },
      {
        judul: 'Sentuhan Akhir: Judul, Subtitel & Kredit Pembuat',
        isi: 'Tambahkan judul film di awal, subtitel singkat untuk dialog utama, dan nama kreator (plus keterangan "Dibuat dengan bantuan AI") di layar penutup.',
      },
    ],
    contohPrompt: {
      judul: 'Formula Narasi Presentasi Karya (60 Detik)',
      prompt: 'Assalamu\'alaikum teman-teman! Kenalkan tokoh pahlawanku [Nama Karakter]. Cerita bernuansa hangat menyambut Ramadhan ini berlatar di Banyuwangi saat [Masalah]. Aku memodifikasi prompt AI untuk mendesain karakter dan Google Flow untuk menganimasikan 5 adegan. Pesan kebaikan dari filmku adalah [Pesan Kebaikan].',
      catatan: 'Gunakan Lab Template Prompt di kanan untuk menyusun naskah narasi videomu sendiri.',
    },
    aktivitas: {
      judul: 'Aktivitas Mandiri: Siapkan Narasi & Timeline',
      langkah: [
        'Isi variabel Judul Film, Durasi, dan Pesan Penutup pada Lab Template Prompt di kanan.',
        'Salin hasil prompt narasi untuk membuat voiceover atau subtitel di perangkatmu.',
        'Buka Lab Video Editing untuk mengatur durasi klip dan checklist ekspor.',
      ],
    },
    kuis: [
      {
        id: 'cha_q1',
        topik: 'Video Editing',
        pertanyaan: 'Berapa kisaran volume musik latar yang ideal saat ada suara narasi/dialog di video?',
        pilihan: ['100% penuh agar menutupi suara', 'Sekitar 15%–25% agar narasi terdengar jelas', '0% selalu mati'],
        jawabanBenar: 1,
        penjelasan: 'Musik latar yang lembut mendukung suasana tanpa menenggelamkan suara narator atau tokoh.',
      },
      {
        id: 'cha_q2',
        topik: 'Alur Timeline',
        pertanyaan: 'Mengapa bagian awal/akhir klip video yang masih diam atau goyang perlu dipotong (trim)?',
        pilihan: [
          'Agar ritme cerita terasa padat, cepat, dan nyaman ditonton',
          'Agar seluruh adegan hilang',
          'Supaya resolusi gambar berubah menjadi hitam putih',
        ],
        jawabanBenar: 0,
        penjelasan: 'Trimming membuang jeda kosong sehingga perpindahan adegan terasa hidup.',
      },
      {
        id: 'cha_q3',
        topik: 'Presentasi Karya',
        pertanyaan: 'Apa yang penting dicantumkan pada layar penutup (credits) karya animasi AI siswa?',
        pilihan: [
          'Nama kreator/siswa, judul kelas Holiday Learning Class Batch 2, dan alat AI yang digunakan',
          'Password WiFi sekolah',
          'Nomor telepon orang tua',
        ],
        jawabanBenar: 0,
        penjelasan: 'Kredit memberi apresiasi kepada kreator dan menjaga transparansi penggunaan teknologi AI.',
      },
    ],
  },
];

export const GOOGLE_FLOW_GUIDE_MODULES = [
  {
    judul: 'Text to Video',
    ringkas: 'Mengubah deskripsi teks menjadi klip bergerak 5–8 detik.',
    kapanDipakai: 'Cocok untuk adegan pembuka pemandangan Banyuwangi, transisi alam, atau adegan luas sebelum tokoh masuk.',
    tips: 'Tulis subjek + latar + pencahayaan + gerakan kamera dalam bahasa Inggris atau Indonesia yang lugas.',
  },
  {
    judul: 'Frames to Video',
    ringkas: 'Menjadikan gambar karakter/storyboard sebagai frame awal (dan/atau akhir) video.',
    kapanDipakai: 'WAJIB dipilih saat menganimasikan tokoh Superhero hasil desainmu agar wajah dan kostum tetap konsisten.',
    tips: 'Unggah kartu karakter atau ilustrasi adegan, lalu jelaskan gerakannya saja tanpa mengubah warna baju.',
  },
  {
    judul: 'Gerakan Kamera',
    ringkas: 'Mengarahkan sudut pandang penonton seperti sutradara film.',
    kapanDipakai: 'Pilih 1 gerakan saja per klip agar hasil video stabil dan tidak berputar memusingkan.',
    tips: 'Gunakan: Slow Pan Left/Right, Dolly In, Tracking Shot, Gentle Orbit, atau Static Medium Shot.',
  },
  {
    judul: 'Gerakan Karakter',
    ringkas: 'Mendeskripsikan aksi spesifik yang dilakukan tokoh utama.',
    kapanDipakai: 'Adegan 2–5 membutuhkan aksi jelas seperti menunjuk, berlari, mengaktifkan alat, atau melambaikan tangan.',
    tips: 'Gunakan kata kerja visual yang jelas: "walks forward smiling", "raises glowing wand", "points toward the ocean".',
  },
  {
    judul: 'Konsistensi Visual',
    ringkas: 'Menjaga penampilan tokoh & gaya 3D seragam dari Adegan 1 sampai 5.',
    kapanDipakai: 'Di setiap prompt video, kunci gaya ("3D Pixar-style family animation"), pencahayaan, dan warna kostum yang sama.',
    tips: 'Hindari mengganti jenis pencahayaan drastis (misal tiba-tiba malam gelap) jika cerita terjadi di pagi hari.',
  },
];

export interface SceneMoodPreset {
  id: string;
  judul: string;
  subjudul: string;
  latarTeks: string;
  cahayaKataKunci: string;
  warnaA: string;
  warnaB: string;
}

export const BANYUWANGI_SCENE_MOODS: SceneMoodPreset[] = [
  {
    id: 'pantai_boom',
    judul: 'Pantai Boom · Pagi Emas',
    subjudul: 'Ombak tenang & langit jingga hangat',
    latarTeks: 'Pantai Boom Banyuwangi saat matahari terbit keemasan',
    cahayaKataKunci: 'warm golden sunrise light, sparkling ocean waves',
    warnaA: '#0284C7',
    warnaB: '#F59E0B',
  },
  {
    id: 'kawah_ijen',
    judul: 'Kawah Ijen · Api Biru',
    subjudul: 'Cahaya biru ajaib & kabut pegunungan',
    latarTeks: 'pemandangan pegunungan Kawah Ijen dengan cahaya api biru ajaib',
    cahayaKataKunci: 'mystical blue fire glow, cool cinematic mountain mist',
    warnaA: '#1D4ED8',
    warnaB: '#38BDF8',
  },
  {
    id: 'alas_purwo',
    judul: 'Alas Purwo · Cahaya Hijau',
    subjudul: 'Sinar matahari menembus pepohonan rimbun',
    latarTeks: 'hutan tropis Alas Purwo Banyuwangi yang asri dan bercahaya',
    cahayaKataKunci: 'enchanted emerald sunbeams through lush forest canopy',
    warnaA: '#059669',
    warnaB: '#A3E635',
  },
  {
    id: 'baluran',
    judul: 'Savana Baluran · Senja',
    subjudul: 'Padang savana luas & siluet gunung',
    latarTeks: 'padang savana Taman Nasional Baluran saat senja keemasan',
    cahayaKataKunci: 'golden savannah sunset light, warm dramatic horizon',
    warnaA: '#B45309',
    warnaB: '#FBBF24',
  },
  {
    id: 'masjid_blambangan',
    judul: 'Masjid Agung · Senja Ramadhan',
    subjudul: 'Lentera Ramadhan & pelataran taman teduh',
    latarTeks: 'pelataran Masjid Agung Baiturrahman dan Taman Blambangan Banyuwangi menjelang berbuka puasa dengan hiasan lentera Ramadhan',
    cahayaKataKunci: 'warm Ramadhan twilight lantern glow, peaceful mosque courtyard sunset',
    warnaA: '#0F766E',
    warnaB: '#FBBF24',
  },
  {
    id: 'kampung_berkah',
    judul: 'Kampung Berkah · Ngabuburit',
    subjudul: 'Lentera bulan sabit & semangat berbagi',
    latarTeks: 'kampung ramah lingkungan di Banyuwangi berhias lentera bulan sabit saat kegiatan berbagi takjil sore Ramadhan',
    cahayaKataKunci: 'golden pre-sunset neighborhood glow, crescent lanterns, warm welcoming light',
    warnaA: '#047857',
    warnaB: '#F59E0B',
  },
];

export const CHARACTER_CHALLENGES: { id: string; judul: string; misi: string; tambahanPrompt: string }[] = [
  {
    id: 'lencana_lentera',
    judul: 'Tantangan Lencana Bulan Sabit & Lentera',
    misi: 'Tambahkan lentera cahaya Ramadhan atau lencana bulan sabit emas yang menyala lembut sebagai penunjuk arah kebaikan!',
    tambahanPrompt: 'membawa lentera cahaya Ramadhan bermotif bintang delapan dan lencana bulan sabit emas yang bersinar lembut',
  },
  {
    id: 'pose_doa_ramadhan',
    judul: 'Tantangan Pose Berdoa Santun',
    misi: 'Buat tokohmu menengadahkan kedua tangan dengan senyum teduh seakan sedang membaca doa sahur atau berbuka puasa!',
    tambahanPrompt: 'berpose santun menengadahkan kedua tangan berdoa dengan senyum teduh sambil membawa buku saku doa Ramadhan bercahaya',
  },
  {
    id: 'mushaf_cahaya',
    judul: 'Tantangan Sahabat Tadarus',
    misi: 'Tambahkan mushaf Al-Qur\'an kecil dan tasbih mutiara bercahaya untuk tema malam tadarus Ramadhan!',
    tambahanPrompt: 'memegang mushaf Al-Qur\'an kecil berhias kaligrafi emas lembut dan lentera baca yang hangat',
  },
  {
    id: 'busana_santun',
    judul: 'Tantangan Busana Santun Batik Nusantara',
    misi: 'Padukan gaya busana santun modern (baju koko atau gamis futuristik, peci/kerudung rapi) bermotif batik Banyuwangi!',
    tambahanPrompt: 'memakai busana santun modern bermotif batik Gajah Oling Banyuwangi yang anggun, rapi, dan bercahaya',
  },
  {
    id: 'batik_tech',
    judul: 'Tantangan Batik Masa Depan',
    misi: 'Padukan motif batik khas Banyuwangi (Gajah Oling) ke dalam baju atau tameng tokohmu!',
    tambahanPrompt: 'dengan sentuhan motif batik Gajah Oling bercahaya pada rompi atau perisai',
  },
  {
    id: 'sahabat_kecil',
    judul: 'Tantangan Sahabat Mini',
    misi: 'Tambahkan satu sahabat kecil (robot mini ramah atau anak penyu pintar) di bahu tokohmu!',
    tambahanPrompt: 'ditemani robot mini ramah berbentuk kunang-kunang yang melayang di samping bahunya',
  },
  {
    id: 'alat_hijau',
    judul: 'Tantangan Benda Ramah Bumi',
    misi: 'Beri tokohmu satu alat ajaib yang bertenaga matahari atau angin laut!',
    tambahanPrompt: 'membawa alat ramah lingkungan bertenaga cahaya matahari yang bersinar lembut',
  },
];

export const PLOT_TWIST_CHALLENGES: { id: string; judul: string; konflik: string; pesan: string }[] = [
  {
    id: 'sahur_hampir_imsak',
    judul: 'Misi Doa: Sahur Tepat Waktu & Niat Puasa',
    konflik: 'waktu sahur tinggal 10 menit sebelum imsak, adik kecil masih mengantuk dan hampir lupa membaca niat puasa Ramadhan',
    pesan: 'disiplin bangun sahur bersama keluarga dan membaca niat puasa dengan ikhlas menjadikan ibadah makin bersemangat',
  },
  {
    id: 'berbuka_takjil_bersih',
    judul: 'Misi Doa: Berbagi Takjil & Doa Berbuka',
    konflik: 'menjelang azan Maghrib di pelataran masjid Banyuwangi, wadah takjil tertiup angin dan anak-anak bekerja sama merapikannya sebelum membaca doa berbuka puasa',
    pesan: 'berbagi takjil dan membaca doa berbuka bersama terasa lebih indah saat lingkungan masjid tetap bersih',
  },
  {
    id: 'malam_lailatul_qadar',
    judul: 'Misi Doa: Tadarus & Doa Lailatul Qadar',
    konflik: 'lampu taman masjid sempat redup saat malam ke-27 Ramadhan, lalu para sahabat menyalakan lentera surya untuk melanjutkan tadarus dan doa malam Lailatul Qadar',
    pesan: 'ketekunan beribadah, membaca Al-Qur\'an, dan memohon ampunan di malam-malam akhir Ramadhan menenangkan hati',
  },
  {
    id: 'robot_jujur',
    judul: 'Plot Twist: Robot Kecil Belajar Jujur',
    konflik: 'robot asisten acara pesantren kilat salah mencatat jumlah paket sedekah karena terburu-buru ingin mendapat pujian',
    pesan: 'kejujuran, kesabaran, dan ketulusan membantu sesama jauh lebih mulia daripada sekadar pujian',
  },
  {
    id: 'penyu_sukamade',
    judul: 'Plot Twist: Penyu Kecil Tersesat',
    konflik: 'di tengah misi menjaga pantai, seekor tukik (anak penyu) tersesat menjauh dari laut dan baterai alat pahlawan melemah',
    pesan: 'kerja sama dengan teman lebih kuat daripada kekuatan super sendiri',
  },
  {
    id: 'kabut_ijen',
    judul: 'Plot Twist: Robot Penunjuk Jalan Hilang',
    konflik: 'kabut tebal turun di lereng gunung sehingga peta digital padam dan tokoh harus membaca tanda alam',
    pesan: 'tetap tenang, berani berpikir kreatif, dan menjaga kelestarian alam',
  },
  {
    id: 'strategi_alfatih',
    judul: 'Teladan Al-Fatih: Strategi Cerdas & Pantang Menyerah',
    konflik: 'aliran selokan desa tersumbat dan waktu kerja bakti tinggal sedikit sebelum hujan turun, butuh rencana cerdas dan kerja tim',
    pesan: 'seperti Muhammad Al-Fatih, masalah besar bisa diselesaikan dengan belajar tekun, strategi cerdas, doa, dan pantang menyerah',
  },
  {
    id: 'lentera_ilmu_fihri',
    judul: 'Teladan Fatimah Al-Fihri: Cahaya Perpustakaan Desa',
    konflik: 'sudut baca Ramadhan kekurangan buku cerita anak yang menarik dan hampir sepi pengunjung',
    pesan: 'meneladani Fatimah Al-Fihri, berbagi ilmu dan membangun semangat membaca akan terus mengalirkan kebaikan',
  },
  {
    id: 'kode_khawarizmi',
    judul: 'Teladan Al-Khawarizmi: Teka-Teki Algoritma Kebaikan',
    konflik: 'daftar pembagian paket sahur untuk warga tertukar sehingga berisiko salah alamat',
    pesan: 'meneladani Al-Khawarizmi, berpikir runtut, teliti, dan jujur membantu menyelesaikan masalah dengan adil',
  },
];

export interface RamadhanDoaPreset {
  id: string;
  judul: string;
  waktuSingkat: string;
  arab: string;
  latin: string;
  arti: string;
  latarCerita: string;
  konflikCerita: string;
  pesanMoral: string;
  poseKarakterId: string;
  poseKarakterPrompt: string;
  flowActionEn: string;
  flowLatarEn: string;
}

export const RAMADHAN_DOA_PRESETS: RamadhanDoaPreset[] = [
  {
    id: 'niat_sahur',
    judul: 'Niat Puasa / Sahur',
    waktuSingkat: 'Waktu Sahur',
    arab: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هٰذِهِ السَّنَةِ لِلّٰهِ تَعَالَى',
    latin: "Nawaitu shauma ghadin 'an ada'i fardhi syahri Ramadhana hadzihis-sanati lillahi ta'ala",
    arti: "Aku berniat puasa esok hari untuk menunaikan kewajiban bulan Ramadhan tahun ini karena Allah Ta'ala.",
    latarCerita: 'Suasana meja makan keluarga di Banyuwangi menjelang fajar sahur yang hangat dan penuh syukur',
    konflikCerita: 'waktu sahur tinggal 10 menit sebelum imsak dan adik hampir lupa membaca niat puasa Ramadhan',
    pesanMoral: 'disiplin bangun sahur bersama orang tua dan membaca niat puasa dengan ikhlas',
    poseKarakterId: 'Duduk santun di meja sahur sambil menengadahkan tangan berdoa',
    poseKarakterPrompt: 'sedang duduk santun di meja makan sahur yang hangat sambil menengadahkan kedua tangan membaca niat puasa Ramadhan dengan senyum teduh',
    flowActionEn: 'raising both hands gently in a polite pre-dawn prayer with a calm warm smile',
    flowLatarEn: 'cozy pre-dawn Indonesian family dining room with warm soft Ramadhan lantern glow',
  },
  {
    id: 'doa_buka',
    judul: 'Doa Berbuka Puasa',
    waktuSingkat: 'Azan Maghrib',
    arab: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللّٰهُ',
    latin: "Dzahabazh-zhama'u wabtallatil-'uruqu wa tsabatal-ajru insya Allah",
    arti: 'Telah hilang rasa haus, telah basah kerongkongan, dan semoga pahala telah ditetapkan, insya Allah.',
    latarCerita: 'Pelataran Masjid Agung Baiturrahman dan taman Banyuwangi saat senja berbuka puasa berhias lentera',
    konflikCerita: 'menjelang azan Maghrib, kotak takjil ramah lingkungan hampir tertiup angin sebelum sempat dibagikan',
    pesanMoral: 'bersyukur saat berbuka puasa, menjaga kebersihan masjid, dan senang berbagi takjil sehat',
    poseKarakterId: 'Menengadahkan tangan sebelum berbuka puasa dengan kurma & air putih',
    poseKarakterPrompt: 'berpose santun menengadahkan tangan membaca doa berbuka puasa di dekat hidangan kurma dan air minum saat senja Ramadhan',
    flowActionEn: 'raising hands in grateful sunset prayer before breaking the fast with dates and water',
    flowLatarEn: 'peaceful Banyuwangi mosque courtyard at golden Ramadhan sunset with glowing crescent lanterns',
  },
  {
    id: 'doa_lailatul_qadar',
    judul: 'Doa Malam Lailatul Qadar',
    waktuSingkat: '10 Malam Terakhir',
    arab: 'اَللّٰهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    latin: "Allahumma innaka 'afuwwun tuhibbul 'afwa fa'fu 'anni",
    arti: 'Ya Allah, sesungguhnya Engkau Maha Pemaaf dan menyukai pemaafan, maka maafkanlah aku.',
    latarCerita: 'Serambi masjid yang tenang pada malam ke-27 Ramadhan di bawah langit berbintang dan cahaya lentera',
    konflikCerita: 'rasa kantuk mulai datang di sepertiga malam, tetapi tokoh mengajak teman tetap bersemangat berdoa',
    pesanMoral: 'memperbanyak doa kebaikan dan memohon ampunan di malam-malam terakhir Ramadhan',
    poseKarakterId: 'Berdoa khusyuk di bawah cahaya bintang dan lentera malam',
    poseKarakterPrompt: 'berpose khusyuk menengadahkan tangan berdoa dengan tatapan penuh harap di bawah cahaya lentera malam Ramadhan yang syahdu',
    flowActionEn: 'looking gently upward while praying with open palms under warm lantern light',
    flowLatarEn: 'serene starry Ramadhan night at a luminous Indonesian mosque veranda with golden lanterns',
  },
  {
    id: 'doa_tadarus',
    judul: 'Doa Sebelum Tadarus / Belajar',
    waktuSingkat: 'Tadarus & Belajar',
    arab: 'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا',
    latin: "Rabbi zidni 'ilman warzuqni fahman",
    arti: 'Ya Tuhanku, tambahkanlah ilmu kepadaku dan berilah aku pemahaman yang baik.',
    latarCerita: 'Taman baca dan serambi masjid Banyuwangi tempat anak-anak tadarus bersama setelah Subuh',
    konflikCerita: 'teman sebaya merasa ragu membaca ayat panjang, lalu disemangati agar berdoa sebelum tadarus',
    pesanMoral: 'rajin membaca Al-Qur\'an, rendah hati menuntut ilmu, dan saling menyemangati teman',
    poseKarakterId: 'Membawa mushaf Al-Qur\'an kecil dan tersenyum ramah',
    poseKarakterPrompt: 'duduk rapi sambil membawa mushaf Al-Qur\'an kecil dan menengadahkan tangan membaca doa menuntut ilmu sebelum tadarus',
    flowActionEn: 'holding a small Quran book gently and opening hands in a calm learning prayer',
    flowLatarEn: 'bright peaceful Indonesian mosque study corner with morning sunlight and Ramadhan banners',
  },
  {
    id: 'doa_masuk_masjid',
    judul: 'Doa Masuk Masjid (Tarawih)',
    waktuSingkat: 'Menuju Tarawih',
    arab: 'اَللّٰهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    latin: 'Allahummaftah li abwaba rahmatik',
    arti: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.',
    latarCerita: 'Jalan setapak berhias lampu hias menuju masjid Banyuwangi saat warga berangkat shalat Tarawih',
    konflikCerita: 'adik berjalan tergesa-gesa ingin masuk masjid sambil berisik, lalu diingatkan adab melangkah tenang dan berdoa',
    pesanMoral: 'menjaga adab santun, ketenangan, dan membaca doa saat memasuki masjid untuk Tarawih',
    poseKarakterId: 'Melangkah santun membawa lentera menuju pintu masjid',
    poseKarakterPrompt: 'melangkah santun membawa lentera kecil dan membaca doa di depan gerbang masjid bercahaya hangat saat malam Tarawih',
    flowActionEn: 'walking calmly toward an illuminated mosque entrance while reciting a quiet prayer',
    flowLatarEn: 'warm evening pathway to an Indonesian mosque decorated with glowing Ramadhan lanterns',
  },
  {
    id: 'doa_orang_tua',
    judul: 'Doa untuk Kedua Orang Tua',
    waktuSingkat: 'Berbakti di Rumah',
    arab: 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    latin: 'Rabbighfir li waliwalidayya warhamhuma kama rabbayani shaghira',
    arti: 'Ya Tuhanku, ampunilah aku dan kedua orang tuaku, serta sayangilah mereka sebagaimana mereka menyayangiku di waktu kecil.',
    latarCerita: 'Dapur dan ruang keluarga yang hangat saat membantu ayah dan ibu menyiapkan hidangan Ramadhan',
    konflikCerita: 'ayah dan ibu tampak lelah sepulang kerja menyiapkan buka puasa, lalu tokoh membantu merapikan meja dan mendoakan mereka',
    pesanMoral: 'berbakti kepada orang tua, meringankan pekerjaan rumah, dan selalu mendoakan kebaikan mereka',
    poseKarakterId: 'Tersenyum santun membawakan air minum sambil mendoakan orang tua',
    poseKarakterPrompt: 'berpose hangat penuh kasih sayang menengadahkan tangan mendoakan kedua orang tua di ruang keluarga bernuansa Ramadhan',
    flowActionEn: 'smiling affectionately and raising hands in a heartfelt prayer for parents',
    flowLatarEn: 'warm cozy Indonesian living room during Ramadhan evening with soft golden lamps',
  },
];

export interface IslamicHeroPreset {
  id: string;
  nama: string;
  gender: 'putra' | 'putri';
  julukan: string;
  imajinasi: CharacterImagination;
  gayaBusana: 'koko_peci' | 'gamis_kerudung';
  warna: string;
  properti: string;
  nilaiUtama: string;
  pesanMoral: string;
  latarCerita: string;
  konflikCerita: string;
  posePromptId: string;
  flowActionEn: string;
  flowLatarEn: string;
}

export const ISLAMIC_HERO_PRESETS: IslamicHeroPreset[] = [
  {
    id: 'al_fatih',
    nama: 'Muhammad Al-Fatih',
    gender: 'putra',
    julukan: 'Pemimpin Muda & Ahli Strategi',
    imajinasi: 'Ksatria Masa Depan',
    gayaBusana: 'koko_peci',
    warna: 'hijau zamrud, kuning emas, dan putih mutiara',
    properti: 'kompas astrolab bercahaya dan gulungan peta strategi',
    nilaiUtama: 'Disiplin belajar, ahli strategi cerdas, taat beribadah, dan pantang menyerah',
    pesanMoral: 'Meneladani Muhammad Al-Fatih: bermimpi besar, rajin belajar berbagai ilmu, menjaga shalat, dan pantang menyerah saat menghadapi tantangan.',
    latarCerita: 'Pelataran taman edukasi dan pelabuhan Pantai Boom Banyuwangi dengan cahaya lentera senja Ramadhan',
    konflikCerita: 'kegiatan bersih pantai hampir gagal karena jalur pengangkutan terhambat, sehingga perlu rencana cerdas dan kerja sama tim',
    posePromptId: 'berpose gagah santun memegang kompas astrolab bercahaya dan peta rencana dengan jubah zamrud aksen batik',
    flowActionEn: 'holding a glowing brass astrolabe compass and pointing forward with calm confident smile',
    flowLatarEn: 'scenic Banyuwangi harbor at warm golden Ramadhan twilight with gentle glowing lanterns',
  },
  {
    id: 'salahuddin',
    nama: 'Salahuddin Al-Ayyubi',
    gender: 'putra',
    julukan: 'Ksatria Keadilan & Pemaaf',
    imajinasi: 'Superhero',
    gayaBusana: 'koko_peci',
    warna: 'biru tua, kuning emas, dan putih',
    properti: 'perisai cahaya keadilan bermotif bulan sabit',
    nilaiUtama: 'Berani membela yang lemah, jujur, adil, dan mudah memaafkan',
    pesanMoral: 'Meneladani Salahuddin Al-Ayyubi: kekuatan sejati lahir dari hati yang adil, santun kepada lawan, dan senang menolong sesama.',
    latarCerita: 'Desa wisata Banyuwangi yang asri saat kegiatan berbagi takjil dan bakti sosial',
    konflikCerita: 'terjadi salah paham antar dua kelompok teman saat lomba kebersihan Ramadhan sehingga suasana menjadi tegang',
    posePromptId: 'berdiri tenang berwibawa memegang perisai cahaya keadilan dengan senyum lembut penuh kasih sayang',
    flowActionEn: 'standing calmly holding a glowing crescent shield of kindness and extending a helping hand',
    flowLatarEn: 'peaceful Indonesian village courtyard bathed in warm pre-sunset Ramadhan lantern light',
  },
  {
    id: 'al_khawarizmi',
    nama: 'Al-Khawarizmi',
    gender: 'putra',
    julukan: 'Pahlawan Ilmuwan & Algoritma',
    imajinasi: 'Penjelajah Antariksa',
    gayaBusana: 'koko_peci',
    warna: 'biru langit, perak, dan kuning emas',
    properti: 'buku hologram angka dan pena cahaya algoritma',
    nilaiUtama: 'Berpikir runtut, gemar memecahkan masalah, teliti, dan rendah hati',
    pesanMoral: 'Meneladani Al-Khawarizmi: ilmu matematika, logika, dan teknologi AI digunakan untuk memudahkan kehidupan dan membantu sesama.',
    latarCerita: 'Ruang belajar kreatif dan observatorium bintang di perbukitan Ijen Banyuwangi',
    konflikCerita: 'jadwal dan rute pembagian paket sahur untuk warga desa tertukar sehingga perlu diurutkan ulang dengan logika cerdas',
    posePromptId: 'mengaktifkan buku hologram angka dan pola bintang bercahaya dengan wajah antusias penuh rasa ingin tahu',
    flowActionEn: 'opening a glowing holographic book of golden numbers and geometric stars with an excited smile',
    flowLatarEn: 'bright creative learning observatory overlooking Ijen mountains under warm twilight glow',
  },
  {
    id: 'ibnu_sina',
    nama: 'Ibnu Sina',
    gender: 'putra',
    julukan: 'Pahlawan Kesehatan & Penolong',
    imajinasi: 'Pahlawan Lingkungan',
    gayaBusana: 'koko_peci',
    warna: 'toska cerah, putih bersih, dan hijau daun',
    properti: 'lentera penyembuh dan tas herbal alami',
    nilaiUtama: 'Peduli kesehatan sesama, tekun meneliti alam, dan penuh kasih sayang',
    pesanMoral: 'Meneladani Ibnu Sina: menjaga kesehatan tubuh selama berpuasa, mencintai ilmu pengetahuan, dan merawat sesama dengan tulus.',
    latarCerita: 'Taman tanaman obat dan hutan hijau Alas Purwo Banyuwangi yang sejuk',
    konflikCerita: 'beberapa teman kelelahan karena kurang minum air saat sahur dan cuaca panas saat kegiatan lapangan',
    posePromptId: 'membawa lentera penyembuh berwarna hijau lembut dan tas tanaman obat alami dengan ekspresi ramah penolong',
    flowActionEn: 'holding a gentle emerald healing lantern and caring for glowing herbal leaves with a kind smile',
    flowLatarEn: 'lush sunny Alas Purwo forest garden with soft golden sunbeams and calm atmosphere',
  },
  {
    id: 'bilal_rabah',
    nama: 'Bilal bin Rabah',
    gender: 'putra',
    julukan: 'Simbol Keteguhan & Suara Emas',
    imajinasi: 'Superhero',
    gayaBusana: 'koko_peci',
    warna: 'oranye senja, putih mutiara, dan cokelat keemasan',
    properti: 'lencana gelombang suara emas dan lentera masjid',
    nilaiUtama: 'Teguh iman, sabar dalam ujian, rendah hati, dan menghargai setiap orang',
    pesanMoral: 'Meneladani Bilal bin Rabah: setiap anak berharga di sisi Allah; keteguhan iman, kesabaran, dan suara kebaikan menginspirasi dunia.',
    latarCerita: 'Menara dan pelataran Masjid Agung Banyuwangi menjelang waktu azan Maghrib',
    konflikCerita: 'seorang teman merasa minder tampil di depan kelas karena kurang percaya diri',
    posePromptId: 'berpose teguh dan penuh syukur dengan lencana gelombang cahaya emas yang memancar hangat dari dada',
    flowActionEn: 'smiling bravely with warm golden soundwave light glowing gently near his heart',
    flowLatarEn: 'peaceful Banyuwangi mosque courtyard at warm golden sunset with glowing lanterns',
  },
  {
    id: 'thariq_ziyad',
    nama: 'Thariq bin Ziyad',
    gender: 'putra',
    julukan: 'Penjelajah Pemberani & Teguh Tekad',
    imajinasi: 'Penjelajah Antariksa',
    gayaBusana: 'koko_peci',
    warna: 'biru laut, perak, dan emas',
    properti: 'teropong cahaya penjelajah dan kompas angin',
    nilaiUtama: 'Berani melangkah maju, pantang mundur demi kebaikan, dan menjaga amanah',
    pesanMoral: 'Meneladani Thariq bin Ziyad: sekali berniat melakukan kebaikan, melangkahlah dengan tekad kuat dan jangan mudah menyerah.',
    latarCerita: 'Tebing pantai selatan dan perairan selat Bali Banyuwangi saat fajar cerah',
    konflikCerita: 'gelombang pasang menghalangi tim relawan mengirim bantuan buku bacaan ke pesisir',
    posePromptId: 'memegang teropong cahaya penjelajah sambil menatap cakrawala dengan ekspresi berani dan optimis',
    flowActionEn: 'looking through a glowing golden spyglass toward the horizon with determined cheerful expression',
    flowLatarEn: 'scenic Banyuwangi coastline cliffs at golden sunrise with calm shimmering ocean waves',
  },
  {
    id: 'pangeran_diponegoro',
    nama: 'Pangeran Diponegoro',
    gender: 'putra',
    julukan: 'Pahlawan Nusantara Berakhlak Mulia',
    imajinasi: 'Ksatria Masa Depan',
    gayaBusana: 'koko_peci',
    warna: 'putih bersih, hijau zamrud, dan emas batik',
    properti: 'lentera batik Nusantara dan kitab hikmah',
    nilaiUtama: 'Cinta tanah air, jujur, sederhana, dan taat beribadah di bulan Ramadhan',
    pesanMoral: 'Meneladani Pangeran Diponegoro: mencintai budaya bangsa dan agama berjalan beriringan dengan sikap jujur, sederhana, dan membela kebenaran.',
    latarCerita: 'Pendopo taman budaya Banyuwangi dan pedesaan asri berhias lentera Ramadhan',
    konflikCerita: 'anak-anak hampir melupakan permainan dan cerita pahlawan lokal karena terlalu lama bermain gawai',
    posePromptId: 'berbusana jubah putih elegan aksen batik Nusantara membawa lentera cahaya dengan sikap tenang dan berwibawa',
    flowActionEn: 'walking calmly in elegant white Javanese-inspired tunic carrying a glowing Nusantara lantern',
    flowLatarEn: 'traditional Indonesian courtyard pavilion surrounded by trees and warm Ramadhan evening lamps',
  },
  {
    id: 'fatimah_alfihri',
    nama: 'Fatimah Al-Fihri',
    gender: 'putri',
    julukan: 'Pahlawan Pendidikan & Perpustakaan',
    imajinasi: 'Karakter Fantasi',
    gayaBusana: 'gamis_kerudung',
    warna: 'biru safir, putih mutiara, dan kuning emas',
    properti: 'lentera perpustakaan dan pena cahaya ilmu',
    nilaiUtama: 'Cinta ilmu, gemar membaca, dan ikhlas berbagi fasilitas belajar untuk sesama',
    pesanMoral: 'Meneladani Fatimah Al-Fihri: ilmu pengetahuan adalah cahaya; berbagi kesempatan belajar adalah warisan kebaikan yang abadi.',
    latarCerita: 'Perpustakaan taman baca ceria berarsitektur lengkung indah di Banyuwangi',
    konflikCerita: 'sudut baca anak di kampung sepi dan buku-bukunya berantakan sebelum acara pesantren kilat',
    posePromptId: 'tersenyum anggun memegang pena cahaya dan lentera buku bercahaya emas dengan busana gamis kerudung rapi',
    flowActionEn: 'holding a glowing golden quill pen and floating book lantern with a warm inspiring smile',
    flowLatarEn: 'warm sunlit Islamic library garden with arched doorways and glowing hanging lanterns',
  },
  {
    id: 'mariam_asturlabi',
    nama: 'Mariam Al-Asturlabi',
    gender: 'putri',
    julukan: 'Ilmuwan Astronom & Penjelajah Bintang',
    imajinasi: 'Penjelajah Antariksa',
    gayaBusana: 'gamis_kerudung',
    warna: 'ungu indigo, perak bintang, dan kuning emas',
    properti: 'astrolab bintang bercahaya untuk navigasi',
    nilaiUtama: 'Teliti, kreatif menciptakan karya bermanfaat, dan mengagumi ciptaan Allah',
    pesanMoral: 'Meneladani Mariam Al-Asturlabi: ketekunan belajar sains dan astronomi membantu penentuan waktu ibadah dan navigasi manusia.',
    latarCerita: 'Balkon pengamatan langit senja Ramadhan untuk melihat hilal dan bintang di Banyuwangi',
    konflikCerita: 'alat penunjuk arah kiblat dan waktu senja di perkemahan Ramadhan perlu dikalibrasi ulang',
    posePromptId: 'mengangkat astrolab emas bercahaya bintang dengan mata berbinar menatap langit senja',
    flowActionEn: 'rotating a glowing golden star astrolabe gently while gazing joyfully at the twilight sky',
    flowLatarEn: 'starry twilight rooftop observatory in Banyuwangi with crescent moon and warm lanterns',
  },
  {
    id: 'rufaidah',
    nama: 'Rufaidah Al-Aslamiyah',
    gender: 'putri',
    julukan: 'Pelopor Perawat & Kemanusiaan',
    imajinasi: 'Pahlawan Lingkungan',
    gayaBusana: 'gamis_kerudung',
    warna: 'hijau toska, putih bersih, dan emas lembut',
    properti: 'tas medis cahaya dan botol air minum penolong',
    nilaiUtama: 'Sigap menolong yang sakit, lembut hati, bersih, dan penuh empati',
    pesanMoral: 'Meneladani Rufaidah Al-Aslamiyah: menjadi pribadi yang peduli kesehatan, cekatan menolong teman, dan menjaga kebersihan.',
    latarCerita: 'Posko kesehatan ramah anak di taman kegiatan Ramadhan Banyuwangi',
    konflikCerita: 'seekor burung pantai terluka ringan dan seorang adik terjatuh saat bermain sore menunggu buka puasa',
    posePromptId: 'membawa tas medis bercahaya lembut dengan senyum tulus siap menolong siapa saja yang membutuhkan',
    flowActionEn: 'kneeling gently to offer a glowing first-aid kit and soothing light with a caring smile',
    flowLatarEn: 'peaceful sunlit community garden tent decorated with Ramadhan lanterns',
  },
  {
    id: 'aisyah_abubakar',
    nama: 'Aisyah binti Abu Bakar',
    gender: 'putri',
    julukan: 'Guru Cerdas & Penjaga Hikmah',
    imajinasi: 'Karakter Fantasi',
    gayaBusana: 'gamis_kerudung',
    warna: 'hijau zamrud, krem lembut, dan emas',
    properti: 'gulungan catatan hikmah dan lencana cahaya ilmu',
    nilaiUtama: 'Cerdas bertanya, kuat hafalan, jujur menyampaikan kebenaran, dan suka mengajar',
    pesanMoral: 'Meneladani Aisyah RA: jangan malu bertanya untuk belajar hal baik, kuatkan ingatan, dan bagikan ilmu dengan bahasa yang santun.',
    latarCerita: 'Serambi taman masjid yang teduh tempat anak-anak berdiskusi dan belajar bersama',
    konflikCerita: 'kabar tidak benar (hoaks) tentang jadwal kegiatan sekolah tersebar di grup chat anak-anak',
    posePromptId: 'memegang gulungan catatan cahaya sambil tersenyum ramah seperti guru muda yang bijak dan santun',
    flowActionEn: 'opening a glowing scroll of wisdom and speaking warmly to friends with cheerful hand gesture',
    flowLatarEn: 'bright peaceful mosque garden courtyard with warm morning light and gentle breeze',
  },
  {
    id: 'khadijah',
    nama: 'Khadijah binti Khuwailid',
    gender: 'putri',
    julukan: 'Dermawan Bijaksana & Penuh Kasih',
    imajinasi: 'Superhero',
    gayaBusana: 'gamis_kerudung',
    warna: 'emas hangat, putih mutiara, dan toska',
    properti: 'kotak berkah sedekah bercahaya dan lentera ketenangan',
    nilaiUtama: 'Jujur dalam usaha, bijaksana mengambil keputusan, dan sangat dermawan',
    pesanMoral: 'Meneladani Khadijah RA: kejujuran dan kerja keras mendatangkan keberkahan, apalagi jika dipakai untuk berbagi kepada yang membutuhkan.',
    latarCerita: 'Pasar takjil ramah lingkungan di Banyuwangi yang tertib dan penuh senyum warga',
    konflikCerita: 'banyak pedagang kecil kewalahan karena hujan sore sehingga dagangan takjil terancam tidak terjual',
    posePromptId: 'membawa kotak berkah berbagi bercahaya emas dengan senyum tenang yang menumbuhkan semangat',
    flowActionEn: 'sharing a glowing golden basket of treats gracefully with a warm encouraging smile',
    flowLatarEn: 'cheerful Indonesian Ramadhan neighborhood market illuminated by warm golden lanterns',
  },
  {
    id: 'nusaybah',
    nama: 'Nusaybah binti Ka\'ab',
    gender: 'putri',
    julukan: 'Srikandi Pelindung Pemberani',
    imajinasi: 'Ksatria Masa Depan',
    gayaBusana: 'gamis_kerudung',
    warna: 'biru langit, perak, dan hijau zamrud',
    properti: 'perisai pelindung cahaya bulan sabit',
    nilaiUtama: 'Berani membela kebenaran, melindungi teman, dan setia menjaga amanah',
    pesanMoral: 'Meneladani Nusaybah RA: keberanian sejati digunakan untuk melindungi yang lemah, mencegah perundungan (bullying), dan menjaga kebenaran.',
    latarCerita: 'Taman sekolah Banyuwangi saat menjaga keselamatan adik-adik kelas',
    konflikCerita: 'seorang siswa baru diejek di halaman sekolah dan butuh teman yang berani membelanya dengan cara santun',
    posePromptId: 'berdiri tegap santun dengan perisai cahaya pelindung persahabatan dan senyum berani yang menenangkan',
    flowActionEn: 'raising a glowing protective energy shield calmly to protect friends with a brave smile',
    flowLatarEn: 'bright green schoolyard park at golden afternoon light with warm hopeful atmosphere',
  },
  {
    id: 'cut_nyak_dhien',
    nama: 'Cut Nyak Dhien',
    gender: 'putri',
    julukan: 'Srikandi Nusantara Tangguh',
    imajinasi: 'Pahlawan Lingkungan',
    gayaBusana: 'gamis_kerudung',
    warna: 'merah marun lembut, emas batik, dan putih',
    properti: 'lentera semangat Nusantara dan kompas pelestari alam',
    nilaiUtama: 'Keteguhan hati, cinta tanah air, pantang menyerah, dan menjaga amanah',
    pesanMoral: 'Meneladani Cut Nyak Dhien: semangat juang yang ikhlas dan pantang menyerah harus terus hidup untuk membangun negeri yang lebih baik.',
    latarCerita: 'Lereng pegunungan hijau Banyuwangi dan taman pusaka Nusantara',
    konflikCerita: 'jalur pendakian edukasi alam rusak akibat sampah dan perlu gerakan cepat anak muda untuk memulihkannya',
    posePromptId: 'mengenakan busana santun Nusantara beraksen emas batik sambil mengangkat lentera semangat tinggi',
    flowActionEn: 'lifting a glowing Nusantara lantern high on a scenic green hillside with inspiring smile',
    flowLatarEn: 'lush Indonesian mountain ridge at golden sunrise with soft mist and warm light',
  },
];

export const MISSION_BADGES: Record<LearningStageId, string> = {
  diagnosis: 'Pencari Bekal',
  selfie_superhero: 'Peracik Pahlawan',
  character_design: 'Desainer Tokoh 3D',
  storyboard: 'Penulis 5 Adegan',
  google_flow: 'Sutradara Flow',
  video_editing: 'Editor Klip Muda',
  presentasi: 'Bintang Panggung',
  evaluasi: 'Sutradara Lulus',
};



