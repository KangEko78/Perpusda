export const CODE_GS_TEMPLATE = `/**
 * AI CREATIVE LEARNING STUDIO - Holiday Learning Class Batch 2
 * Google Apps Script Backend (Code.gs)
 * Pelatihan Desain Grafis & Animasi Digital (30-31 Desember 2026)
 *
 * CATATAN ALUR DATA:
 * - Sheet PESERTA sudah berisi daftar 25 peserta terdaftar (tidak ada form registrasi ulang).
 * - Siswa memilih ID / Nama dari sheet PESERTA, lalu belajar memodifikasi template prompt
 *   untuk Selfie to Superhero, Character Design, Storyboard, Google Flow, & Video Editing.
 * - GEMINI_API_KEY disimpan aman di Script Properties.
 * - Foto selfie mentah anak (jika memakai izin wali) TIDAK PERNAH disimpan ke Google Sheets.
 */

const SHEET_SCHEMA = {
  PESERTA: [
    'participantId', 'nama', 'kelas', 'sekolah',
    'modePrivasi', 'persetujuanWali', 'namaWali', 'waktuDaftar'
  ],
  DIAGNOSIS_AWAL: [
    'participantId', 'skorPengetahuan', 'kategoriKemampuan',
    'pengalamanAI', 'pengalamanDesain', 'pengalamanVideo',
    'rekomendasiBelajar', 'jawabanJson', 'waktuSubmit'
  ],
  KARAKTER_AI: [
    'characterId', 'participantId', 'namaKarakter', 'imajinasi',
    'modeInput', 'avatarDasarId', 'persetujuanWali', 'kekuatanUtama',
    'deskripsiVisual', 'detailKostum', 'paletWarna', 'propertiAndalan',
    'promptKonsistensi', 'waktuSimpan'
  ],
  STORYBOARD: [
    'storyboardId', 'participantId', 'characterId', 'judulCerita',
    'latarCerita', 'ringkasanKonsistensi', 'scenesJson', 'waktuSimpan'
  ],
  PROGRES_BELAJAR: [
    'participantId', 'materiSelesaiJson', 'skorKuisJson',
    'tahapSelesaiJson', 'videoSelesai', 'presentasiSiap', 'waktuUpdate',
    'sumarliMoralValue', 'sumarliFlipbookLink'
  ],
  EVALUASI_AKHIR: [
    'participantId', 'skorPosttest', 'skorPretest', 'peningkatanSkor',
    'refleksiMenarik', 'refleksiTantangan', 'refleksiRencana', 'waktuSubmit'
  ]
};

const DEFAULT_SPREADSHEET_ID = '1UL7alOG9L9E-SLARo4BkqTATUgdfIZvLU_F1yEiTZx8';

function getSpreadsheet_() {
  const ssId =
    PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') ||
    DEFAULT_SPREADSHEET_ID;
  if (ssId) {
    return SpreadsheetApp.openById(ssId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheetsSetup() {
  const ss = getSpreadsheet_();
  Object.keys(SHEET_SCHEMA).forEach(function (sheetName) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(SHEET_SCHEMA[sheetName]);
      sheet.getRange(1, 1, 1, SHEET_SCHEMA[sheetName].length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    } else {
      const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
        return String(h || '').trim();
      });
      const missingHeaders = SHEET_SCHEMA[sheetName].filter(function (col) {
        return existingHeaders.indexOf(col) === -1;
      });
      if (missingHeaders.length > 0) {
        const startCol = existingHeaders.length + 1;
        sheet.getRange(1, startCol, 1, missingHeaders.length).setValues([missingHeaders]).setFontWeight('bold');
      }
    }
  });
  return { ok: true, message: 'Semua 6 sheet berhasil disiapkan.' };
}

function doGet(e) {
  ensureSheetsSetup();
  if (e && e.parameter && e.parameter.action === 'dashboard') {
    return ContentService
      .createTextOutput(JSON.stringify(getFacilitatorDashboard()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('AI Creative Learning Studio – Holiday Learning Class Batch 2')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  ensureSheetsSetup();
  const payload = JSON.parse(e.postData.contents || '{}');
  const action = payload.action;
  let result;

  switch (action) {
    case 'saveDiagnosis':
      result = saveDiagnosis(payload.data);
      break;
    case 'generateCharacterAI':
      result = generateCharacterWithGemini(payload.data);
      break;
    case 'saveCharacter':
      result = saveCharacter(payload.data);
      break;
    case 'generateStoryboardAI':
      result = generateStoryboardWithGemini(payload.data);
      break;
    case 'saveStoryboard':
      result = saveStoryboard(payload.data);
      break;
    case 'saveProgress':
      result = saveProgress(payload.data);
      break;
    case 'saveEvaluation':
      result = saveEvaluation(payload.data);
      break;
    case 'deleteParticipant':
      result = deleteParticipantData(payload.data);
      break;
    case 'syncAll':
      result = syncAllData_(payload.data);
      break;
    default:
      result = { ok: false, error: 'Action tidak dikenal: ' + action };
  }

  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function readParticipants_(ss) {
  var pesertaSheet = ss.getSheetByName('PESERTA');
  if (pesertaSheet && pesertaSheet.getLastRow() > 1) {
    return readSheetObjects_(pesertaSheet);
  }
  var sheets = ss.getSheets();
  if (sheets.length > 0 && sheets[0].getLastRow() > 1) {
    return readSheetObjects_(sheets[0]);
  }
  return [];
}

function getParticipants() {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  return readParticipants_(ss);
}

function saveDiagnosis(data) {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('DIAGNOSIS_AWAL');
  const now = new Date().toISOString();

  if (data.participantId && (data.namaSiswa || data.asalSekolah)) {
    const pesertaSheet = ss.getSheetByName('PESERTA');
    const pData = pesertaSheet.getDataRange().getValues();
    let updated = false;
    for (var i = 1; i < pData.length; i++) {
      if (String(pData[i][0]) === String(data.participantId)) {
        if (data.namaSiswa) pesertaSheet.getRange(i + 1, 2).setValue(String(data.namaSiswa));
        if (data.asalSekolah) pesertaSheet.getRange(i + 1, 4).setValue(String(data.asalSekolah));
        updated = true;
        break;
      }
    }
    if (!updated) {
      pesertaSheet.appendRow([
        data.participantId,
        String(data.namaSiswa || data.participantId),
        '7',
        String(data.asalSekolah || 'Holiday Learning Class Batch 2 · Banyuwangi'),
        'avatar_tanpa_foto',
        true,
        'Data Peserta Terdaftar',
        now
      ]);
    }
  }

  upsertRowByKey_(sheet, 0, data.participantId, [
    data.participantId,
    Number(data.skorPengetahuan || 0),
    String(data.kategoriKemampuan || ''),
    String(data.pengalaman && data.pengalaman.pernahPakaiAI || ''),
    String(data.pengalaman && data.pengalaman.pengalamanDesain || ''),
    String(data.pengalaman && data.pengalaman.pengalamanVideo || ''),
    JSON.stringify(data.rekomendasiBelajar || []),
    JSON.stringify(data.jawabanPengetahuan || []),
    now
  ]);
  return { ok: true, waktuSubmit: now };
}

function generateCharacterWithGemini(data) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diatur pada Script Properties.');
  }

  if (data.modeInput === 'selfie_consent' && !data.persetujuanWali) {
    throw new Error('Persetujuan orang tua/wali wajib dicentang sebelum memproses foto anak.');
  }

  const promptText = [
    'Kamu adalah asisten Character Designer ramah anak untuk pelatihan animasi siswa kelas 5-9 di Banyuwangi.',
    data.customPrompt ? ('Prompt hasil modifikasi siswa: ' + data.customPrompt) : '',
    'Imajinasi karakter: ' + (data.imajinasiKustom || data.imajinasi),
    'Nama karakter yang diinginkan: ' + (data.namaKarakter || 'Pahlawan Muda'),
    'Kekuatan/misi: ' + (data.kekuatanUtama || 'Menjaga kebaikan dan lingkungan'),
    'Kembalikan JSON dengan field: namaKarakter, kekuatanUtama, deskripsiVisual, detailKostum, paletWarna (array 3 hex), kutipanKarakter, propertiAndalan, promptKonsistensi.'
  ].filter(Boolean).join('\\n');

  const parts = [];
  if (data.modeInput === 'selfie_consent' && data.selfieBase64) {
    parts.push({
      inline_data: {
        mime_type: data.selfieMimeType || 'image/jpeg',
        data: data.selfieBase64
      }
    });
  }
  parts.push({ text: promptText });

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': apiKey },
    payload: JSON.stringify({
      contents: [{ parts: parts }],
      generationConfig: { responseMimeType: 'application/json' }
    }),
    muteHttpExceptions: true
  });

  const json = JSON.parse(response.getContentText());
  const textOut = json.candidates && json.candidates[0] && json.candidates[0].content.parts[0].text;
  return { ok: true, character: JSON.parse(textOut || '{}') };
}

function saveCharacter(data) {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('KARAKTER_AI');
  const now = new Date().toISOString();
  const characterId = data.characterId || ('CHR-' + Date.now());

  // COPPA: Foto selfie mentah TIDAK pernah disimpan di Google Sheets.
  upsertRowByKey_(sheet, 1, data.participantId, [
    characterId,
    data.participantId,
    data.namaKarakter,
    data.imajinasiKustom || data.imajinasi,
    data.modeInput,
    data.avatarDasarId || '',
    Boolean(data.persetujuanWali),
    data.kekuatanUtama,
    data.deskripsiVisual,
    data.detailKostum,
    JSON.stringify(data.paletWarna || []),
    data.propertiAndalan,
    data.promptKonsistensi,
    now
  ]);
  return { ok: true, characterId: characterId, waktuSimpan: now };
}

function generateStoryboardWithGemini(data) {
  const apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diatur pada Script Properties.');
  }

  var sceneCount = Number(data.sceneCount) || 4;
  if (sceneCount < 2 || sceneCount > 5) sceneCount = 4;
  var perClip = Math.floor(50 / sceneCount);

  const promptText = [
    'Buat storyboard animasi ' + sceneCount + ' adegan ramah anak berlatar Banyuwangi untuk karakter:',
    data.customPrompt ? ('Prompt hasil modifikasi siswa: ' + data.customPrompt) : '',
    'Nama: ' + data.namaKarakter,
    'Referensi Karakter (terjemahkan ke Bahasa Indonesia jika berbahasa Inggris): ' + data.promptKonsistensi,
    'Tema cerita: ' + (data.latarCerita || 'Petualangan kebaikan di Banyuwangi'),
    'ATURAN WAJIB: Seluruh hasil termasuk promptGambar dan promptVideo WAJIB 100% dalam Bahasa Indonesia (jangan gunakan kalimat Bahasa Inggris). Cantumkan ukuran/rasio 9:16 (vertikal / portrait), Audio percakapan WAJIB diucapkan dalam Bahasa Indonesia: "...", TANPA musik latar (no background music), dan TANPA subtitle/teks di layar (no subtitles, no text overlay). Total kredit Google Flow tidak boleh melebihi 50 kredit (mode hemat Veo Fast 5 detik, maks ' + perClip + ' kredit/klip).',
    'Kembalikan JSON: { judulCerita, latarCerita, ringkasanKonsistensi, scenes: [{ sceneNumber, stageLabel, judulAdegan, deskripsiVisual, dialog, gerakanKarakter, gerakanKamera, promptGambar, promptVideo }] }'
  ].filter(Boolean).join('\\n');

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  const response = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': apiKey },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { responseMimeType: 'application/json' }
    }),
    muteHttpExceptions: true
  });

  const json = JSON.parse(response.getContentText());
  const textOut = json.candidates && json.candidates[0] && json.candidates[0].content.parts[0].text;
  return { ok: true, storyboard: JSON.parse(textOut || '{}') };
}

function saveStoryboard(data) {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('STORYBOARD');
  const now = new Date().toISOString();
  const storyboardId = data.storyboardId || ('STB-' + Date.now());

  upsertRowByKey_(sheet, 1, data.participantId, [
    storyboardId,
    data.participantId,
    data.characterId,
    data.judulCerita,
    data.latarCerita,
    data.ringkasanKonsistensi,
    JSON.stringify(data.scenes || []),
    now
  ]);
  return { ok: true, storyboardId: storyboardId, waktuSimpan: now };
}

function saveProgress(data) {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('PROGRES_BELAJAR');
  const now = new Date().toISOString();

  upsertRowByKey_(sheet, 0, data.participantId, [
    data.participantId,
    JSON.stringify(data.materiSelesai || []),
    JSON.stringify(data.skorKuisMateri || {}),
    JSON.stringify(data.tahapSelesai || []),
    Boolean(data.videoConfig && data.videoConfig.videoSelesai),
    Boolean(data.presentasiConfig && data.presentasiConfig.siapPresentasi),
    now,
    String(data.sumarliMoralValue || ''),
    String(data.sumarliFlipbookLink || '')
  ]);
  return { ok: true, waktuUpdate: now };
}

function saveEvaluation(data) {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('EVALUASI_AKHIR');
  const now = new Date().toISOString();

  upsertRowByKey_(sheet, 0, data.participantId, [
    data.participantId,
    Number(data.skorPosttest || 0),
    Number(data.skorPretest || 0),
    Number(data.peningkatanSkor || 0),
    String(data.refleksiMenarik || ''),
    String(data.refleksiTantangan || ''),
    String(data.refleksiRencana || ''),
    now
  ]);
  return { ok: true, waktuSubmit: now };
}

function getFacilitatorDashboard() {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  return {
    peserta: readParticipants_(ss),
    diagnosis: readSheetObjects_(ss.getSheetByName('DIAGNOSIS_AWAL')),
    karakter: readSheetObjects_(ss.getSheetByName('KARAKTER_AI')),
    storyboard: readSheetObjects_(ss.getSheetByName('STORYBOARD')),
    progres: readSheetObjects_(ss.getSheetByName('PROGRES_BELAJAR')),
    evaluasi: readSheetObjects_(ss.getSheetByName('EVALUASI_AKHIR'))
  };
}

function findParticipantColIndex_(headers, fallbackIndex) {
  for (var c = 0; c < headers.length; c++) {
    var h = String(headers[c] || '').trim().toLowerCase();
    if (h === 'participantid' || h === 'id peserta' || h === 'id_peserta' || h === 'kode peserta') {
      return c;
    }
  }
  return fallbackIndex;
}

function deleteParticipantData(data) {
  ensureSheetsSetup();
  const participantId = data && data.participantId ? String(data.participantId).trim() : '';
  if (!participantId) {
    return { ok: false, error: 'participantId wajib diisi.' };
  }
  const ss = getSpreadsheet_();
  const targets = [
    { name: 'PESERTA', keyCol: 0 },
    { name: 'DIAGNOSIS_AWAL', keyCol: 0 },
    { name: 'KARAKTER_AI', keyCol: 1 },
    { name: 'STORYBOARD', keyCol: 1 },
    { name: 'PROGRES_BELAJAR', keyCol: 0 },
    { name: 'EVALUASI_AKHIR', keyCol: 0 }
  ];
  var deletedCount = 0;
  var checkedNames = {};
  targets.forEach(function (t) {
    checkedNames[t.name] = true;
    var sheet = ss.getSheetByName(t.name);
    if (sheet) {
      deletedCount += deleteRowsByKey_(sheet, t.keyCol, participantId);
    }
  });
  var allSheets = ss.getSheets();
  if (allSheets.length > 0 && !checkedNames[allSheets[0].getName()]) {
    deletedCount += deleteRowsByKey_(allSheets[0], 0, participantId);
  }
  return { ok: true, deletedParticipantId: participantId, deletedCount: deletedCount };
}

function syncAllData_(db) {
  ensureSheetsSetup();
  const ss = getSpreadsheet_();
  var total = 0;

  if (db && Array.isArray(db.PESERTA)) {
    const pSheet = ss.getSheetByName('PESERTA');
    db.PESERTA.forEach(function (p) {
      if (!p || !p.participantId) return;
      upsertRowByKey_(pSheet, 0, p.participantId, [
        p.participantId,
        String(p.nama || ''),
        String(p.kelas || ''),
        String(p.sekolah || ''),
        String(p.modePrivasi || 'avatar_tanpa_foto'),
        Boolean(p.persetujuanWali),
        String(p.namaWali || ''),
        String(p.waktuDaftar || new Date().toISOString())
      ]);
      total += 1;
    });
  }

  if (db && Array.isArray(db.DIAGNOSIS_AWAL)) {
    db.DIAGNOSIS_AWAL.forEach(function (d) {
      if (!d || !d.participantId) return;
      saveDiagnosis(d);
      total += 1;
    });
  }

  if (db && Array.isArray(db.KARAKTER_AI)) {
    const kSheet = ss.getSheetByName('KARAKTER_AI');
    db.KARAKTER_AI.forEach(function (k) {
      if (!k || !k.participantId) return;
      upsertRowByKey_(kSheet, 1, k.participantId, [
        String(k.characterId || ('CHR-' + Date.now())),
        k.participantId,
        String(k.namaKarakter || ''),
        String(k.imajinasi || ''),
        String(k.modeInput || 'avatar_tanpa_foto'),
        String(k.avatarDasarId || ''),
        Boolean(k.persetujuanWali),
        String(k.kekuatanUtama || ''),
        String(k.deskripsiVisual || ''),
        String(k.detailKostum || ''),
        Array.isArray(k.paletWarna) ? k.paletWarna.join(', ') : String(k.paletWarna || ''),
        String(k.propertiAndalan || ''),
        String(k.promptKonsistensi || ''),
        String(k.waktuSimpan || new Date().toISOString())
      ]);
      total += 1;
    });
  }

  if (db && Array.isArray(db.STORYBOARD)) {
    db.STORYBOARD.forEach(function (s) {
      if (!s || !s.participantId) return;
      saveStoryboard(s);
      total += 1;
    });
  }

  if (db && Array.isArray(db.PROGRES_BELAJAR)) {
    db.PROGRES_BELAJAR.forEach(function (pr) {
      if (!pr || !pr.participantId) return;
      saveProgress(pr);
      total += 1;
    });
  }

  if (db && Array.isArray(db.EVALUASI_AKHIR)) {
    db.EVALUASI_AKHIR.forEach(function (ev) {
      if (!ev || !ev.participantId) return;
      saveEvaluation(ev);
      total += 1;
    });
  }

  return { ok: true, updatedRowsTotal: total, syncedAt: new Date().toISOString() };
}

function deleteRowsByKey_(sheet, fallbackColIndex, keyValue) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return 0;
  const keyColIndex = findParticipantColIndex_(data[0], fallbackColIndex);
  var removed = 0;
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][keyColIndex]).trim() === String(keyValue).trim()) {
      sheet.deleteRow(i + 1);
      removed += 1;
    }
  }
  return removed;
}

function upsertRowByKey_(sheet, keyColIndex, keyValue, rowValues) {
  const data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][keyColIndex]) === String(keyValue)) {
      sheet.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
      return;
    }
  }
  sheet.appendRow(rowValues);
}

function readSheetObjects_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map(function (row) {
    var obj = {};
    headers.forEach(function (h, idx) {
      obj[h] = row[idx];
    });
    return obj;
  });
}
`;

export const STANDALONE_INDEX_HTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI Creative Learning Studio – Holiday Learning Class Batch 2</title>
  <style>
    :root {
      --bg: #f8fafc;
      --card: #ffffff;
      --ink: #0f172a;
      --muted: #475569;
      --primary: #0284c7;
      --border: #e2e8f0;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.6;
    }
    header {
      background: var(--card);
      border-bottom: 1px solid var(--border);
      padding: 16px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .container { max-width: 1120px; margin: 0 auto; padding: 24px; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 20px;
    }
    .btn {
      background: var(--primary);
      color: #fff;
      border: none;
      padding: 10px 18px;
      border-radius: 10px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-outline {
      background: #fff;
      color: var(--ink);
      border: 1px solid var(--border);
      padding: 10px 18px;
      border-radius: 10px;
      font-weight: 600;
      cursor: pointer;
    }
    input, select, textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      margin-top: 6px;
      margin-bottom: 14px;
      font: inherit;
    }
    nav { display: flex; flex-wrap: wrap; gap: 8px; }
    .tab { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border); background: #fff; cursor: pointer; font-weight: 600; }
    .tab.active { background: var(--primary); color: #fff; border-color: var(--primary); }
    .hidden { display: none; }
  </style>
</head>
<body>
  <header>
    <strong>AI Creative Learning Studio · Batch 2</strong>
    <span>30–31 Desember 2026 · Banyuwangi</span>
  </header>
  <main class="container">
    <div class="card">
      <h1>Holiday Learning Class Batch 2 (30–31 Desember 2026)</h1>
      <p>Pelajari dan modifikasi template prompt untuk mengerjakan tiap tahap secara mandiri di perangkatmu.</p>
      <nav id="tabs">
        <button class="tab active" onclick="showTab('diag', this)">1. Diagnosis</button>
        <button class="tab" onclick="showTab('char', this)">2. Prompt Selfie to Superhero</button>
        <button class="tab" onclick="showTab('story', this)">3. Prompt Storyboard</button>
        <button class="tab" onclick="showTab('flow', this)">4. Prompt Google Flow</button>
        <button class="tab" onclick="showTab('eval', this)">5. Evaluasi &amp; Fasilitator</button>
      </nav>
    </div>

    <section id="tab-diag" class="card">
      <h2>Diagnosis Awal &amp; Pretest</h2>
      <p>Simpan hasil diagnosis awal ke sheet DIAGNOSIS_AWAL.</p>
      <button class="btn" onclick="saveQuickDiagnosis()">Simpan Hasil Diagnosis ke Google Sheets</button>
      <p id="diagStatus"></p>
    </section>

    <section id="tab-char" class="card hidden">
      <h2>Lab Prompt Selfie to Superhero &amp; Character Design</h2>
      <p>Modifikasi template prompt di bawah agar kamu berlatih menyusun instruksi visual yang jelas dan konsisten:</p>
      <label>Template Prompt Karakter (Silakan Modifikasi)
        <textarea id="charPromptTemplate" rows="4">Ubah referensi foto/avatar menjadi karakter animasi 3D Pixar-style sebagai Pahlawan Lingkungan. Ciri fisik: anak Indonesia usia 12 tahun, senyum ceria. Memakai rompi hijau zamrud dan sepatu kuning, membawa gelang sensor laut. Latar pantai Banyuwangi saat matahari terbit.</textarea>
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-outline" onclick="copyText('charPromptTemplate')">Salin Prompt untuk Perangkat Mandiri</button>
        <button class="btn" onclick="runCharacterAI()">Jalankan via Apps Script + Gemini</button>
      </div>
      <pre id="charOutput"></pre>
    </section>

    <section id="tab-story" class="card hidden">
      <h2>Lab Prompt Storyboard (5 Adegan)</h2>
      <label>Template Prompt Storyboard (Silakan Modifikasi)
        <textarea id="storyPromptTemplate" rows="4">Buatkan storyboard animasi 5 adegan (Introduction, The Problem, The Challenge, The Action, The Resolution) untuk karakter Pahlawan Lingkungan di Pantai Boom Banyuwangi saat membersihkan sampah plastik dan menyelamatkan penyu. Sertakan prompt video Google Flow tiap adegan.</textarea>
      </label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn-outline" onclick="copyText('storyPromptTemplate')">Salin Prompt</button>
        <button class="btn" onclick="runStoryboardAI()">Buat 5 Adegan Storyboard</button>
      </div>
      <pre id="storyOutput"></pre>
    </section>

    <section id="tab-flow" class="card hidden">
      <h2>Google Flow Animation Studio</h2>
      <p>Salin prompt setiap adegan dan buka Google Flow langsung di browser perangkatmu (tanpa klaim integrasi API resmi Flow).</p>
      <a class="btn" href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener noreferrer">Buka Google Flow</a>
    </section>

    <section id="tab-eval" class="card hidden">
      <h2>Evaluasi Akhir &amp; Dashboard Fasilitator</h2>
      <button class="btn-outline" onclick="loadDashboard()">Muat Data Google Sheets</button>
      <pre id="dashOutput"></pre>
    </section>
  </main>

  <script>
    var currentParticipantId = 'HLC2-001';
    var currentCharacter = null;

    function showTab(id, btn) {
      document.querySelectorAll('main > section').forEach(function (el) { el.classList.add('hidden'); });
      document.getElementById('tab-' + id).classList.remove('hidden');
      document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('active'); });
      btn.classList.add('active');
    }

    function copyText(elId) {
      var val = document.getElementById(elId).value;
      if (navigator.clipboard) navigator.clipboard.writeText(val);
    }

    function callGAS(fnName, payload, onDone) {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run.withSuccessHandler(onDone).withFailureHandler(function (err) {
          console.error(err);
        })[fnName](payload);
      } else {
        onDone({ info: 'Jalankan di Google Apps Script Web App untuk sinkronisasi Google Sheets langsung.', payload: payload });
      }
    }

    window.addEventListener('DOMContentLoaded', function () {
      callGAS('getParticipants', null, function (list) {
        if (Array.isArray(list) && list.length > 0) {
          currentParticipantId = list[0].participantId;
        }
      });
    });

    function saveQuickDiagnosis() {
      if (!currentParticipantId) return;
      callGAS('saveDiagnosis', {
        participantId: currentParticipantId,
        skorPengetahuan: 80,
        kategoriKemampuan: 'Kreator Berkembang',
        pengalaman: { pernahPakaiAI: 'Pernah 1-3 kali', pengalamanDesain: 'Canva dasar', pengalamanVideo: 'Belum pernah' },
        rekomendasiBelajar: ['Prompt Engineering', 'Google Flow']
      }, function (res) {
        document.getElementById('diagStatus').textContent = JSON.stringify(res);
      });
    }

    function runCharacterAI() {
      callGAS('generateCharacterAI', {
        customPrompt: document.getElementById('charPromptTemplate').value,
        imajinasi: 'Pahlawan Lingkungan',
        modeInput: 'avatar_alternatif',
        persetujuanWali: true
      }, function (res) {
        currentCharacter = res.character || {};
        document.getElementById('charOutput').textContent = JSON.stringify(res, null, 2);
      });
    }

    function runStoryboardAI() {
      callGAS('generateStoryboardAI', {
        customPrompt: document.getElementById('storyPromptTemplate').value,
        namaKarakter: (currentCharacter && currentCharacter.namaKarakter) || 'Pahlawan Muda',
        promptKonsistensi: (currentCharacter && currentCharacter.promptKonsistensi) || '3D Indonesian student hero',
        latarCerita: 'Pantai Boom Banyuwangi'
      }, function (res) {
        document.getElementById('storyOutput').textContent = JSON.stringify(res, null, 2);
      });
    }

    function loadDashboard() {
      callGAS('getFacilitatorDashboard', null, function (res) {
        document.getElementById('dashOutput').textContent = JSON.stringify(res, null, 2);
      });
    }
  </script>
</body>
</html>
`;

export const SETUP_GUIDES = {
  geminiApi: [
    'Buka Google AI Studio (aistudio.google.com) dan buat/salin Gemini API Key milik penyelenggara.',
    'Di Google Apps Script Editor, klik ikon Gear (Project Settings) pada menu sebelah kiri.',
    'Gulir ke bagian Script Properties, klik "Add script property".',
    'Masukkan Property: GEMINI_API_KEY dan tempelkan kunci API pada kolom Value, lalu klik Save script properties.',
    'Opsional: Property SPREADSHEET_ID sudah default ke 1UL7alOG9L9E-SLARo4BkqTATUgdfIZvLU_F1yEiTZx8, dapat diubah jika memakai file lain.',
  ],
  appsScript: [
    'Buka Google Sheets target (ID: 1UL7alOG9L9E-SLARo4BkqTATUgdfIZvLU_F1yEiTZx8), lalu klik menu Extensions -> Apps Script.',
    'Hapus isi default Code.gs, lalu tempelkan seluruh kode dari tab "Code.gs Lengkap".',
    'Klik tombol "+" di sebelah Files -> HTML, beri nama file persis "index" (menjadi index.html), lalu tempelkan kode HTML standalone.',
    'Jalankan fungsi ensureSheetsSetup() satu kali dari editor Apps Script untuk memastikan 6 sheet database siap dipakai.',
    'Klik Deploy -> New deployment -> pilih tipe Web app -> Execute as: Me -> Who has access: Anyone -> Deploy, lalu tempel URL Web App ke variabel APPS_SCRIPT_WEBHOOK_URL di Vercel agar Google Sheets menjadi backend utama 2 arah.',
  ],
  googleSheets: [
    'PESERTA (Data Sudah Ada): participantId, nama, kelas, sekolah, modePrivasi, persetujuanWali, namaWali, waktuDaftar',
    'DIAGNOSIS_AWAL: participantId, skorPengetahuan, kategoriKemampuan, pengalamanAI, pengalamanDesain, pengalamanVideo, rekomendasiBelajar, jawabanJson, waktuSubmit',
    'KARAKTER_AI: characterId, participantId, namaKarakter, imajinasi, modeInput, avatarDasarId, persetujuanWali, kekuatanUtama, deskripsiVisual, detailKostum, paletWarna, propertiAndalan, promptKonsistensi, waktuSimpan',
    'STORYBOARD: storyboardId, participantId, characterId, judulCerita, latarCerita, ringkasanKonsistensi, scenesJson, waktuSimpan',
    'PROGRES_BELAJAR: participantId, materiSelesaiJson, skorKuisJson, tahapSelesaiJson, videoSelesai, presentasiSiap, waktuUpdate, sumarliMoralValue, sumarliFlipbookLink',
    'EVALUASI_AKHIR: participantId, skorPosttest, skorPretest, peningkatanSkor, refleksiMenarik, refleksiTantangan, refleksiRencana, waktuSubmit',
  ],
};
