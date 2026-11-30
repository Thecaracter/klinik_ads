/**
 * Google Sheets Web App API Client
 * ────────────────────────────────
 * Endpoint: https://script.google.com/macros/s/AKfycbxULGWChqP1LJIIF-a-kWFEixxFnx91k-OqE84HjyxC1B9XmLbbAi2YaLolEpu2J-VdFQ/exec
 * ApiKey: ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN
 */

const WEB_APP_URL =
  process.env.GOOGLE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbwyCnn3VJ9Auh86h337haYGbZocENBiMO0KXGrUR4sFPZoLAjGdEPi095jvV5-dbdmvVg/exec';

const API_KEY =
  process.env.GOOGLE_APPS_SCRIPT_API_KEY ||
  'ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN';

/**
 * Kirim request ke Google Apps Script Web App
 */
async function sendRequest(payload) {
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
 * 4. Upload Foto ke Google Drive (uploadDrivePhoto)
 * @param {Object} params - { base64, fileName, mimeType, row, range, kodeDokter }
 */
export async function uploadDrivePhoto({ base64, fileName, mimeType, row, range, kodeDokter }) {
  return sendRequest({
    action: 'uploadDrivePhoto',
    base64,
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
  uploadDrivePhoto,
};
