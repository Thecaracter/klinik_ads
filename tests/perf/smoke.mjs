/**
 * Performance smoke test — endpoint GET publik produksi.
 * ───────────────────────────────────────────────────
 * Dijalankan dengan Node murni (tanpa dependensi):
 *   npm run test:perf
 *
 * Memeriksa GET / , /api/services, /api/doctors, dan
 * /api/slots?date=<besok> di https://klinik-ads.vercel.app.
 * Tanggal slot dihitung dinamis dari hari ini (tidak di-hardcode).
 *
 * Gagal (exit 1) bila ada endpoint yang status-nya bukan 200 atau
 * total time-nya di atas 5 detik. TTFB dilaporkan, tapi yang digagalkan
 * adalah total time dan status.
 *
 * Variabel lingkungan:
 *   BASE_URL — ganti target bila perlu (default: produksi).
 */
const BASE_URL = process.env.BASE_URL || 'https://klinik-ads.vercel.app';
const BUDGET_MS = 5000;
const FETCH_TIMEOUT_MS = 10000;

function tomorrowDateString() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return tomorrow.toISOString().slice(0, 10);
}

const endpoints = [
  '/',
  '/api/services',
  '/api/doctors',
  `/api/slots?date=${tomorrowDateString()}`,
];

async function check(path) {
  const url = `${BASE_URL}${path}`;
  const startedAt = performance.now();
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch (err) {
    return { path, status: 0, ttfbMs: null, totalMs: null, error: err?.message || String(err) };
  }
  // fetch resolve saat header diterima: selisih ini mendekati TTFB.
  const ttfbMs = Math.round(performance.now() - startedAt);
  // Baca body sampai habis supaya total time mencakup unduhan penuh.
  await response.text();
  const totalMs = Math.round(performance.now() - startedAt);
  return { path, status: response.status, ttfbMs, totalMs, error: null };
}

const results = [];
for (const path of endpoints) {
  results.push(await check(path));
}

console.log(`BASE_URL: ${BASE_URL} (batas: ${BUDGET_MS} ms, status harus 200)`);
for (const r of results) {
  const ttfb = r.ttfbMs === null ? '-' : `${r.ttfbMs} ms`;
  const total = r.totalMs === null ? '-' : `${r.totalMs} ms`;
  const verdict = r.error
    ? `GAGAL (${r.error})`
    : r.status !== 200
      ? `GAGAL (status ${r.status})`
      : r.totalMs > BUDGET_MS
        ? `GAGAL (total ${total} > ${BUDGET_MS} ms)`
        : 'OK';
  console.log(`- ${r.path} -> status ${r.status}, TTFB ${ttfb}, total ${total} — ${verdict}`);
}

const failures = results.filter(
  (r) => r.error || r.status !== 200 || r.totalMs === null || r.totalMs > BUDGET_MS,
);

if (failures.length > 0) {
  console.error(`\n${failures.length} dari ${results.length} endpoint gagal smoke test.`);
  process.exit(1);
}

console.log('\nOK: semua endpoint produksi menjawab 200 dalam batas 5 detik.');
