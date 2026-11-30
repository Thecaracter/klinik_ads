const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwyCnn3VJ9Auh86h337haYGbZocENBiMO0KXGrUR4sFPZoLAjGdEPi095jvV5-dbdmvVg/exec';
const API_KEY = 'ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN';

async function test() {
  try {
    const res = await fetch(WEB_APP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: API_KEY,
        action: 'uploadDrivePhoto',
        base64: 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        fileName: 'test.gif',
        mimeType: 'image/gif',
        range: 'Dokter!G2'
      })
    });
    console.log('Result:', await res.json());
  } catch (e) {
    console.error('Error:', e);
  }
}
test();
