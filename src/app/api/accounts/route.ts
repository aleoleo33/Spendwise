import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const createAccountSchema = z.object({
  name: z.string().min(1, 'Nama rekening atau dompet wajib diisi'),
  type: z.enum(['Bank', 'E-Wallet', 'E_Wallet', 'Cash', 'Investment']),
  initialBalance: z.number().min(0, 'Saldo awal tidak boleh negatif').default(0),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Format warna harus hex (contoh: #1d5fbf)').default('#1d5fbf'),
});

interface AccountRow {
  id: string;
  name: string;
  type: string;
  initial_balance: string | number;
  current_balance: string | number;
  color: string;
  is_archived: boolean;
  total_transactions: number;
  created_at: Date;
}

export async function GET() {
  try {
    const user = await requireUser();

    const sql = `
      SELECT 
        a.id, 
        a.name, 
        a.type, 
        a.initial_balance, 
        a.current_balance, 
        a.color, 
        a.is_archived, 
        a.created_at,
        (
          SELECT count(*) FROM transactions t 
          WHERE t.account_id = a.id OR t.destination_account_id = a.id
        )::int AS total_transactions
      FROM accounts a
      WHERE a.user_id = $1
      ORDER BY a.is_archived ASC, a.current_balance DESC
    `;

    const res = await query<AccountRow>(sql, [user.id]);
    const accounts = res.rows;

    if (accounts.length === 0) {
      return apiZeroState(
        [],
        'Belum ada rekening atau dompet tersimpan. Buat rekening pertama Anda untuk mulai mencatat keuangan.'
      );
    }

    const totalBalance = accounts
      .filter((a) => !a.is_archived)
      .reduce((sum, a) => sum + Number(a.current_balance), 0);

    const formatted = accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      initialBalance: Number(a.initial_balance),
      currentBalance: Number(a.current_balance),
      color: a.color,
      isArchived: a.is_archived,
      totalTransactions: Number(a.total_transactions),
      createdAt: new Date(a.created_at).toISOString(),
    }));

    return apiSuccess(formatted, {
      totalAccounts: accounts.length,
      totalBalance,
      isZeroState: false,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = createAccountSchema.safeParse(body);

    if (!parsed.success) {
      return apiError('Data rekening tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const { name, initialBalance, color } = parsed.data;
    // Map E_Wallet to E-Wallet for postgres enum compatibility
    const type = parsed.data.type === 'E_Wallet' ? 'E-Wallet' : parsed.data.type;

    // Check uniqueness for user
    const existing = await query(
      'SELECT id FROM accounts WHERE user_id = $1 AND LOWER(name) = LOWER($2) LIMIT 1',
      [user.id, name]
    );

    if (existing.rows.length > 0) {
      return apiError(`Rekening dengan nama "${name}" sudah ada.`, 'CONFLICT', 409);
    }

    const insertRes = await query<{
      id: string;
      name: string;
      type: string;
      initial_balance: string | number;
      current_balance: string | number;
      color: string;
    }>(
      `INSERT INTO accounts (user_id, name, type, initial_balance, current_balance, color)
       VALUES ($1, $2, $3, $4, $4, $5)
       RETURNING id, name, type, initial_balance, current_balance, color`,
      [user.id, name, type, initialBalance, color]
    );

    const created = insertRes.rows[0];

    return apiSuccess(
      {
        id: created.id,
        name: created.name,
        type: created.type,
        initialBalance: Number(created.initial_balance),
        currentBalance: Number(created.current_balance),
        color: created.color,
      },
      undefined,
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
