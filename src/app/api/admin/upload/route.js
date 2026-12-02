import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import fs from 'fs';
import path from 'path';

export async function POST(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file) {
      return NextResponse.json({ ok: false, error: 'Tidak ada file yang diunggah.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Pastikan folder public/images/doctors ada
    const uploadDir = path.join(process.cwd(), 'public', 'images', 'doctors');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Buat nama file unik dan aman
    const rawExt = path.extname(file.name) || '.jpg';
    const ext = rawExt.toLowerCase();
    const cleanBase = path.basename(file.name, rawExt).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${cleanBase}_${Date.now()}${ext}`;
    const filePath = path.join(uploadDir, filename);

    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/images/doctors/${filename}`;

    return NextResponse.json({
      ok: true,
      url: publicUrl,
      filename,
    });
  } catch (err) {
    console.error('Upload Error:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengunggah foto ke server.' },
      { status: 500 }
    );
  }
}
