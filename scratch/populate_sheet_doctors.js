const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwyCnn3VJ9Auh86h337haYGbZocENBiMO0KXGrUR4sFPZoLAjGdEPi095jvV5-dbdmvVg/exec';
const API_KEY = 'ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN';

async function updateSheet() {
  // 1. Update drg. Amanda status to "Aktif" and photo formula
  console.log('Updating Amanda status and photo...');
  await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: API_KEY,
      action: 'updateCell',
      sheetName: 'Dokter',
      range: 'E2',
      value: 'Aktif'
    })
  });

  await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: API_KEY,
      action: 'updateCell',
      sheetName: 'Dokter',
      range: 'F2',
      value: '=IMAGE("https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600&h=600&fit=crop")'
    })
  });

  // 2. Append drg. Budi Santoso
  console.log('Appending drg. Budi...');
  const resBudi = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: API_KEY,
      action: 'appendRow',
      sheetName: 'Dokter',
      values: [
        'DRG-02',
        'drg. Budi Santoso, Sp.Ort',
        'Spesialis Ortodonti & Gigi Anak',
        'Selasa, Kamis, Sabtu (11:00 – 20:00 WIB)',
        'Aktif',
        '=IMAGE("https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&h=600&fit=crop")',
        '=COUNTIF(Sheet1!H:H, B3)'
      ]
    })
  });
  console.log('Budi result:', await resBudi.json());

  // 3. Append drg. Jessica Chandra
  console.log('Appending drg. Jessica...');
  const resJessica = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: API_KEY,
      action: 'appendRow',
      sheetName: 'Dokter',
      values: [
        'DRG-03',
        'drg. Jessica Chandra',
        'Dokter Gigi Umum & Bedah Minor',
        'Sabtu & Minggu (11:00 – 20:00 WIB)',
        'Aktif',
        '=IMAGE("https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&h=600&fit=crop")',
        '=COUNTIF(Sheet1!H:H, B4)'
      ]
    })
  });
  console.log('Jessica result:', await resJessica.json());

  // 4. Read back sheet
  const readRes = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apiKey: API_KEY,
      action: 'readData',
      sheetName: 'Dokter',
      range: 'A1:G5'
    })
  });
  console.log('Final Sheet rows:', JSON.stringify(await readRes.json(), null, 2));
}

updateSheet();
