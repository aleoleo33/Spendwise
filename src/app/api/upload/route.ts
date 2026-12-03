import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file || !(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Berkas tidak ditemukan atau kosong. Harap unggah berkas struk.',
          message: 'Berkas tidak ditemukan atau kosong. Harap unggah berkas struk.',
        },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Format berkas tidak didukung. Harap unggah gambar bertipe PNG, JPG, JPEG, atau WEBP.',
          message: 'Format berkas tidak didukung. Harap unggah gambar bertipe PNG, JPG, JPEG, atau WEBP.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: 'Ukuran berkas melebihi batas maksimum 5MB.',
          message: 'Ukuran berkas melebihi batas maksimum 5MB.',
        },
        { status: 400 }
      );
    }

    // Determine file extension
    let ext = path.extname(file.name || '').toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
      if (file.type === 'image/png') ext = '.png';
      else if (file.type === 'image/webp') ext = '.webp';
      else ext = '.jpg';
    }

    // Generate safe unique filename
    const uniqueId = crypto.randomUUID();
    const filename = `receipt-${Date.now()}-${uniqueId}${ext}`;

    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'receipts');
    await fs.mkdir(uploadDir, { recursive: true });

    // Write file to disk
    const filePath = path.join(uploadDir, filename);
    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(filePath, Buffer.from(arrayBuffer));

    const fileUrl = `/uploads/receipts/${filename}`;

    return NextResponse.json(
      {
        success: true,
        url: fileUrl,
        filename,
        size: file.size,
        data: {
          url: fileUrl,
          filename,
          size: file.size,
          mimeType: file.type,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Upload Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Terjadi kesalahan saat menyimpan berkas struk.',
        message: error instanceof Error ? error.message : 'Terjadi kesalahan saat menyimpan berkas struk.',
      },
      { status: 500 }
    );
  }
}
