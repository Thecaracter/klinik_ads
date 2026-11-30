const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwyCnn3VJ9Auh86h337haYGbZocENBiMO0KXGrUR4sFPZoLAjGdEPi095jvV5-dbdmvVg/exec';
const API_KEY = 'ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN';

async function checkAndAdd() {
  // Read Tab Dokter
  const r = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey: API_KEY, action: 'readData', sheetName: 'Dokter', range: 'A1:I10' })
  });
  const data = await r.json();
  console.log('Current rows:', data.data?.values?.filter(row => row[1]));
}
checkAndAdd();
