import { NextResponse } from 'next/server';

export interface ApiResponseMeta {
  isZeroState?: boolean;
  total?: number;
  page?: number;
  limit?: number;
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: ApiResponseMeta;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function apiSuccess<T>(data: T, meta?: ApiResponseMeta, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      meta,
    },
    { status }
  );
}

export function apiZeroState<T>(emptyData: T, guidanceMessage?: string) {
  return NextResponse.json(
    {
      success: true,
      data: emptyData,
      meta: {
        isZeroState: true,
        guidance: {
          title: 'Belum ada data',
          message:
            guidanceMessage ||
            'Mulai dengan menambahkan data pertama Anda atau gunakan tombol Seed untuk memuat data sampel.',
          suggestedActions: [
            { label: 'Inisialisasi Data Default', endpoint: '/api/seed', method: 'POST' },
            { label: 'Muat Data Demo Lengkap', endpoint: '/api/seed?sample=true', method: 'POST' },
          ],
        },
      },
    },
    { status: 200 }
  );
}

export function apiError(
  message: string,
  code = 'BAD_REQUEST',
  status = 400,
  details?: unknown
) {
  return NextResponse.json(
    {
      success: false,
      data: null,
      error: {
        code,
        message,
        details,
      },
    },
    { status }
  );
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Sesi tidak valid. Silakan masuk terlebih dahulu.');
    this.name = 'UnauthorizedError';
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return apiError(error.message, 'UNAUTHORIZED', 401);
  }
  console.error('API Error:', error);
  return apiError('Terjadi kesalahan internal pada server.', 'INTERNAL_SERVER_ERROR', 500);
}

