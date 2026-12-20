import { NextRequest } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';

interface TxDetailRow {
  id: string;
  type: string;
  amount: string | number;
  description: string;
  payment_method: string;
  date: Date;
  notes: string | null;
  receipt_url: string | null;
  status: string;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  category_icon: string | null;
  account_id: string;
  account_name: string;
  account_type: string;
  account_color: string;
  dest_account_id: string | null;
  dest_account_name: string | null;
  dest_account_type: string | null;
  dest_account_color: string | null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const res = await query<TxDetailRow>(
      `SELECT 
        t.id, 
        t.type, 
        t.amount, 
        t.description, 
        t.payment_method, 
        t.date, 
        t.notes, 
        t.receipt_url, 
        t.status,
        c.id AS category_id,
        c.name AS category_name,
        c.color AS category_color,
        c.icon AS category_icon,
        a.id AS account_id,
        a.name AS account_name,
        a.type AS account_type,
        a.color AS account_color,
        da.id AS dest_account_id,
        da.name AS dest_account_name,
        da.type AS dest_account_type,
        da.color AS dest_account_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      JOIN accounts a ON t.account_id = a.id
      LEFT JOIN accounts da ON t.destination_account_id = da.id
      WHERE t.id = $1 AND t.user_id = $2
      LIMIT 1`,
      [id, user.id]
    );

    if (res.rows.length === 0) {
      return apiError('Transaksi tidak ditemukan', 'NOT_FOUND', 404);
    }

    const tx = res.rows[0];

    return apiSuccess({
      id: tx.id,
      type: tx.type,
      amount: Number(tx.amount),
      description: tx.description,
      paymentMethod: tx.payment_method,
      date: new Date(tx.date).toISOString(),
      notes: tx.notes || '',
      receiptUrl: tx.receipt_url || null,
      status: tx.status,
      category: tx.category_id
        ? {
            id: tx.category_id,
            name: tx.category_name,
            color: tx.category_color,
            icon: tx.category_icon,
          }
        : null,
      account: {
        id: tx.account_id,
        name: tx.account_name,
        type: tx.account_type,
        color: tx.account_color,
      },
      destinationAccount: tx.dest_account_id
        ? {
            id: tx.dest_account_id,
            name: tx.dest_account_name,
            type: tx.dest_account_type,
            color: tx.dest_account_color,
          }
        : null,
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

    const txRes = await query<{
      id: string;
      type: string;
      amount: string | number;
      account_id: string;
      destination_account_id: string | null;
    }>(
      'SELECT id, type, amount, account_id, destination_account_id FROM transactions WHERE id = $1 AND user_id = $2 LIMIT 1',
      [id, user.id]
    );

    if (txRes.rows.length === 0) {
      return apiError('Transaksi tidak ditemukan', 'NOT_FOUND', 404);
    }

    const tx = txRes.rows[0];
    const amount = Number(tx.amount);

    await withTransaction(async (client) => {
      // Revert account balance impact
      if (tx.type === 'income') {
        await client.query(
          'UPDATE accounts SET current_balance = current_balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [amount, tx.account_id]
        );
      } else if (tx.type === 'expense') {
        await client.query(
          'UPDATE accounts SET current_balance = current_balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [amount, tx.account_id]
        );
      } else if (tx.type === 'transfer' && tx.destination_account_id) {
        await client.query(
          'UPDATE accounts SET current_balance = current_balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [amount, tx.account_id]
        );
        await client.query(
          'UPDATE accounts SET current_balance = current_balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [amount, tx.destination_account_id]
        );
      }

      await client.query('DELETE FROM transactions WHERE id = $1', [id]);
    });

    return apiSuccess({ message: 'Transaksi berhasil dihapus dan saldo rekening telah disesuaikan.' });
  } catch (error) {
    return handleApiError(error);
  }
}
