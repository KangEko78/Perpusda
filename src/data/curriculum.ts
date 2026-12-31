import type { AvatarPreset, CharacterImagination, LearningStageId, QuizQuestion, SpeakerId, SpeakerModule } from '../types/studio.ts';

export const LEARNING_STAGES: {
  id: LearningStageId;
  nomor: string;
  judul: string;
  singkat: string;
  hari: string;
}[] = [
  { id: 'diagnosis', nomor: '01', judul: 'Diagnosis Awal', singkat: 'Ukur bekal awal & minat', hari: 'Hari 1' },
  { id: 'flipbook_muslim', nomor: '02', judul: 'Flipbook Tokoh Muslim', singkat: 'Kisah teladan di Gemini /canvas', hari: 'Hari 1' },
  { id: 'selfie_superhero', nomor: '03', judul: 'Selfie to Superhero', singkat: 'Template prompt karakter 3D', hari: 'Hari 1' },
  { id: 'character_design', nomor: '04', judul: 'Character Design', singkat: 'Kunci kostum & prompt anchor', hari: 'Hari 1' },
  { id: 'storyboard', nomor: '05', judul: 'Storyboard 5 Adegan', singkat: 'Modifikasi prompt 5 adegan', hari: 'Hari 1' },
  { id: 'google_flow', nomor: '06', judul: 'Google Flow', singkat: 'Prompt video & gerak kamera', hari: 'Hari 2' },
  { id: 'video_editing', nomor: '07', judul: 'Video Editing', singkat: 'Susun klip, audio & teks', hari: 'Hari 2' },
  { id: 'presentasi', nomor: '08', judul: 'Presentasi Karya', singkat: 'Siapkan pitch & tayangan', hari: 'Hari 2' },
  { id: 'evaluasi', nomor: '09', judul: 'Evaluasi Akhir', singkat: 'Posttest & refleksi belajar', hari: 'Hari 2' },
];

export const OPEN_PRACTICE_MODE = true;

export function isStageUnlocked(
  stageId: LearningStageId,
  completedStages: LearningStageId[]
): boolean {
  if (OPEN_PRACTICE_MODE) return true;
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
    judulLab: 'Lab Prompt Flipbook Kisah Teladan Tokoh Islam (Gemini Canvas)',
    tujuanLiterasi: 'Siswa memilih salah satu tokoh Muslim untuk merakit prompt buku komik Flipbook interaktif bergambar & beraudio (siap ditempel di Gemini /canvas) agar mengenal sejarah asli dan memetik moral value.',
    targetStage: 'storyboard',
    tombolStudioLabel: 'Lanjut Praktik di Storyboard',
    variabel: [
      { label: 'Nama & Julukan Tokoh', placeholder: 'Pilih atau tulis tokoh Muslim', defaultVal: 'Muhammad Al-Fatih — Pemimpin Muda & Ahli Strategi' },
      { label: 'Era & Latar Sejarah', placeholder: 'Contoh: Konstantinopel, Abad ke-15', defaultVal: 'Kesultanan Utsmaniyah & Selat Bosphorus (Konstantinopel), Abad ke-15 (1453)' },
      { label: 'Kisah Teladan & Ujian Nyata', placeholder: 'Tulis peristiwa nyata tokoh', defaultVal: 'Sejak muda tekun belajar sains, bahasa, dan strategi sambil menjaga ibadah; saat jalur laut diblokir rantai besi raksasa, ia merancang ide cerdas memindahkan kapal melewati bukit pada malam hari bersama timnya.' },
      { label: 'Moral Value Utama', placeholder: 'Pelajaran hidup untuk siswa', defaultVal: 'Meneladani Muhammad Al-Fatih: bermimpi besar, rajin belajar berbagai ilmu, menjaga shalat, dan pantang menyerah saat menghadapi tantangan.' },
    ],
    templateAwal:
      'Buatkan aplikasi web Flipbook interaktif bergaya [Nama & Julukan Tokoh] berlatar [Era & Latar Sejarah] tentang kisah [Kisah Teladan & Ujian Nyata] dengan pesan moral [Moral Value Utama].',
    panduanModifikasi: [
      'Pilih salah satu dari 14 Tokoh Pahlawan Islam atau tab Doa Ramadhan — prompt Flipbook & 4 prompt gambar Manga/Anime otomatis terisi kisah nyatanya.',
      'Pilih gaya ilustrasi Manga / Anime Adaptif agar tampilan, warna, dan nuansa audio buku sesuai seleramu.',
      'Klik "Salin Prompt /canvas", buka Gemini AI mode /canvas, lalu tempel! Saat aplikasi terbuka, Gemini Canvas otomatis men-generate ilustrasi tiap halaman (sampul lebih dulu, lalu halaman berikutnya di latar belakang) & audio narasi Bahasa Indonesia tanpa perlu klik tombol manual.',
      'Jika akun sekolah membatasi generate gambar di dalam Canvas, cadangan aman tetap tersedia lewat tombol "Salin Gambar" & tempel (Ctrl+V) di bawah.',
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
      { label: 'Character Anchor', placeholder: 'Anak Indonesia bergaya animasi 3D ala Muhammad Al-Fatih', defaultVal: 'Anak Indonesia bergaya animasi 3D ramah anak yang terinspirasi Muhammad Al-Fatih, memakai rompi batik hijau zamrud, peci, dan baju putih emas' },
      { label: 'Aksi Tunggal', placeholder: 'memegang kompas bercahaya dan menunjuk ke depan', defaultVal: 'memegang kompas kuningan bercahaya lalu menunjuk ke depan dengan senyum tenang percaya diri' },
      { label: 'Latar & Cahaya', placeholder: 'pelabuhan Banyuwangi senja hangat', defaultVal: 'pelabuhan Banyuwangi saat senja Ramadhan keemasan dengan cahaya lentera lembut' },
      { label: 'Gerakan Kamera', placeholder: 'Kamera mengikuti langkah tokoh', defaultVal: 'kamera mengikuti langkah tokoh ke depan dengan mulus' },
    ],
    templateAwal:
      'Video animasi 3D ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). [Character Anchor], sedang [Aksi Tunggal], berlatar [Latar & Cahaya]. Wajah dan kostum konsisten, suasana hangat menyambut Ramadhan, [Gerakan Kamera], mode hemat Veo Fast 5 detik. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "Ayo kita melangkah maju dengan ilmu dan semangat!". TANPA musik latar (no background music). TANPA subtitle atau teks di layar (no subtitles, no text overlay).',
    panduanModifikasi: [
      'Gunakan 1 aksi saja per klip 5 detik agar gerakan karakter di Google Flow tetap stabil dan hemat kredit (total ≤50 kredit).',
      'Pilih mode Frames to Video saat mengunggah gambar karakter atau panel storyboard 9:16, dan atur ukuran layar ke 9:16 (vertikal).',
      'Pastikan prompt menyertakan dialog Bahasa Indonesia serta larangan musik latar dan subtitle agar audio fokus ke suara tokoh.',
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
    subjudul: 'Merakit Prompt Flipbook 3D Kisah Teladan Tokoh Islam & Doa Ramadhan di Gemini /canvas',
    durasiMenit: 90,
    hariSesi: 'Hari 1 · Sesi Pagi (08.30 – 10.00 WIB)',
    warnaAksen: 'sky',
    tujuan: [
      'Memahami cara kerja AI Generatif sebagai mitra belajar kreatif bagi siswa kelas 5–9.',
      'Menerapkan etika privasi anak (COPPA), adab visual Islam, dan kebiasaan cek fakta sejarah (anti-halusinasi AI).',
      'Merakit prompt Flipbook 3D interaktif bergambar & beraudio untuk dijalankan langsung di Gemini AI mode /canvas.',
    ],
    penjelasan: [
      {
        judul: 'AI sebagai Kuas Ajaib, Bukan Pengganti Imajinasi',
        isi: 'AI Generatif bekerja dengan mempelajari pola bahasa dan gambar. Kamu tetap menjadi penulis sekaligus kurator yang menentukan tokoh teladan, gaya visual Manga/Anime, dan pesan moral yang ingin dibagikan.',
      },
      {
        judul: 'Anatomi Prompt Flipbook Kisah Teladan',
        isi: 'Prompt yang kuat memuat 4 bagian utama: Nama & Julukan Tokoh, Era & Latar Sejarah, Kisah Teladan & Ujian Nyata, serta Moral Value Utama — lalu disesuaikan dengan tingkat bahasa SD/SMP dan gaya ilustrasi.',
      },
      {
        judul: 'Etika Privasi Anak & Adab Visual Islam',
        isi: 'Jangan memasukkan data pribadi (alamat rumah, nomor HP, foto tanpa izin wali). Dalam berkarya bertema Islam, dilarang menggambarkan Nabi/Rasul; khusus tokoh Sahabat dan Ummahatul Mukminin, gunakan visual penuh takzim seperti simbol cahaya, lentera, arsitektur, atau siluet lembut tanpa detail wajah.',
      },
      {
        judul: 'Wajib Cek Fakta Sejarah (Anti-Halusinasi AI)',
        isi: 'AI terkadang mengarang tahun, kota, atau dialog fiktif agar terdengar meyakinkan. Setelah Flipbook selesai dibuat di Gemini /canvas, selalu baca ulang dan cocokkan nama, tahun, serta peristiwa sejarahnya bersama guru atau buku rujukan terpercaya.',
      },
    ],
    aktivitas: {
      judul: 'Aktivitas Mandiri: Buat Flipbook Kisah Teladan di Gemini /canvas',
      langkah: [
        'Pilih salah satu dari 14 Tokoh Pahlawan Islam (atau tab Doa Ramadhan) di Lab sebelah kanan.',
        'Atur Gaya Visual Manga/Anime, Level Pembaca (SD / SMP), dan aktifkan opsi Kuis Mini bila ingin latihan seru di akhir buku.',
        'Klik "Salin Prompt /canvas", buka Gemini AI, aktifkan mode Canvas, lalu tempel prompt hingga Flipbook 3D beraudio terbuka.',
        'Periksa kembali fakta sejarah (tahun, lokasi, kisah) dan moral value yang dihasilkan AI bersama guru atau teman.',
      ],
    },
    kuis: [
      {
        id: 'sum_q1',
        topik: 'AI Literacy',
        pertanyaan: 'Siapa yang menjadi pengendali utama ide, nilai moral, dan pemeriksaan fakta saat membuat Flipbook dengan AI?',
        pilihan: ['Siswa/kreatornya sendiri bersama bimbingan guru', 'Mesin AI secara acak', 'Browser internet'],
        jawabanBenar: 0,
        penjelasan: 'AI membantu memvisualisasikan buku, tetapi arah cerita, adab visual, dan kebenaran fakta ditentukan oleh siswa.',
      },
      {
        id: 'sum_q2',
        topik: 'Etika Visual & Privasi',
        pertanyaan: 'Sikap yang TEPAT saat membuat ilustrasi AI bertema tokoh Sahabat Nabi atau Ummahatul Mukminin adalah...',
        pilihan: [
          'Menggambar detail wajah secara bebas tanpa aturan',
          'Menggunakan visual takzim seperti cahaya, lentera, arsitektur bersejarah, atau siluet lembut tanpa detail wajah',
          'Memasukkan alamat rumah dan kata sandi akun ke prompt',
        ],
        jawabanBenar: 1,
        penjelasan: 'Adab visual menjaga penghormatan terhadap tokoh mulia sekaligus tetap melindungi privasi data pribadi anak.',
      },
      {
        id: 'sum_q3',
        topik: 'Anti-Halusinasi AI',
        pertanyaan: 'Apa yang harus dilakukan setelah Gemini /canvas selesai membuat Flipbook sejarah tokoh Islam?',
        pilihan: [
          'Langsung percaya 100% tanpa membacanya ulang',
          'Membaca ulang dan mengecek kebenaran nama, tahun, serta peristiwa sejarah bersama guru atau sumber terpercaya',
          'Menghapus seluruh pesan moral di halaman penutup',
        ],
        jawabanBenar: 1,
        penjelasan: 'AI dapat mengalami halusinasi (mengarang detail), sehingga cek fakta adalah bagian penting dari literasi AI.',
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
      judul: 'Contoh Prompt Siap Pakai Google Flow (Adegan Aksi · 9:16 · Bahasa Indonesia)',
      prompt: 'Video animasi 3D ramah anak, ukuran/rasio video 9:16 (vertikal / portrait). Anak Indonesia pahlawan muda yang terinspirasi Muhammad Al-Fatih memakai rompi batik hijau zamrud dan peci rapi, memegang kompas kuningan bercahaya di pelabuhan Banyuwangi saat senja Ramadhan keemasan. Wajah dan kostum konsisten, kamera mengikuti langkah tokoh ke depan dengan mulus, mode hemat Veo Fast 5 detik. Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia (jangan gunakan Bahasa Inggris): "Ayo kita nyalakan lentera harapan bersama!". TANPA musik latar (no background music). TANPA subtitle atau teks di layar (no subtitles, no text overlay).',
      catatan: 'Salin prompt dari Lab sebelah kanan lalu buka Google Flow (pilih ukuran 9:16 vertikal) langsung di perangkatmu.',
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
    tips: 'Tulis subjek + latar + pencahayaan + gerakan kamera + rasio 9:16 vertikal dalam Bahasa Indonesia, tanpa musik latar dan tanpa subtitle.',
  },
  {
    judul: 'Frames to Video',
    ringkas: 'Menjadikan gambar karakter/storyboard sebagai frame awal (dan/atau akhir) video.',
    kapanDipakai: 'WAJIB dipilih saat menganimasikan tokoh Superhero hasil desainmu agar wajah dan kostum tetap konsisten.',
    tips: 'Unggah panel storyboard 9:16 atau kartu karakter, pilih rasio 9:16, lalu cantumkan dialog Bahasa Indonesia tanpa musik latar dan subtitle.',
  },
  {
    judul: 'Gerakan Kamera',
    ringkas: 'Mengarahkan sudut pandang penonton seperti sutradara film.',
    kapanDipakai: 'Pilih 1 gerakan saja per klip agar hasil video stabil dan tidak berputar memusingkan.',
    tips: 'Gunakan Bahasa Indonesia yang lugas: "kamera geser pelan ke kanan", "mendekat ke wajah", "mengikuti tokoh", atau "diam setengah badan".',
  },
  {
    judul: 'Gerakan Karakter',
    ringkas: 'Mendeskripsikan aksi spesifik yang dilakukan tokoh utama.',
    kapanDipakai: 'Adegan inti membutuhkan aksi jelas seperti menunjuk, berlari, mengaktifkan alat, atau melambaikan tangan.',
    tips: 'Gunakan kata kerja visual yang jelas + 1 kalimat percakapan Bahasa Indonesia pendek (maksimal 12 kata).',
  },
  {
    judul: 'Konsistensi Visual',
    ringkas: 'Menjaga penampilan tokoh & gaya animasi 3D seragam dari awal sampai akhir.',
    kapanDipakai: 'Di setiap prompt video, kunci gaya animasi 3D ramah anak, rasio 9:16 vertikal, pencahayaan, dan warna kostum yang sama.',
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

export type MangaStyleId = 'anime_sinematik' | 'shonen_cerah' | 'manga_monokrom' | 'chibi_edukasi';

export type AgeLevelId = 'sd' | 'smp';

export interface AgeLevelPreset {
  id: AgeLevelId;
  label: string;
  rentang: string;
  promptDesc: string;
}

export const AGE_LEVEL_PRESETS: AgeLevelPreset[] = [
  {
    id: 'sd',
    label: 'SD Kelas 5–6',
    rentang: 'Ringkas & ceria',
    promptDesc: 'Gunakan bahasa Indonesia hangat, sederhana, dan ceria untuk siswa SD kelas 5–6 (2–3 kalimat pendek per halaman, kosakata mudah dipahami, fakta sejarah pokok yang ramah anak, serta pertanyaan refleksi ringan).',
  },
  {
    id: 'smp',
    label: 'SMP Kelas 7–9',
    rentang: 'Fakta lebih kaya',
    promptDesc: 'Gunakan bahasa Indonesia inspiratif dan runtut untuk siswa SMP kelas 7–9 (narasi sedikit lebih mendalam, konteks era/tahun/lokasi sejarah akurat, kutipan hikmah bermakna, serta pertanyaan refleksi kritis yang membumi).',
  },
];

export interface MangaStylePreset {
  id: MangaStyleId;
  label: string;
  singkat: string;
  promptDesc: string;
  audioMood: string;
  imageStyleEn: string;
}

export const MANGA_STYLE_PRESETS: MangaStylePreset[] = [
  {
    id: 'anime_sinematik',
    label: 'Anime Sinematik',
    singkat: 'Senja emas & bokeh hangat',
    promptDesc: 'Anime Sinematik bergaya buku cerita klasik (pencahayaan senja keemasan hangat, langit dramatis, bokeh lembut, bayangan lipatan buku halus, palet warna hangat elegan).',
    audioMood: 'musik latar akustik/oud hangat yang tenang dan menyentuh',
    imageStyleEn: 'Makoto Shinkai and Studio Ghibli inspired cinematic anime book illustration, dramatic golden sunset sky, volumetric god rays, warm glowing bokeh, ultra detailed painted background, rich painterly shading, respectful and kid-friendly, no text, no watermark',
  },
  {
    id: 'shonen_cerah',
    label: 'Shonen Cerah',
    singkat: 'Aksi heroik & tinta tegas',
    promptDesc: 'Manga/Anime Shonen Cerah (garis tinta tegas dinamis, efek speedlines ringan pada momen penting, kontras warna heroik biru-emas, balon dialog energik).',
    audioMood: 'musik latar petualangan orkestra ringan yang membangkitkan semangat',
    imageStyleEn: 'vibrant high-quality shonen anime illustration, crisp dynamic ink linework, heroic sapphire-blue and gold color palette, dramatic lighting, refined cell shading, inspiring historical adventure atmosphere, respectful and kid-friendly, no text, no watermark',
  },
  {
    id: 'manga_monokrom',
    label: 'Manga Monokrom',
    singkat: 'Hitam-putih & screentone',
    promptDesc: 'Manga Monokrom Klasik (tinta hitam-putih tajam di atas kertas krem buku, pola titik halftone screentone artistik, panel tegas, aksen tipografi emas lembut).',
    audioMood: 'musik latar piano/kecapi lembut bernuansa sejarah klasik',
    imageStyleEn: 'classic Japanese historical manga ink illustration, crisp dip-pen black and white linework on warm cream archival paper, delicate halftone screentone shading, subtle golden accent rim light, museum-grade composition, no text, no watermark',
  },
  {
    id: 'chibi_edukasi',
    label: 'Chibi Edukasi',
    singkat: 'Lucu, pastel & ramah SD',
    promptDesc: 'Chibi Edukasi Ceria (proporsi karakter imut ramah anak SD/SMP, warna pastel hangat, balon dialog membulat bersih, ornamen bintang & lentera lembut).',
    audioMood: 'musik latar akustik ceria lembut seperti dongeng anak',
    imageStyleEn: 'charming storybook chibi anime illustration for children, soft pastel watercolor textures, warm glowing lanterns and tiny stars, expressive kind eyes, rounded clean linework, modest historical attire, no text, no watermark',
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
  // Metadata kisah sejarah asli untuk Flipbook Interaktif Materi Pak Sumarli
  eraSejarah: string;
  latarSejarah: string;
  siapaMereka: string;
  kisahTeladan: string;
  pertanyaanRefleksi: string;
  isSahabatTakzim?: boolean;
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
    eraSejarah: 'Kesultanan Utsmaniyah & Selat Bosphorus (Konstantinopel), Abad ke-15 (1453)',
    latarSejarah: 'Perairan Selat Bosphorus dan benteng megah Konstantinopel (kini Istanbul, Turki) di bawah cahaya senja tahun 1453',
    siapaMereka: 'Sultan Muhammad II (Mehmed II) yang memimpin di usia 21 tahun, menguasai banyak bahasa, matematika, sains, dan strategi, serta sangat tekun beribadah.',
    kisahTeladan: 'Sejak muda ia tekun belajar bersama guru-gurunya. Ketika jalur laut Konstantinopel ditutup rantai besi raksasa, ia tidak menyerah dan justru merancang strategi cerdas memindahkan kapal melewati daratan berbukit pada malam hari dengan kerja sama tim yang disiplin.',
    pertanyaanRefleksi: 'Ilmu atau kebiasaan baik apa yang ingin kamu latih dengan disiplin agar cita-citamu tercapai?',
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
    eraSejarah: 'Mesir, Syam & Yerusalem, Abad ke-12 (1187)',
    latarSejarah: 'Gerbang kota bersejarah Yerusalem dan padang Levant yang hangat pada abad ke-12',
    siapaMereka: 'Panglima dan pemimpin Muslim yang terkenal di seluruh dunia—baik kawan maupun lawan—karena kejujuran, keadilan, dan sikap pemaafnya.',
    kisahTeladan: 'Ketika berhasil membebaskan Yerusalem, Salahuddin tidak membalas dendam. Ia menjamin keselamatan warga sipil, memberi izin pulang yang aman bagi keluarga yang kalah, dan bahkan mengutus tabib untuk mengobati lawan yang sakit—membuktikan bahwa akhlak mulia lebih agung daripada kekuasaan.',
    pertanyaanRefleksi: 'Bagaimana cara kamu tetap bersikap adil dan pemaaf ketika berbeda pendapat dengan teman?',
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
    eraSejarah: 'Baitul Hikmah, Baghdad, Abad ke-9',
    latarSejarah: 'Perpustakaan megah Baitul Hikmah di Baghdad abad ke-9 yang dipenuhi gulungan kitab, astrolab, dan cahaya lentera ilmu',
    siapaMereka: 'Muhammad bin Musa al-Khawarizmi, ilmuwan besar yang dijuluki Bapak Aljabar dan asal-usul kata "Algoritma" yang menjadi dasar komputer serta AI modern.',
    kisahTeladan: 'Di Baitul Hikmah, Al-Khawarizmi dengan tekun menyederhanakan hitungan rumit menjadi langkah-langkah logis yang jelas agar siapa pun bisa menyelesaikan masalah pembagian waris, perdagangan, dan navigasi dengan adil dan mudah.',
    pertanyaanRefleksi: 'Masalah sehari-hari apa yang bisa kamu selesaikan dengan langkah berpikir runtut dan teliti?',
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
    eraSejarah: 'Bukhara & Persia, Abad ke-10–11',
    latarSejarah: 'Ruang baca herbal, perpustakaan istana, dan kebun tanaman obat klasik di Bukhara pada abad ke-10',
    siapaMereka: 'Dokter dan ilmuwan genius bernama Abu Ali al-Husayn bin Sina (Avicenna) yang menulis kitab kedokteran legendaris "Al-Qanun fi at-Tibb", rujukan dunia selama ratusan tahun.',
    kisahTeladan: 'Sejak usia remaja Ibnu Sina sangat haus ilmu dan sabar merawat pasien tanpa membedakan kaya atau miskin. Ia meneliti pentingnya air bersih, pola makan, istirahat, serta kebersihan untuk menjaga tubuh tetap sehat dan kuat.',
    pertanyaanRefleksi: 'Kebiasaan sehat apa yang bisa kamu jaga setiap hari seperti pesan Ibnu Sina?',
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
    eraSejarah: 'Makkah & Madinah, Abad ke-7',
    latarSejarah: 'Siluet gurun Makkah saat fajar dan pelataran Masjid Nabawi di Madinah bermandikan cahaya keemasan abad ke-7',
    siapaMereka: 'Sahabat mulia dan muazin pertama dalam Islam yang dikenal karena suara emasnya yang menyentuh hati serta keteguhan imannya yang luar biasa.',
    kisahTeladan: 'Meski pernah mengalami ujian berat dan diremehkan karena asal-usulnya, Bilal tetap sabar, teguh memegang kebenaran, dan mengucapkan kata keteguhan "Ahad". Ketika kebebasan datang, ia dipercaya mengumandangkan azan pertama yang memanggil manusia kepada kebaikan.',
    pertanyaanRefleksi: 'Bagaimana cara kita menghargai semua teman tanpa membeda-bedakan latar belakang?',
    isSahabatTakzim: true,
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
    eraSejarah: 'Selat Gibraltar (Jabal Thariq) & Andalusia, Abad ke-8 (711)',
    latarSejarah: 'Pesisir bertebing tinggi Selat Gibraltar dengan layar kapal kayu di bawah sinar fajar biru laut abad ke-8',
    siapaMereka: 'Pemimpin dan penjelajah berani yang namanya diabadikan pada "Jabal Thariq" (Gibraltar) serta membuka babak peradaban ilmu dan seni di Andalusia.',
    kisahTeladan: 'Menghadapi selat berombak besar dan perjalanan yang penuh tantangan, Thariq menumbuhkan semangat optimis di hati pasukannya: keberanian, doa, dan tekad yang bulat mampu membuka jalan menuju masa depan yang lebih baik.',
    pertanyaanRefleksi: 'Langkah kecil apa yang perlu keberanian untuk kamu mulai minggu ini?',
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
    eraSejarah: 'Yogyakarta & Tanah Jawa, Abad ke-19 (1825–1830)',
    latarSejarah: 'Pendopo pedesaan Tegalrejo Yogyakarta yang asri, sawah berkabut pagi, dan perbukitan Menoreh abad ke-19',
    siapaMereka: 'Pahlawan Nasional Indonesia yang memimpin perjuangan membela rakyat dengan hidup sederhana, taat beribadah, dan berpegang teguh pada nilai moral.',
    kisahTeladan: 'Walau lahir sebagai bangsawan keraton, Pangeran Diponegoro memilih tinggal bersama rakyat di Tegalrejo. Ia gemar berdiskusi di surau, menghormati orang tua dan ulama, serta menolak ketidakadilan dengan keteguhan hati demi melindungi sesama.',
    pertanyaanRefleksi: 'Sikap sederhana dan peduli apa yang bisa kamu contoh dari Pangeran Diponegoro?',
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
    eraSejarah: 'Kota Fez, Maroko, Abad ke-9 (859)',
    latarSejarah: 'Halaman lengkung marmer dan taman baca Universitas Al-Qarawiyyin di kota Fez, Maroko abad ke-9',
    siapaMereka: 'Perempuan Muslimah dermawan dan visioner yang mendirikan Universitas Al-Qarawiyyin di Fez, Maroko—universitas tertua di dunia yang masih beroperasi hingga kini.',
    kisahTeladan: 'Ketika menerima warisan keluarga, Fatimah tidak menggunakannya untuk kemewahan pribadi. Ia dengan ikhlas berpuasa dan mengawasi langsung pembangunan masjid sekaligus pusat ilmu dan perpustakaan agar ribuan orang dari berbagai penjuru bisa belajar.',
    pertanyaanRefleksi: 'Jika kamu bisa berbagi ilmu atau buku kepada teman, apa yang ingin kamu bagikan?',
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
    eraSejarah: 'Aleppo, Suriah, Abad ke-10',
    latarSejarah: 'Balkon pengamatan bintang berarsitektur batu hangat di kota Aleppo abad ke-10 di bawah langit malam bertabur bintang',
    siapaMereka: 'Ilmuwan dan perajin instrumen astronomi perempuan (astrolab) yang karyanya begitu presisi sehingga dipercaya untuk menentukan arah kiblat, waktu shalat, dan navigasi pelaut.',
    kisahTeladan: 'Mariam belajar dengan sabar bersama ayahnya merakit piringan kuningan astrolab berhitung sudut bintang secara sangat teliti. Karyanya menjadi bukti bahwa perempuan pun bisa berkontribusi besar dalam sains dan teknologi.',
    pertanyaanRefleksi: 'Pelajaran sains atau kreativitas apa yang paling membuatmu takjub dengan ciptaan Allah?',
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
    eraSejarah: 'Madinah, Abad ke-7',
    latarSejarah: 'Tenda kesehatan bersih bernuansa cahaya pagi hangat di pelataran oasis Madinah abad ke-7',
    siapaMereka: 'Pelopor perawat dan pekerja kemanusiaan pertama dalam sejarah Islam yang mendirikan tenda medis untuk merawat pasien dan melatih relawan kesehatan.',
    kisahTeladan: 'Rufaidah tidak hanya mengobati luka dengan sigap, tetapi juga memperhatikan kebersihan lingkungan, gizi pasien, serta mengajak perempuan lain belajar ilmu perawatan agar semakin banyak orang yang tertolong.',
    pertanyaanRefleksi: 'Tindakan kepedulian kecil apa yang bisa kamu lakukan saat ada teman yang sakit atau butuh bantuan?',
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
    eraSejarah: 'Madinah, Abad ke-7',
    latarSejarah: 'Serambi majelis ilmu Madinah yang teduh dengan gulungan naskah, pena bambu, dan cahaya pagi lembut abad ke-7',
    siapaMereka: 'Ummul Mukminin sekaligus guru besar yang sangat cerdas, ahli bahasa, sastra, sejarah, serta menjadi rujukan ribuan murid dan sahabat dalam memahami agama.',
    kisahTeladan: 'Aisyah RA dikenal tak pernah malu bertanya sampai benar-benar paham dan selalu memverifikasi informasi dengan jujur. Ilmu yang ia pelajari lalu dibagikan kembali dengan bahasa yang lembut sehingga bermanfaat bagi generasi berikutnya.',
    pertanyaanRefleksi: 'Mengapa penting untuk bertanya dan mengecek kebenaran sebelum menyebarkan sebuah berita?',
    isSahabatTakzim: true,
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
    eraSejarah: 'Makkah, Abad ke-6–7',
    latarSejarah: 'Suasana kafilah dagang yang jujur dan rumah penuh ketenangan bercahaya lentera hangat di Makkah abad ke-7',
    siapaMereka: 'Pengusaha sukses yang dijuluki Ath-Thahirah (yang suci), dikenal karena kejujuran, kecerdasan bisnis, kelembutan hati, dan kedermawanannya.',
    kisahTeladan: 'Khadijah RA selalu memilih pekerja yang jujur dan amanah. Kekayaan yang ia raih dari usaha halal tidak membuatnya sombong—melainkan selalu dibagikan untuk membantu warga yang kesulitan serta menenangkan hati orang-orang di sekitarnya.',
    pertanyaanRefleksi: 'Bagaimana cara melatih kejujuran dan semangat berbagi dari uang saku atau waktumu?',
    isSahabatTakzim: true,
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
    eraSejarah: 'Madinah, Abad ke-7',
    latarSejarah: 'Pemandangan bukit berbatu dan oasis Madinah saat fajar dengan simbol perisai cahaya pelindung abad ke-7',
    siapaMereka: 'Umm Imarah (Nusaybah binti Ka\'ab RA), sahabiyah pemberani yang menjadi teladan kesetiaan, empati, dan keberanian melindungi sesama.',
    kisahTeladan: 'Di saat banyak orang merasa takut dan gentar menghadapi bahaya, Nusaybah RA tampil tenang di garda depan membawa air minum, merawat yang terluka, dan berdiri melindungi orang yang dikasihi demi menegakkan kebenaran.',
    pertanyaanRefleksi: 'Apa yang bisa kamu lakukan jika melihat temanmu diejek atau diperlakukan tidak adil?',
    isSahabatTakzim: true,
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
    eraSejarah: 'Aceh, Indonesia, Akhir Abad ke-19',
    latarSejarah: 'Lembah hijau berkabut dan pegunungan Aceh yang megah dengan arsitektur rumah adat Nusantara abad ke-19',
    siapaMereka: 'Pahlawan Nasional Indonesia dari Tanah Rencong (Aceh) yang memimpin perjuangan rakyat dengan iman, keberanian luar biasa, dan keteguhan hati.',
    kisahTeladan: 'Meskipun menghadapi kehilangan dan keterbatasan penglihatan di usia senja, Cut Nyak Dhien tidak pernah kehilangan harapan. Ia tetap mengingatkan rakyatnya untuk selalu berdoa, mencintai tanah air, dan pantang menyerah membela kebenaran.',
    pertanyaanRefleksi: 'Saat kamu menghadapi tugas sekolah yang sulit, bagaimana kamu menjaga semangat pantang menyerah?',
  },
];

interface HeroVisualAnchor {
  attireEn: string;
  sceneryEn: string;
  coverSceneEn: string;
  spread1SceneEn: string;
  spread2SceneEn: string;
  spread3SceneEn: string;
}

const HERO_VISUAL_ANCHORS: Record<string, HeroVisualAnchor> = {
  al_fatih: {
    attireEn: 'young 21-year-old Ottoman Sultan Mehmed II wearing an authentic pleated white ivory Ottoman kavuk turban (NOT a sailor cap) with a red velvet top and small golden crest, emerald green and deep navy brocade silk kaftan with gold geometric trim, calm wise expression, neat short beard',
    sceneryEn: '1453 Constantinople Bosphorus strait at twilight, towering stone walls, distant historic domed skyline and slender minarets, glowing crescent moon, warm sea mist',
    coverSceneEn: 'heroic half-body portrait standing on a wooden cliff balcony overlooking the Bosphorus strait and 1453 Ottoman ships under a fiery golden-indigo twilight sky, holding a rolled parchment map and brass astrolabe',
    spread1SceneEn: 'young Ottoman prince studying astronomy scrolls, stacked leather books, and brass globes in a candlelit timber palace study overlooking distant Bosphorus domes at dawn',
    spread2SceneEn: 'dramatic moonlit night scene of historic wooden ships being ingeniously hauled on greased timber logs across a misty green hillside above the Golden Horn while lantern bearers guide the way',
    spread3SceneEn: 'peaceful sunrise over the grand domed skyline of Istanbul as the young Sultan walks respectfully toward sunlit stone arches with scholars and citizens, birds soaring in golden light',
  },
  salahuddin: {
    attireEn: 'noble 12th-century Muslim commander Saladin wearing a wrapped ivory-and-gold Levantine turban over a modest steel nasal helmet, dark navy wool cloak with subtle gold embroidery over brushed silver chainmail tunic, calm compassionate eyes, trimmed beard',
    sceneryEn: '12th-century Jerusalem limestone walls, ancient olive groves, arched stone gateways, golden desert twilight and lantern-lit courtyards',
    coverSceneEn: 'dignified portrait standing beside ancient sunlit limestone gates of Jerusalem holding a brass-trimmed crescent shield gently lowered in peace, warm amber sunset illuminating olive trees behind',
    spread1SceneEn: 'young scholar-leader reading wisdom scrolls beneath stone arches in Damascus courtyard with sunlight filtering through carved wooden latticework',
    spread2SceneEn: 'tense golden-hour vista outside walled Jerusalem where tired travelers rest near white tents while flags flutter gently in the desert breeze',
    spread3SceneEn: 'heartwarming scene of merciful peace inside a sunlit courtyard as healers bring clean water and medicine baskets to grateful families, golden doves flying over the domes',
  },
  al_khawarizmi: {
    attireEn: '9th-century Persian Muslim scholar Al-Khawarizmi wearing a neatly wrapped white-and-sky-blue Abbasid turban, flowing royal sapphire scholar robe with silver geometric border, gentle curious smile, neat beard',
    sceneryEn: 'House of Wisdom (Baitul Hikmah) library in 9th-century Baghdad, towering carved wooden bookshelves, glowing brass lanterns, horseshoe arches, starry courtyard sky',
    coverSceneEn: 'inspiring portrait inside the grand Baitul Hikmah observatory holding an open illuminated manuscript floating with subtle golden geometric diagrams and Arabic numerals, glowing brass astrolabe beside him',
    spread1SceneEn: 'wide sweeping shot of the majestic sunlit Baitul Hikmah library filled with scholars reading scrolls, arched marble colonnades, and shimmering courtyard fountain',
    spread2SceneEn: 'close-up over-the-shoulder view of the scholar carefully writing neat step-by-step algebraic equations and geometric star diagrams with a reed quill by warm oil lamp light',
    spread3SceneEn: 'dreamy cinematic transition from ancient glowing golden geometric lines rising from parchment into modern constellations and gentle circuit-like light patterns under a starry indigo sky',
  },
  ibnu_sina: {
    attireEn: '10th-century scholar-physician Ibn Sina (Avicenna) wearing a neat white-and-teal turban, crisp ivory and emerald scholar robe with subtle gold woven trim, warm compassionate expression',
    sceneryEn: 'historic Bukhara courtyard apothecary garden, arched stone windows, terracotta herbal planters, glass flasks, warm morning sunlight',
    coverSceneEn: 'gentle heroic portrait in a lush Bukhara medicinal herb garden holding a glowing emerald glass lantern and the ornate leather-bound medical book Canon of Medicine',
    spread1SceneEn: 'curious teenage scholar studying botanical scrolls and medicinal herbs beside towering shelves in an airy Bukhara palace library bathed in soft sunbeams',
    spread2SceneEn: 'caring physician calmly inspecting clean spring water, fresh green herbs, and handwritten treatment notes at a tidy sunlit courtyard apothecary desk',
    spread3SceneEn: 'peaceful sunlit clinic veranda with healthy blooming trees and golden light symbolizing centuries of medical knowledge shared for humanity',
  },
  bilal_rabah: {
    attireEn: 'NO facial features shown — strictly respectful symbolic perspective: distant soft silhouette from behind wrapped in a simple warm ivory and ochre woven desert cloak, bathed in radiant golden morning light',
    sceneryEn: '7th-century Makkah desert sunrise horizon transitioning to the serene palm-tree courtyard and earthen arches of Masjid Nabawi in Madinah glowing with golden dawn',
    coverSceneEn: 'breathtaking atmospheric scene of a historic terracotta rooftop overlooking palm groves and adobe domes of early Madinah at golden sunrise, a single glowing brass lantern and golden light waves radiating softly across the sky, strictly NO visible faces',
    spread1SceneEn: 'poetic wide landscape of sunlit desert dunes at dawn breaking through soft clouds, a solitary glowing brass oil lantern resting peacefully on warm sandstone',
    spread2SceneEn: 'symbolic dramatic desert sky with towering golden clouds parting into clear brilliant daylight over ancient rocky hills, evoking unwavering patience and inner strength',
    spread3SceneEn: 'serene silhouette seen strictly from behind standing high on a wooden terrace overlooking Madinah palms as delicate golden soundwave particles drift across the glowing sunrise sky',
  },
  thariq_ziyad: {
    attireEn: '8th-century Muslim explorer-commander Tariq ibn Ziyad wearing a wrapped deep-blue and silver turban over modest historical armor, flowing sea-blue wool cape with subtle gold border, resolute optimistic gaze',
    sceneryEn: 'dramatic Strait of Gibraltar cliffs (Jabal Tariq), deep sapphire waves crashing against golden rocky shore, historic wooden dhows with billowing cream sails at dawn',
    coverSceneEn: 'inspiring wide portrait standing on a windswept limestone cliff overlooking the sparkling Strait of Gibraltar and wooden sailing ships beneath glowing sunrise clouds, holding a brass spyglass',
    spread1SceneEn: 'fleet of historic wooden sailing vessels gliding across gleaming deep-blue morning waves toward the iconic towering Rock of Gibraltar silhouetted in golden mist',
    spread2SceneEn: 'dramatic high-angle view of white sea spray splashing against dark coastal rocks while warm sunrise rays pierce stormy clouds above the determined explorer silhouette',
    spread3SceneEn: 'luminous panoramic view of blooming Moorish Andalusian garden arches, turquoise reflecting pools, and glowing libraries bathed in warm afternoon sunlight',
  },
  pangeran_diponegoro: {
    attireEn: '19th-century Indonesian Javanese National Hero Prince Diponegoro wearing an authentic crisp white Javanese folded turban (sorban putih), white modest long tunic (beskap/jubah putih) with subtle emerald-and-gold batik parang sash, dignified calm expression',
    sceneryEn: 'misty Tegalrejo Yogyakarta Javanese pendopo courtyard, lush green bamboo groves, emerald rice terraces, Menoreh hills under warm morning light',
    coverSceneEn: 'dignified painterly anime portrait standing beside a carved wooden Javanese pendopo pillar holding a glowing traditional brass batik lantern, misty Menoreh hills and dawn sunbeams behind',
    spread1SceneEn: 'serene wide view of a humble Javanese village surau and timber pendopo surrounded by emerald paddy fields and gentle morning mist',
    spread2SceneEn: 'dramatic golden-hour vista overlooking misty central Javanese hills where village leaders gather calmly around wooden map tables lit by warm oil lanterns',
    spread3SceneEn: 'timeless inspiring twilight scene of traditional Javanese architecture, glowing golden batik motifs drifting gently in the air like fireflies symbolizing honest leadership',
  },
  fatimah_alfihri: {
    attireEn: '9th-century visionary Muslim woman Fatima al-Fihri wearing a modest flowing sapphire-blue silk hijab and ivory-gold embroidered Moroccan historical robe, gentle wise expression',
    sceneryEn: 'historic University of al-Qarawiyyin courtyard in Fez, Morocco, ornate carved white marble horseshoe arches, turquoise zellige tile fountain, warm lantern-lit library corridors',
    coverSceneEn: 'graceful inspiring anime portrait standing in a sunlit marble courtyard arch of Al-Qarawiyyin holding a glowing brass library lantern and leather-bound book, emerald courtyard fountain sparkling behind',
    spread1SceneEn: 'sun-drenched Moroccan courtyard in ancient Fez with turquoise tiled fountains, olive trees, and stacks of beautifully bound manuscripts on cedar tables',
    spread2SceneEn: 'dedicated founders perspective watching skilled artisans carefully carve delicate geometric marble arches and assemble cedar bookshelves bathed in warm amber sunset',
    spread3SceneEn: 'magnificent bustling historic Islamic university library filled with warm hanging brass lanterns, students studying peacefully across sunlit arches representing endless charity of knowledge',
  },
  mariam_asturlabi: {
    attireEn: '10th-century Syrian Muslim astronomer Mariam al-Asturlabi wearing a modest deep indigo hijab and flowing pearl-white robe with delicate silver-and-gold starry trim, bright curious eyes',
    sceneryEn: 'ancient stone rooftop observatory in 10th-century Aleppo, brass celestial astrolabes, parchment star charts, warm glowing crescent moon over indigo starry night',
    coverSceneEn: 'enchanting cinematic anime portrait on a carved sandstone balcony in Aleppo holding an intricate gleaming brass star astrolabe reflecting golden moonlight against a breathtaking starry indigo nebula sky',
    spread1SceneEn: 'cozy candlelit artisan workshop filled with gleaming brass disks, drafting compasses, engraved star charts, and geometric astronomy scrolls',
    spread2SceneEn: 'close-up artistic composition of steady hands measuring fine brass arcs and celestial star pointers beside warm flickering lantern light and midnight sky',
    spread3SceneEn: 'sweeping panoramic rooftop view under a luminous Milky Way and crescent moon as golden guiding star-lines connect navigation compasses across peaceful desert horizons',
  },
  rufaidah: {
    attireEn: '7th-century Muslim nurse pioneer Rufaidah al-Aslamiyah wearing a modest clean teal-and-ivory hijab and practical flowing historical cloak with a small golden herbal satchel, warm empathetic smile',
    sceneryEn: 'clean sunlit 7th-century Madinah oasis garden pavilion tent woven from ivory linen, earthen water jugs, medicinal herbs, soft morning palm shadows',
    coverSceneEn: 'warm inspiring portrait standing before a sunlit clean ivory linen healing tent beneath swaying Madinah date palms, carrying a neatly woven herbal care satchel and clear glass water pitcher',
    spread1SceneEn: 'peaceful wide shot of a bright well-organized oasis garden pavilion filled with fresh green herbs, clean folded linens, and dappled sunlight filtering through palm leaves',
    spread2SceneEn: 'gentle empathetic view of neat clay water pitchers, herbal poultice bowls, and calm volunteer helpers organizing clean supplies to comfort tired travelers',
    spread3SceneEn: 'radiant morning courtyard blooming with lush herbs and warm sunlight symbolizing compassion, hygiene, and the birth of nursing care for humanity',
  },
  aisyah_abubakar: {
    attireEn: 'NO facial features shown — strictly respectful symbolic perspective: serene open manuscript, wooden reed pen, brass oil lantern, and soft distant veiled silhouette seen strictly from behind bathed in gentle morning sunbeams',
    sceneryEn: '7th-century Madinah courtyard study veranda, carved wooden lattice arches, palm garden shadows, warm golden morning sunlight streaming across parchment scrolls',
    coverSceneEn: 'museum-grade atmospheric anime background of a serene sunlit Madinah veranda with an open golden-edged manuscript, carved reed qalam pen, glowing brass lantern, and soft floating golden dust motes in warm sunbeams, strictly NO visible faces',
    spread1SceneEn: 'peaceful study alcove featuring stacked parchment scrolls, earthen inkwell, woven reed mat, and warm dappled sunlight passing through swaying palm fronds',
    spread2SceneEn: 'symbolic visual of clear sparkling sunlight cutting through soft morning haze over an open notebook, representing careful questioning, honesty, and verifying truth',
    spread3SceneEn: 'luminous warm archway radiating gentle golden light across a tranquil courtyard garden filled with drifting parchment glow particles symbolizing wisdom passed across generations',
  },
  khadijah: {
    attireEn: 'NO facial features shown — strictly respectful symbolic perspective: serene architectural courtyard, warm golden lanterns, neatly packed trade silk scrolls, and soft veiled silhouette far in the distance bathed in calm amber light',
    sceneryEn: '7th-century Makkah sunlit stone veranda overlooking peaceful valley hills, warm amber lanterns, woven baskets of dates, silk merchant textiles',
    coverSceneEn: 'elegant luminous anime illustration of a tranquil Makkah lantern-lit balcony overlooking golden dusk hills, woven baskets of dates and warm glowing brass charity lamps radiating comfort and peace, strictly NO visible faces',
    spread1SceneEn: 'honest bustling historic caravan courtyard bathed in morning sun, neatly tied silk bundles, brass balance scale, and warm sandstone arches',
    spread2SceneEn: 'symbolic golden balance scale resting evenly on a carved wooden table beside glowing oil lanterns and sealed ledger scrolls, evoking honesty and trust',
    spread3SceneEn: 'heartwarming dusk scene of generous woven baskets of food and glowing golden lamps laid cleanly across a peaceful courtyard spreading warmth to the community',
  },
  nusaybah: {
    attireEn: 'NO facial features shown — strictly respectful symbolic perspective: dignified veiled silhouette seen strictly from behind standing bravely beside a sunlit golden crescent-glow shield on a desert hill, zero visible facial detail',
    sceneryEn: '7th-century rugged ochre hills and green oasis horizon of Madinah at golden dawn, glowing protective amber sunbeams cutting through dramatic clouds',
    coverSceneEn: 'epic respectful atmospheric anime composition of a luminous bronze shield resting beside a flowing emerald-and-silver cloak and water canteen on a sunlit rocky hilltop overlooking Madinah oasis at golden dawn, strictly NO visible faces',
    spread1SceneEn: 'serene rocky hill trail overlooking emerald date palm groves of Madinah bathed in cool crisp blue-gold dawn light',
    spread2SceneEn: 'dramatic glowing shafts of golden sunlight breaking firmly over desert boulders beside a steady gleaming crescent shield symbolizing courage and protecting the vulnerable',
    spread3SceneEn: 'peaceful sunrise panorama over green valley hills with soft golden breeze ribbons evoking unity, loyalty, and fearless kindness',
  },
  cut_nyak_dhien: {
    attireEn: 'late 19th-century Acehnese Indonesian National Heroine Cut Nyak Dhien wearing an authentic modest maroon-and-gold Acehnese traditional headscarf (selendang/kerudung santun) and dark maroon embroidered baju kurung with gold songket trim, resolute courageous expression',
    sceneryEn: 'lush misty highlands of Aceh, Indonesia, emerald mountain ridges, traditional carved wooden Rumoh Aceh roofs, warm golden morning sunbeams',
    coverSceneEn: 'heroic dignified portrait standing on a lush misty Acehnese mountain ridge holding a warm glowing brass Nusantara lantern, emerald valleys and traditional carved wooden rooftops far below at sunrise',
    spread1SceneEn: 'scenic sweeping panorama of misty Aceh emerald mountains, swaying tropical pines, and an ornate traditional Rumoh Aceh timber pavilion bathed in golden morning glow',
    spread2SceneEn: 'dramatic twilight ridge scene where soft silver mountain fog swirls around ancient forest trees as a single unwavering golden lantern shines brightly through the mist',
    spread3SceneEn: 'radiant sunrise pouring warm gold light across Aceh green peaks and blooming ferns symbolizing enduring faith, resilience, and love for homeland',
  },
};

export interface FlipbookPageImagePrompt {
  id: string;
  label: string;
  ringkas: string;
  aspectRatio: string;
  prompt: string;
}

export interface SumarliFlipbookPromptParams {
  tokoh: string;
  eraSejarah: string;
  kisahTeladan: string;
  moralValue: string;
  styleId: MangaStyleId;
  ageLevel?: AgeLevelId;
  includeMiniQuiz?: boolean;
  heroId?: string;
  siapaMereka?: string;
  pertanyaanRefleksi?: string;
  isSahabatTakzim?: boolean;
  doaInfo?: { judul: string; arab: string; latin: string; arti: string } | null;
}

export function buildSumarliPageImagePrompts({
  tokoh,
  eraSejarah,
  styleId,
  heroId,
  isSahabatTakzim = false,
  doaInfo = null,
}: Pick<SumarliFlipbookPromptParams, 'tokoh' | 'eraSejarah' | 'styleId' | 'heroId' | 'isSahabatTakzim' | 'doaInfo'>): FlipbookPageImagePrompt[] {
  const style = MANGA_STYLE_PRESETS.find((s) => s.id === styleId) || MANGA_STYLE_PRESETS[0];

  if (doaInfo) {
    return [
      {
        id: 'cover',
        label: 'Sampul Depan',
        ringkas: `Sampul buku doa ${doaInfo.judul}`,
        aspectRatio: '3:4',
        prompt: `${style.imageStyleEn}. Book cover illustration for a wholesome Indonesian Ramadhan children's storybook about "${doaInfo.judul}". Glowing crescent moon lanterns, serene Banyuwangi mosque courtyard at golden twilight, peaceful warm atmosphere, clean uncluttered composition with open space at top for book title, no text, no watermark.`,
      },
      {
        id: 'spread1',
        label: 'Spread 1 (Suasana)',
        ringkas: 'Pengenalan suasana Ramadhan',
        aspectRatio: '4:3',
        prompt: `${style.imageStyleEn}. Cheerful modest Indonesian students in neat baju koko/peci and hijab smiling politely in a cozy lantern-lit mosque courtyard in Banyuwangi during "${doaInfo.judul}" time (${eraSejarah}). Warm atmospheric lighting, clean composition, no text, no speech bubbles, no watermark.`,
      },
      {
        id: 'spread2',
        label: 'Spread 2 (Momen Doa)',
        ringkas: `Anak berdoa khusyuk (${doaInfo.judul})`,
        aspectRatio: '4:3',
        prompt: `${style.imageStyleEn}. Respectful serene close-up of a modest Indonesian child raising both hands gently in peaceful prayer surrounded by soft glowing golden Ramadhan lanterns and delicate bokeh sparkles, inspiring calm spiritual mood, no text, no Arabic calligraphy written inside image, no watermark.`,
      },
      {
        id: 'closing',
        label: 'Penutup (Moral Value)',
        ringkas: 'Penutup penuh syukur & bintang',
        aspectRatio: '4:3',
        prompt: `${style.imageStyleEn}. Heartwarming wide sunset view of glowing hanging crescent lanterns overlooking a tranquil Indonesian garden mosque at dusk, subtle golden fireflies rising into a starry indigo sky, uplifting peaceful closing illustration, no text, no watermark.`,
      },
    ];
  }

  const anchor = (heroId && HERO_VISUAL_ANCHORS[heroId]) || null;
  const takzimSuffix = isSahabatTakzim
    ? ' STRICT ETHICAL RULE: do NOT depict any prophet or companion face; use symbolic sacred objects, architecture, glowing light, or distant faceless silhouette seen strictly from behind.'
    : ' STRICT ETHICAL RULE: depict no prophets or messengers; historically accurate modest attire, respectful kid-friendly tone.';

  if (anchor) {
    return [
      {
        id: 'cover',
        label: 'Sampul Depan',
        ringkas: `Potret ikonik ${tokoh.split('—')[0].trim()}`,
        aspectRatio: '3:4',
        prompt: `${style.imageStyleEn}. Iconic historical storybook cover illustration set in ${anchor.sceneryEn}. ${isSahabatTakzim ? anchor.coverSceneEn : `Main character anchor: ${anchor.attireEn}. Scene: ${anchor.coverSceneEn}`}. Leave clean breathable sky space at upper third for title typography.${takzimSuffix}`,
      },
      {
        id: 'spread1',
        label: 'Spread 1 (Siapa Mereka?)',
        ringkas: 'Latar sejarah & awal perjalanan',
        aspectRatio: '4:3',
        prompt: `${style.imageStyleEn}. Horizontal storybook spread illustration set in ${anchor.sceneryEn}. ${isSahabatTakzim ? anchor.spread1SceneEn : `Same consistent character (${anchor.attireEn}). Scene: ${anchor.spread1SceneEn}`}.${takzimSuffix}`,
      },
      {
        id: 'spread2',
        label: 'Spread 2 (Ujian & Tantangan)',
        ringkas: 'Momen konflik/strategi nyata',
        aspectRatio: '4:3',
        prompt: `${style.imageStyleEn}. Dramatic horizontal storybook spread illustration set in ${anchor.sceneryEn}. ${isSahabatTakzim ? anchor.spread2SceneEn : `Same consistent character (${anchor.attireEn}). Scene: ${anchor.spread2SceneEn}`}.${takzimSuffix}`,
      },
      {
        id: 'spread3',
        label: 'Spread 3 (Dampak & Teladan)',
        ringkas: 'Keputusan mulia & warisan kebaikan',
        aspectRatio: '4:3',
        prompt: `${style.imageStyleEn}. Inspiring radiant horizontal storybook spread illustration set in ${anchor.sceneryEn}. ${isSahabatTakzim ? anchor.spread3SceneEn : `Same consistent character (${anchor.attireEn}). Scene: ${anchor.spread3SceneEn}`}.${takzimSuffix}`,
      },
    ];
  }

  return [
    {
      id: 'cover',
      label: 'Sampul Depan',
      ringkas: `Sampul kisah ${tokoh}`,
      aspectRatio: '3:4',
      prompt: `${style.imageStyleEn}. Iconic historical storybook cover illustration for "${tokoh}", era: ${eraSejarah}. Authentic modest historical attire and rich atmospheric architecture, clean sky space at upper third for title typography.${takzimSuffix}`,
    },
    {
      id: 'spread1',
      label: 'Spread 1 (Siapa Mereka?)',
      ringkas: 'Pengenalan tokoh & era sejarah',
      aspectRatio: '4:3',
      prompt: `${style.imageStyleEn}. Wide establishing historical anime illustration introducing "${tokoh}" in ${eraSejarah}. Warm inviting atmospheric lighting, authentic historical details, clean composition.${takzimSuffix}`,
    },
    {
      id: 'spread2',
      label: 'Spread 2 (Ujian & Tantangan)',
      ringkas: 'Momen perjuangan nyata',
      aspectRatio: '4:3',
      prompt: `${style.imageStyleEn}. Dramatic golden-hour anime storybook scene showing the pivotal historical challenge faced by "${tokoh}" in ${eraSejarah}, inspiring perseverance and wisdom.${takzimSuffix}`,
    },
    {
      id: 'spread3',
      label: 'Spread 3 (Dampak & Teladan)',
      ringkas: 'Warisan kebaikan tokoh',
      aspectRatio: '4:3',
      prompt: `${style.imageStyleEn}. Uplifting sunlit closing historical anime spread celebrating the lasting noble legacy of "${tokoh}" in ${eraSejarah}, warm golden rays and peaceful horizon.${takzimSuffix}`,
    },
  ];
}

export function buildSumarliFlipbookPrompt({
  tokoh,
  eraSejarah,
  kisahTeladan,
  moralValue,
  styleId,
  ageLevel = 'sd',
  includeMiniQuiz = true,
  heroId,
  siapaMereka,
  pertanyaanRefleksi,
  isSahabatTakzim = false,
  doaInfo = null,
}: SumarliFlipbookPromptParams): string {
  const style = MANGA_STYLE_PRESETS.find((s) => s.id === styleId) || MANGA_STYLE_PRESETS[0];
  const agePreset = AGE_LEVEL_PRESETS.find((a) => a.id === ageLevel) || AGE_LEVEL_PRESETS[0];
  const pagePrompts = buildSumarliPageImagePrompts({
    tokoh,
    eraSejarah,
    styleId,
    heroId,
    isSahabatTakzim,
    doaInfo,
  });

  const embeddedImagePromptsText = pagePrompts
    .map((p, i) => `   ${i + 1}. [${p.label} — Rasio ${p.aspectRatio}]: ${p.prompt}`)
    .join('\n');

  const etikaRule = isSahabatTakzim
    ? `- Dilarang keras menggambarkan sosok atau wajah Nabi/Rasul maupun Sahabat/Ummahatul Mukminin (${tokoh}).
- Gunakan visual penuh takzim: arsitektur bersejarah, lentera cahaya, kitab/gulungan, langit senja, atau siluet sangat lembut dari belakang tanpa detail wajah.`
    : `- Dilarang keras menggambarkan sosok atau wajah Nabi/Rasul.
- Untuk busana tokoh, wajib akurat secara historis & sopan (contoh: Sultan Utsmaniyah memakai sorban kavuk putih berlilit & kaftan brokat, BUKAN topi pelaut/modern!).`;

  const miniQuizBlock = includeMiniQuiz
    ? `\n[KUIS MINI INTERAKTIF DI HALAMAN PENUTUP]
- Tambahkan **3 soal kuis pilihan ganda** interaktif tepat di halaman penutup (tebak fakta sejarah/bacaan doa & moral value utama) dengan umpan balik ramah instan, penghitung skor (0–3), serta tombol **"Coba Ulang Kuis"**.`
    : '';

  const factCheckRule = `- **Catatan Akurasi Sejarah (Anti-Halusinasi)**: Jangan menambahkan tahun, tempat, atau tokoh fiktif yang tidak sesuai data di atas; cantumkan catatan kecil di footer halaman penutup: "Yuk cek ulang fakta sejarah bersama guru atau buku rujukan."`;

  const antiSvgRule = `[AUTO-GENERATE ILUSTRASI AI SAAT BUKU DIBUKA + ANTI-KARTUN SVG]
- UTAMA (OTOMATIS PENUH, TANPA KLIK MANUAL): Gunakan integrasi generate gambar AI bawaan lingkungan Gemini Canvas (mis. Imagen / Gemini Image API runtime Canvas — tanpa meminta siswa mengetik API key). **WAJIB langsung otomatis men-generate semua ilustrasi begitu aplikasi dibuka (useEffect / startup init)**, TANPA menunggu siswa menekan tombol generate:
  * **Urutan prioritas otomatis**: Generate **Sampul Depan** pertama kali agar cover langsung memukau, lalu lanjutkan antrean otomatis secara berurutan di latar belakang untuk **Spread 1 → Spread 2 → Spread 3 / Penutup** (dengan jeda halus ~500–800ms agar tidak terkena rate-limit & retry otomatis 1x jika gagal sementara).
  * **Indikator progres lembut**: Tampilkan efek shimmer/skeleton mewah bertuliskan kecil "Melukis ilustrasi AI... (X/4)" saat sedang diproses; setelah selesai, langsung tampilkan gambar penuh dengan efek zoom/pan halus (Ken Burns) tanpa teks menimpa wajah karakter.
  * **Cache otomatis**: Simpan tiap gambar yang sudah selesai di-generate (base64 Data URL terkompres maks 1200px WebP/JPEG) ke localStorage agar saat siswa membuka ulang/refresh halaman, gambar langsung muncul instan tanpa generate ulang!
  * Sediakan tombol kecil tidak mencolok **"↻ Ulangi Gambar"** per halaman hanya jika siswa ingin mengganti hasil gambarnya.
- DILARANG KERAS menggambar wajah, kepala, mata, mulut, tubuh manusia, topi, atau awan oval menggunakan kode SVG manual (<circle>, <ellipse>, <rect>, <polygon>, <path>) ataupun Canvas 2D primitif!
- CADANGAN AMAN (HANYA jika API gambar bawaan Canvas benar-benar gagal/dibatasi akun/offline): Tampilkan "Poster Editorial Art-Book" yang mewah dan bersih (gradasi atmosferik berlapis + pola bingkai geometris Islami SVG <pattern> murni + partikel debu cahaya halus Canvas + grain kertas), **TANPA error kasar**, disertai:
  1. Pesan kecil ramah: "Mode AI gambar dibatasi di akun/browser ini — buat di chat Gemini lalu tempel di sini."
  2. Tombol **"Salin Prompt Gambar"** (menyalin prompt bahasa Inggris halaman tersebut).
  3. Tombol **"Unggah Gambar"** + dukungan **Drag-and-Drop** + dukungan **Tempel langsung (Ctrl+V)**!
- TATA LETAK SAMPUL WAJIB BERSIH (ZERO OVERLAP): Teks judul SAMPUL DEPAN menggunakan font serif mewah (Google Fonts: Cinzel/Playfair Display + Plus Jakarta Sans) dan WAJIB terpisah dari bingkai gambar (tidak boleh bertabrakan dengan siluet atau ilustrasi).

[DAFTAR PROMPT GAMBAR MANGA/ANIME SIAP PAKAI PER HALAMAN]
Tanamkan array prompt ini ke dalam aplikasi untuk antrean auto-generate gambar AI & cadangan tombol "Salin Prompt Gambar":
${embeddedImagePromptsText}`;

  const audioHybridRule = `[SISTEM AUDIO LENGKAP — AI VOICE + SFX + MUSIK LATAR]
1. **Narasi Suara AI (Bahasa Indonesia)**:
   - UTAMA: Integrasikan AI Text-to-Speech (TTS) bawaan Gemini Canvas untuk membacakan narasi tiap halaman (dan bacaan Arab/Latin pada mode doa) dengan intonasi hangat & ramah anak seperti pendongeng buku cerita. Simpan/cache audio per halaman selama sesi agar pemutaran ulang instan.
   - CADANGAN OTOMATIS: Jika Gemini TTS bawaan Canvas tidak tersedia/dibatasi/error, otomatis beralih tanpa error ke **Web Speech API (id-ID)** bawaan browser.
   - Kontrol wajib: tombol Play/Pause/Ulangi, mode **"Baca Otomatis (Auto-Read)"** (otomatis balik halaman setelah narasi selesai), & pengatur kecepatan (0.85x / 1x / 1.15x).
2. **SFX Balik Halaman**: Suara lembaran kertas halus menggunakan **Web Audio API (filtered noise)** setiap kali berpindah halaman.
3. **Musik Latar + Auto-Ducking**: ${style.audioMood} yang dihasilkan lembut lewat **Web Audio API** dengan tombol Mute/Volume — volume musik WAJIB otomatis mengecil saat narasi berbicara dan kembali halus saat jeda (audio ducking).`;

  if (doaInfo) {
    return `Buatkan aplikasi web INTERAKTIF "Real 3D Flipbook Kisah & Doa Ramadhan" dalam 1 file HTML/React lengkap siap jalan di Gemini Canvas (/canvas) dengan **ilustrasi AI otomatis ter-generate saat buku dibuka & audio AI lengkap**, berbahasa Indonesia.

[KONSEP PUBLIKASI & DATA CERITA]
- Judul Buku: ${tokoh}
- Latar Cerita: ${eraSejarah}
- Alur Kisah: ${kisahTeladan}
- Bacaan Doa: ${doaInfo.judul} — Arab: "${doaInfo.arab}" | Latin: "${doaInfo.latin}" | Arti: "${doaInfo.arti}"
- Moral Value: ${moralValue}

[LEVEL PEMBACA & GAYA BAHASA (${agePreset.label})]
${agePreset.promptDesc}

[GAYA VISUAL MANGA / ANIME ADAPTIF]
${style.promptDesc}

${antiSvgRule}

[STRUKTUR REAL FLIPBOOK (6 HALAMAN)]
- Sampul Depan (Layout Split/Editorial Rapi): Zona judul mewah, label waktu doa, indikator halus progres ilustrasi saat dimuat, & tombol utama **"Buka Buku"**; zona bingkai gambar terpisah (zero overlap!).
- Bentangan 1 (Pengenalan Suasana): Halaman kiri bingkai ilustrasi rasio 4:3 dengan efek Ken Burns lembut; halaman kanan cerita singkat & tombol dengarkan.
- Bentangan 2 (Tantangan & Momen Doa): Kotak kaligrafi doa (${doaInfo.arab}) dengan font Arab rapi (Amiri / Noto Naskh Arabic, RTL), bacaan Latin, arti, dan tombol dengarkan.
- Penutup (Kartu Moral Value & Refleksi): Nilai kebaikan utama + 1 pertanyaan refleksi${includeMiniQuiz ? ' + Kuis Mini 3 soal interaktif' : ''} + tombol **"Baca Ulang"**.
${miniQuizBlock}

[ANIMASI BUKU 3D]
- Animasi membalik halaman 3D (CSS perspective + rotateY page-flip) dengan bayangan lipatan tengah buku (gutter), tekstur kertas krem hangat, penanda pita merah (bookmark), navigasi klik/panah keyboard/swipe tablet, & mode Layar Penuh.

${audioHybridRule}

[ETIKA VISUAL & AKURASI]
${etikaRule}
${factCheckRule}`;
  }

  return `Buatkan aplikasi web INTERAKTIF "Real 3D Flipbook Kisah Teladan Islam" dalam 1 file HTML/React lengkap siap jalan di Gemini Canvas (/canvas) dengan **ilustrasi AI otomatis ter-generate saat buku dibuka & audio AI lengkap**, berbahasa Indonesia.

[TOKOH & KISAH NYATA (BUKAN CERITA FIKTIF BIASA)]
- Tokoh Utama: ${tokoh}
- Era & Latar Sejarah: ${eraSejarah}
${siapaMereka ? `- Profil "Siapa Mereka?": ${siapaMereka}\n` : ''}- Kisah Teladan & Ujian Nyata: ${kisahTeladan}
- Moral Value Utama: ${moralValue}
${pertanyaanRefleksi ? `- Pertanyaan Refleksi Siswa: ${pertanyaanRefleksi}\n` : ''}
[LEVEL PEMBACA & GAYA BAHASA (${agePreset.label})]
${agePreset.promptDesc}

[GAYA VISUAL MANGA / ANIME ADAPTIF]
${style.promptDesc}

${antiSvgRule}

[ARSITEKTUR REAL FLIPBOOK (8 HALAMAN / 4 BENTANGAN)]
- Sampul Depan (Layout Buku Art-Book 2 Kolom di Desktop, Rapi Vertikal di Mobile):
  * Kolom kiri: badge era sejarah, judul besar berfont serif elegan (Cinzel/Playfair Display), subjudul julukan miring, garis aksen emas, indikator halus progres ilustrasi saat dimuat, & tombol utama **"Buka Buku"**.
  * Kolom kanan: bingkai ilustrasi sampul (rasio 3:4) yang otomatis ter-generate saat dibuka (dengan tombol kecil **"↻ Ulangi"** saat selesai, dan fallback unggah/salin prompt hanya jika API dibatasi) — TIDAK BOLEH ada teks menimpa gambar!
- Spread 1 (Siapa Mereka? & Latar Sejarah): Halaman kiri bingkai ilustrasi 4:3 (efek Ken Burns halus); halaman kanan profil ringkas siapa tokoh tersebut & kotak "Fakta Sejarah".
- Spread 2 (Ujian / Tantangan Nyata): Menceritakan konflik atau perjuangan asli tokoh lengkap dengan kutipan hikmah yang elegan.
- Spread 3 (Keputusan Mulia & Dampak Sejarah): Bagaimana keteladanan, ilmu, atau akhlak tokoh memberi manfaat bagi dunia Islam & kemanusiaan.
- Halaman Penutup (Kartu Moral Value & Refleksi): Ringkasan pelajaran hidup yang bisa diterapkan siswa hari ini + pertanyaan refleksi interaktif (kotak catatan siswa tersimpan di localStorage)${includeMiniQuiz ? ' + Kuis Mini 3 soal interaktif' : ''} + tombol **"Baca Ulang"**.
${miniQuizBlock}

[ANIMASI BUKU 3D]
- Animasi membalik halaman 3D (CSS perspective + rotateY page-flip) yang mulus dengan bayangan lipatan tengah buku (gutter), tekstur kertas halus, penanda pita (bookmark), navigasi klik/panah keyboard/swipe tablet, & mode Layar Penuh.

${audioHybridRule}

[ETIKA VISUAL & AKURASI]
${etikaRule}
${factCheckRule}`;
}

export const MISSION_BADGES: Record<LearningStageId, string> = {
  diagnosis: 'Pencari Bekal',
  flipbook_muslim: 'Perangkai Hikmah',
  selfie_superhero: 'Peracik Pahlawan',
  character_design: 'Desainer Tokoh 3D',
  storyboard: 'Penulis 5 Adegan',
  google_flow: 'Sutradara Flow',
  video_editing: 'Editor Klip Muda',
  presentasi: 'Bintang Panggung',
  evaluasi: 'Sutradara Lulus',
};



