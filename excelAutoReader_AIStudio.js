/**
 * excelAutoReader_AIStudio.js
 * Auto-Parser & Formula-Preserving Engine untuk Web & Android APK (Google AI Studio / React / HTML5 PWA)
 * Mendukung upload langsung file asli:
 *   1. LHP EAS 2027.xlsx (32 Sheets, 153.778 Rumus)
 *   2. Template_Master_Dasboard_EAS.xlsx (15 Sheets, 186.932 Rumus)
 *
 * Cara pakai di Google AI Studio Build Mode:
 *   Upload file ini bersama LHP_EAS_2027_AIStudio.json & Template_Master_Dasboard_EAS_AIStudio.json,
 *   lalu instruksikan AI Studio untuk menggunakan fungsi `parseUploadedExcel(file)` pada tombol Upload Excel.
 *
 * Dependency: npm install xlsx (SheetJS)
 */

import * as XLSX from 'xlsx';

export const WORKBOOK_SIGNATURES = {
  LHP_EAS_2027: {
    label: 'LHP EAS 2027',
    requiredSheets: [
      'BASE Bgt & Snss 2027',
      'Produksi Estate Inti',
      'Pusingan Panen',
      'Input Taksasi',
      'Kehadiran Panen'
    ],
    allSheets: [
      'BASE Bgt & Snss 2027', 'CH-Memo 023 VPA', 'Produksi Estate Inti', 'Pusingan Panen',
      'Input Taksasi', 'Kehadiran Panen', 'Ganti Tanggal', 'Aktual Produksi Afd 7',
      'Sebaran Produksi Per TT', 'Taksasi SM', 'A- Rotasi Inti & Ha CoVER', 'Sheet1',
      'Pusingan Per Seksi', 'Pusingan Per Blok Inti', 'Pusingan Per Blok Plasma',
      'Pusingan TT 2020', 'JJG Pkk Harian', 'BJR HARIAN', 'BJR', 'AKP Harian',
      'Est Pncpian Produksi', 'Double Handling', 'Restan', 'TON HA TT', 'BJR TT',
      'Ha Cover TT', 'JJG PKK', 'Output TT', 'Rotasi TT', 'Siap Borong', 'AKP',
      'Rank Kinerja Panen'
    ]
  },
  TEMPLATE_MASTER_DASHBOARD_EAS: {
    label: 'Template Master Dashboard EAS',
    requiredSheets: [
      'HISTORIS PRODUKSI',
      'PRODUKSI BLOK TAHUN INI',
      'REKAP PRODUKSI',
      'INPUT PERAWATAN',
      'BIAYA INTI'
    ],
    allSheets: [
      'HISTORIS PRODUKSI', 'PRODUKSI BLOK TAHUN INI', 'REKAP PRODUKSI',
      'INPUT PERAWATAN', 'Piringan Manual', 'Piringan Chemist', 'Gawangan Manual',
      'Gawangan Chemist', 'Lalang', 'Tunas', 'Input Data Pupuk',
      'Data pupuk PerBlok', 'Rekap Bulanan Pupuk', 'BIAYA INTI', 'BIAYA PLASMA'
    ]
  }
};

/**
 * Deteksi otomatis jenis file Excel berdasarkan struktur sheet-nya
 * (tetap akurat meskipun nama file diubah oleh user).
 */
export function detectWorkbookType(sheetNames) {
  const sheetSet = new Set(sheetNames.map((s) => s.trim()));

  for (const [key, config] of Object.entries(WORKBOOK_SIGNATURES)) {
    const matchCount = config.requiredSheets.filter((req) => sheetSet.has(req)).length;
    if (matchCount >= 3) {
      return {
        type: key,
        label: config.label,
        confidence: Math.round((matchCount / config.requiredSheets.length) * 100)
      };
    }
  }
  return { type: 'UNKNOWN_EXCEL', label: 'Custom Excel Workbook', confidence: 0 };
}

/**
 * Ekstrak satu sheet menjadi data siap tampil (nilai + rumus asli tetap utuh).
 */
export function extractSheetWithFormulas(workbook, sheetName) {
  const ws = workbook.Sheets[sheetName];
  if (!ws || !ws['!ref']) {
    return { sheetName, rowCount: 0, colCount: 0, rows: [], formulas: {}, merges: [] };
  }

  const range = XLSX.utils.decode_range(ws['!ref']);
  const formulas = {};
  const rows = [];

  for (let R = range.s.r; R <= range.e.r; R++) {
    const rowObj = { _rowNumber: R + 1 };
    let hasValue = false;

    for (let C = range.s.c; C <= range.e.c; C++) {
      const cellRef = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = ws[cellRef];
      if (!cell) continue;

      const colLetter = XLSX.utils.encode_col(C);
      if (cell.v !== undefined && cell.v !== null && cell.v !== '') {
        rowObj[colLetter] = cell.v;
        hasValue = true;
      }
      // Simpan rumus asli tanpa menghilangkan satu pun
      if (cell.f) {
        formulas[cellRef] = cell.f.startsWith('=') ? cell.f : `=${cell.f}`;
        hasValue = true;
      }
    }

    if (hasValue) {
      rows.push(rowObj);
    }
  }

  return {
    sheetName,
    rowCount: range.e.r - range.s.r + 1,
    colCount: range.e.c - range.s.c + 1,
    totalFormulas: Object.keys(formulas).length,
    merges: (ws['!merges'] || []).map((m) => XLSX.utils.encode_range(m)),
    rows,
    formulas
  };
}

/**
 * Fungsi Utama: Dipanggil saat user meng-upload file .xlsx asli di Web atau Android App.
 * Mengoptimalkan pembacaan agar aman dari bloat Defined Names (#REF!) pada file besar.
 *
 * @param {File} file - Object File dari <input type="file" accept=".xlsx,.xls" />
 * @param {Object} options - { targetSheets?: string[] } opsional untuk baca sheet tertentu agar makin cepat
 */
export async function parseUploadedExcel(file, options = {}) {
  const arrayBuffer = await file.arrayBuffer();

  // Opsi optimal untuk file 7-10 MB dengan ratusan ribu rumus & bloat Defined Names
  const workbook = XLSX.read(arrayBuffer, {
    type: 'array',
    cellFormula: true,  // Wajib true agar rumus tidak hilang
    cellDates: true,    // Konversi otomatis tanggal Excel ke JS Date
    cellStyles: false,  // Matikan parsing style berat agar loading di HP/Web super cepat
    bookVBA: false,
    bookProps: false,
    sheets: options.targetSheets || undefined
  });

  const detection = detectWorkbookType(workbook.SheetNames);
  const parsedSheets = {};

  for (const name of workbook.SheetNames) {
    parsedSheets[name] = extractSheetWithFormulas(workbook, name);
  }

  return {
    fileName: file.name,
    detectedType: detection.type,
    detectedLabel: detection.label,
    confidence: detection.confidence,
    sheetOrder: workbook.SheetNames,
    sheets: parsedSheets,
    rawWorkbook: workbook // Disimpan jika ingin export kembali ke .xlsx dengan rumus utuh
  };
}
