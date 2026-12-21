import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';
import { getSupabaseAdmin, RECEIPTS_BUCKET } from '@/lib/supabase-storage';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const body = await req.json().catch(() => null);
    const size = Number(body?.size);
    const contentType = String(body?.contentType || '');

    if (!Number.isFinite(size) || size <= 0) {
      return apiError('Berkas tidak ditemukan atau kosong.', 'INVALID_FILE', 400);
    }

    if (!MIME_EXTENSIONS[contentType]) {
      return apiError(
        'Format berkas tidak didukung. Harap unggah gambar PNG, JPG, JPEG, atau WEBP.',
        'INVALID_FILE_TYPE',
        400
      );
    }

    if (size > MAX_FILE_SIZE) {
      return apiError('Ukuran berkas melebihi batas maksimum 10MB.', 'FILE_TOO_LARGE', 400);
    }

    const filename = `receipt-${Date.now()}-${crypto.randomUUID()}${MIME_EXTENSIONS[contentType]}`;
    const { data, error } = await getSupabaseAdmin()
      .storage.from(RECEIPTS_BUCKET)
      .createSignedUploadUrl(filename);

    if (error || !data) {
      throw error ?? new Error('Gagal membuat URL unggah.');
    }

    return apiSuccess({
      path: filename,
      token: data.token,
      url: `/api/receipts/${filename}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
