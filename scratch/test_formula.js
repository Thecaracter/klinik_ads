const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwyCnn3VJ9Auh86h337haYGbZocENBiMO0KXGrUR4sFPZoLAjGdEPi095jvV5-dbdmvVg/exec';
const API_KEY = 'ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN';

async function testFormula() {
  const readRes = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: API_KEY,
      action: 'readData',
      sheetName: 'Dokter',
      range: 'F2'
    })
  });
  const data = await readRes.json();
  console.log('F2 value:', JSON.stringify(data.data.values));
}
testFormula();
