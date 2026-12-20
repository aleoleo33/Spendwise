import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const updateAccountSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.enum(['Bank', 'E-Wallet', 'E_Wallet', 'Cash', 'Investment']).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  isArchived: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const accRes = await query<{
      id: string;
      name: string;
      type: string;
      initial_balance: string | number;
      current_balance: string | number;
      color: string;
      is_archived: boolean;
      created_at: Date;
    }>(
      `SELECT id, name, type, initial_balance, current_balance, color, is_archived, created_at
       FROM accounts
       WHERE id = $1 AND user_id = $2
       LIMIT 1`,
      [id, user.id]
    );

    if (accRes.rows.length === 0) {
      return apiError('Rekening tidak ditemukan', 'NOT_FOUND', 404);
    }

    const account = accRes.rows[0];

    const txRes = await query<{
      id: string;
      type: string;
      amount: string | number;
      description: string;
      date: Date;
      category_name: string | null;
    }>(
      `SELECT t.id, t.type, t.amount, t.description, t.date, c.name AS category_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE (t.account_id = $1 OR t.destination_account_id = $1) AND t.user_id = $2
       ORDER BY t.date DESC
       LIMIT 10`,
      [id, user.id]
    );

    return apiSuccess({
      id: account.id,
      name: account.name,
      type: account.type,
      initialBalance: Number(account.initial_balance),
      currentBalance: Number(account.current_balance),
      color: account.color,
      isArchived: account.is_archived,
      createdAt: new Date(account.created_at).toISOString(),
      recentTransactions: txRes.rows.map((t) => ({
        id: t.id,
        type: t.type,
        amount: Number(t.amount),
        description: t.description,
        date: new Date(t.date).toISOString(),
        category: t.category_name || 'Lainnya',
      })),
    });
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

    const parsed = updateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return apiError('Data pembaruan tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const accRes = await query('SELECT id FROM accounts WHERE id = $1 AND user_id = $2', [id, user.id]);
    if (accRes.rows.length === 0) {
      return apiError('Rekening tidak ditemukan', 'NOT_FOUND', 404);
    }

    const updates: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (parsed.data.name !== undefined) {
      updates.push(`name = $${idx++}`);
      values.push(parsed.data.name);
    }
    if (parsed.data.type !== undefined) {
      const type = parsed.data.type === 'E_Wallet' ? 'E-Wallet' : parsed.data.type;
      updates.push(`type = $${idx++}`);
      values.push(type);
    }
    if (parsed.data.color !== undefined) {
      updates.push(`color = $${idx++}`);
      values.push(parsed.data.color);
    }
    if (parsed.data.isArchived !== undefined) {
      updates.push(`is_archived = $${idx++}`);
      values.push(parsed.data.isArchived);
    }

    if (updates.length === 0) {
      return apiError('Tidak ada perubahan yang dikirim', 'BAD_REQUEST', 400);
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id, user.id);

    const updateSql = `
      UPDATE accounts
      SET ${updates.join(', ')}
      WHERE id = $${idx++} AND user_id = $${idx++}
      RETURNING id, name, type, current_balance, color, is_archived
    `;

    const updated = await query<{
      id: string;
      name: string;
      type: string;
      current_balance: string | number;
      color: string;
      is_archived: boolean;
    }>(updateSql, values);

    const row = updated.rows[0];

    return apiSuccess({
      id: row.id,
      name: row.name,
      type: row.type,
      currentBalance: Number(row.current_balance),
      color: row.color,
      isArchived: row.is_archived,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const accRes = await query('SELECT id FROM accounts WHERE id = $1 AND user_id = $2', [id, user.id]);
    if (accRes.rows.length === 0) {
      return apiError('Rekening tidak ditemukan', 'NOT_FOUND', 404);
    }

    const txCountRes = await query<{ count: string }>(
      'SELECT count(*)::text as count FROM transactions WHERE account_id = $1 OR destination_account_id = $1',
      [id]
    );

    const txCount = parseInt(txCountRes.rows[0]?.count || '0', 10);
    if (txCount > 0) {
      await query('UPDATE accounts SET is_archived = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = $1', [id]);
      return apiSuccess({
        message: 'Rekening memiliki riwayat transaksi, sehingga telah diarsipkan secara aman.',
        archived: true,
      });
    }

    await query('DELETE FROM accounts WHERE id = $1 AND user_id = $2', [id, user.id]);
    return apiSuccess({ message: 'Rekening berhasil dihapus.' });
  } catch (error) {
    return handleApiError(error);
  }
}
