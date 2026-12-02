/**
 * Google Sheets Web App API Client
 * ────────────────────────────────
 * Endpoint dan API key DIBACA dari environment server:
 *   GOOGLE_APPS_SCRIPT_URL
 *   GOOGLE_APPS_SCRIPT_API_KEY
 *
 * Tidak ada nilai hardcoded di file ini. Atur kedua variabel di
 * .env.local (lokal) dan di Vercel Project Settings -> Environment
 * Variables (produksi), lalu redeploy. Kalau belum diatur, setiap
 * pemanggilan gagal dengan pesan yang jelas, bukan diam-diam.
 */

function getConfig() {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL;
  const apiKey = process.env.GOOGLE_APPS_SCRIPT_API_KEY;
  if (!url || !apiKey) {
    throw new Error(
      'Google Apps Script belum dikonfigurasi di server. Atur GOOGLE_APPS_SCRIPT_URL dan GOOGLE_APPS_SCRIPT_API_KEY di environment variables.'
    );
  }
  return { url, apiKey };
}

/**
 * Kirim request ke Google Apps Script Web App
 */
async function sendRequest(payload) {
  const { url: WEB_APP_URL, apiKey: API_KEY } = getConfig();

  const fullPayload = {
    apiKey: API_KEY,
    ...payload,
  };

  const response = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(fullPayload),
    redirect: 'follow',
  });

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return await response.json();
  } else {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      return { ok: response.ok, status: response.status, raw: text };
    }
  }
}

/**
 * 1. Menambah Baris Baru (appendRow)
 * @param {string} sheetName - Nama tab sheet (contoh: "Sheet1")
 * @param {Array} values - Array nilai baris
 */
export async function appendRow(sheetName = 'Sheet1', values = []) {
  return sendRequest({
    action: 'appendRow',
    sheetName,
    values,
  });
}

/**
 * 2. Membaca Data (readData)
 * @param {string} sheetName - Nama tab sheet (contoh: "Sheet1")
 * @param {string} range - Range sel (contoh: "A1:D50")
 */
export async function readData(sheetName = 'Sheet1', range = 'A1:D50') {
  return sendRequest({
    action: 'readData',
    sheetName,
    range,
  });
}

/**
 * 3. Memperbarui Sel (updateCell)
 * @param {string} sheetName - Nama tab sheet (contoh: "Sheet1")
 * @param {string} range - Alamat sel (contoh: "B2")
 * @param {any} value - Nilai baru
 */
export async function updateCell(sheetName = 'Sheet1', range = 'B2', value = '') {
  return sendRequest({
    action: 'updateCell',
    sheetName,
    range,
    value,
  });
}

/**
 * 5. Menghapus Baris (deleteRow)
 * @param {string} sheetName - Nama tab sheet (contoh: "Sheet1")
 * @param {number} row - Nomor baris Sheet (1-based; baris 1 = header, tidak bisa dihapus)
 * @returns {Object} { status: 'success', data: { deletedRow: row } } atau { status: 'error', message }
 */
export async function deleteRow(sheetName = 'Sheet1', row = 2) {
  return sendRequest({
    action: 'deleteRow',
    sheetName,
    row,
  });
}

/**
 * 4. Upload Foto ke Google Drive (uploadDrivePhoto)
 * @param {Object} params - { base64, fileName, mimeType, row, range, kodeDokter }
 */
export async function uploadDrivePhoto({ base64, fileName, mimeType, row, range, kodeDokter }) {
  return sendRequest({
    action: 'uploadDrivePhoto',
    // Apps Script membaca field "base64Data" (bukan "base64") — field lama
    // tetap dikirim untuk kompatibilitas, tapi base64Data yang dipakai.
    base64,
    base64Data: base64,
    fileName,
    mimeType,
    row,
    range,
    kodeDokter,
  });
}

export default {
  appendRow,
  readData,
  updateCell,
  deleteRow,
  uploadDrivePhoto,
};
