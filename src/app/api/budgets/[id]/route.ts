import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const delRes = await query('DELETE FROM budgets WHERE id = $1 AND user_id = $2 RETURNING id', [id, user.id]);

    if (delRes.rows.length === 0) {
      return apiError('Anggaran tidak ditemukan', 'NOT_FOUND', 404);
    }

    return apiSuccess({ message: 'Batas anggaran berhasil dihapus.' });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();

    if (typeof body.monthlyLimit !== 'number' || body.monthlyLimit <= 0) {
      return apiError('Nominal batas anggaran harus angka positif', 'VALIDATION_ERROR', 400);
    }

    const updateRes = await query<{ id: string; monthly_limit: string | number }>(
      `UPDATE budgets
       SET monthly_limit = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND user_id = $3
       RETURNING id, monthly_limit`,
      [body.monthlyLimit, id, user.id]
    );

    if (updateRes.rows.length === 0) {
      return apiError('Anggaran tidak ditemukan', 'NOT_FOUND', 404);
    }

    const updated = updateRes.rows[0];

    return apiSuccess({
      id: updated.id,
      monthlyLimit: Number(updated.monthly_limit),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
