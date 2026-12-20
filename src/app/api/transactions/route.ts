import { NextRequest } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const createTxSchema = z.object({
  accountId: z.string().min(1, 'Rekening sumber wajib dipilih'),
  destinationAccountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  type: z.enum(['income', 'expense', 'transfer']),
  amount: z.number().positive('Nominal transaksi harus lebih dari 0'),
  description: z.string().min(1, 'Deskripsi transaksi wajib diisi'),
  paymentMethod: z.string().min(1, 'Metode pembayaran wajib dipilih'),
  notes: z.string().optional().nullable(),
  receiptUrl: z.string().optional().nullable(),
  date: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Tanggal transaksi tidak valid')
    .optional(),
});

const listQuerySchema = z.object({
  type: z.enum(['income', 'expense', 'transfer']).optional(),
  categoryId: z.string().trim().min(1).max(200).optional(),
  accountId: z.string().trim().min(1).max(200).optional(),
  startDate: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Tanggal mulai tidak valid')
    .optional(),
  endDate: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Tanggal akhir tidak valid')
    .optional(),
  search: z
    .string()
    .max(200, 'Kata kunci pencarian terlalu panjang')
    .refine((value) => !value.includes('\u0000'), 'Kata kunci pencarian tidak valid')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

interface TxRow {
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

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const readParam = (name: string) => {
      const value = url.searchParams.get(name);
      return value === null || value === '' ? undefined : value;
    };

    const parsedQuery = listQuerySchema.safeParse({
      type: readParam('type'),
      categoryId: readParam('categoryId'),
      accountId: readParam('accountId'),
      startDate: readParam('startDate'),
      endDate: readParam('endDate'),
      search: readParam('search'),
      page: readParam('page'),
      limit: readParam('limit'),
    });

    if (!parsedQuery.success) {
      return apiError('Parameter filter tidak valid', 'VALIDATION_ERROR', 400, parsedQuery.error.format());
    }

    const { type, categoryId, accountId, startDate, endDate, search, page, limit } =
      parsedQuery.data;
    const skip = (page - 1) * limit;

    let filterAccountId = accountId;
    if (accountId) {
      const match = await query<{ id: string }>(
        `SELECT id FROM accounts
         WHERE user_id = $1 AND (id::text = $2 OR LOWER(name) = LOWER($2))
         LIMIT 1`,
        [user.id, accountId]
      );
      if (match.rows.length > 0) {
        filterAccountId = match.rows[0].id;
      }
    }

    let filterCategoryId = categoryId;
    if (categoryId) {
      const match = await query<{ id: string }>(
        `SELECT id FROM categories
         WHERE (user_id = $1 OR is_system = TRUE) AND (id::text = $2 OR LOWER(name) = LOWER($2))
         LIMIT 1`,
        [user.id, categoryId]
      );
      if (match.rows.length > 0) {
        filterCategoryId = match.rows[0].id;
      }
    }

    const whereClauses: string[] = ['t.user_id = $1'];
    const params: (string | Date | number)[] = [user.id];
    let pIdx = 2;

    if (type) {
      whereClauses.push(`t.type = $${pIdx++}`);
      params.push(type);
    }
    if (filterCategoryId) {
      whereClauses.push(`t.category_id = $${pIdx++}`);
      params.push(filterCategoryId);
    }
    if (filterAccountId) {
      whereClauses.push(`(t.account_id = $${pIdx} OR t.destination_account_id = $${pIdx})`);
      pIdx++;
      params.push(filterAccountId);
    }
    if (startDate) {
      whereClauses.push(`t.date >= $${pIdx++}`);
      params.push(new Date(startDate));
    }
    if (endDate) {
      whereClauses.push(`t.date <= $${pIdx++}`);
      params.push(new Date(endDate));
    }
    if (search) {
      whereClauses.push(`(t.description ILIKE $${pIdx} OR t.notes ILIKE $${pIdx})`);
      pIdx++;
      params.push(`%${search}%`);
    }

    const whereSql = whereClauses.join(' AND ');

    const countSql = `SELECT count(*)::text as count FROM transactions t WHERE ${whereSql}`;
    const countRes = await query<{ count: string }>(countSql, params);
    const total = parseInt(countRes.rows[0]?.count || '0', 10);

    if (total === 0 && page === 1 && !search && !type && !categoryId) {
      return apiZeroState([], 'Belum ada transaksi yang tercatat. Silakan tambah transaksi baru.');
    }

    const dataSql = `
      SELECT 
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
      WHERE ${whereSql}
      ORDER BY t.date DESC
      LIMIT $${pIdx++} OFFSET $${pIdx++}
    `;

    const dataParams = [...params, limit, skip];
    const dataRes = await query<TxRow>(dataSql, dataParams);

    const formatted = dataRes.rows.map((t) => ({
      id: t.id,
      type: t.type,
      amount: Number(t.amount),
      description: t.description,
      paymentMethod: t.payment_method,
      date: new Date(t.date).toISOString(),
      notes: t.notes || '',
      receiptUrl: t.receipt_url || null,
      status: t.status,
      category: t.category_id
        ? {
            id: t.category_id,
            name: t.category_name!,
            color: t.category_color!,
            icon: t.category_icon || 'Tag',
          }
        : null,
      account: {
        id: t.account_id,
        name: t.account_name,
        type: t.account_type,
        color: t.account_color,
      },
      destinationAccount: t.dest_account_id
        ? {
            id: t.dest_account_id,
            name: t.dest_account_name!,
            type: t.dest_account_type!,
            color: t.dest_account_color!,
          }
        : null,
    }));

    return apiSuccess(formatted, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      isZeroState: total === 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = createTxSchema.safeParse(body);

    if (!parsed.success) {
      return apiError('Data transaksi tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const {
      accountId,
      destinationAccountId,
      categoryId,
      type,
      amount,
      description,
      paymentMethod,
      date,
      notes,
      receiptUrl,
    } = parsed.data;

    // Verify and resolve source account by id or name
    const srcRes = await query<{ id: string; name: string; type: string; color: string }>(
      `SELECT id, name, type, color FROM accounts
       WHERE user_id = $1 AND (id::text = $2 OR LOWER(name) = LOWER($2))
       LIMIT 1`,
      [user.id, accountId]
    );

    if (srcRes.rows.length === 0) {
      return apiError('Rekening sumber tidak ditemukan', 'NOT_FOUND', 404);
    }
    const sourceAccount = srcRes.rows[0];

    let resolvedDestAccount: { id: string; name: string; type: string; color: string } | null = null;
    if (type === 'transfer') {
      if (!destinationAccountId) {
        return apiError('Rekening tujuan wajib dipilih untuk transfer', 'BAD_REQUEST', 400);
      }
      const dstRes = await query<{ id: string; name: string; type: string; color: string }>(
        `SELECT id, name, type, color FROM accounts
         WHERE user_id = $1 AND (id::text = $2 OR LOWER(name) = LOWER($2))
         LIMIT 1`,
        [user.id, destinationAccountId]
      );
      if (dstRes.rows.length === 0) {
        return apiError('Rekening tujuan tidak ditemukan', 'NOT_FOUND', 404);
      }
      if (dstRes.rows[0].id === sourceAccount.id) {
        return apiError('Rekening tujuan tidak boleh sama dengan rekening sumber', 'BAD_REQUEST', 400);
      }
      resolvedDestAccount = dstRes.rows[0];
    }

    // Resolve category if provided
    let resolvedCategory: { id: string; name: string; color: string; icon: string } | null = null;
    if (type !== 'transfer' && categoryId) {
      const catRes = await query<{ id: string; name: string; color: string; icon: string }>(
        `SELECT id, name, color, icon FROM categories
         WHERE (user_id = $1 OR is_system = TRUE) AND (id::text = $2 OR LOWER(name) = LOWER($2))
         LIMIT 1`,
        [user.id, categoryId]
      );
      if (catRes.rows.length > 0) {
        resolvedCategory = catRes.rows[0];
      }
    }

    // Execute transaction insertion and atomic balance updates
    const createdTx = await withTransaction(async (client) => {
      const txDate = date ? new Date(date) : new Date();

      const insertRes = await client.query<{
        id: string;
        type: string;
        amount: string | number;
        description: string;
        payment_method: string;
        date: Date;
        notes: string | null;
        receipt_url: string | null;
        status: string;
      }>(
        `INSERT INTO transactions (
          user_id, account_id, destination_account_id, category_id, type, amount, description, payment_method, date, notes, receipt_url, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'completed')
        RETURNING id, type, amount, description, payment_method, date, notes, receipt_url, status`,
        [
          user.id,
          sourceAccount.id,
          type === 'transfer' && resolvedDestAccount ? resolvedDestAccount.id : null,
          type === 'transfer' ? null : (resolvedCategory ? resolvedCategory.id : null),
          type,
          amount,
          description,
          paymentMethod,
          txDate,
          notes || null,
          receiptUrl || null,
        ]
      );

      // Adjust account balances
      if (type === 'income') {
        await client.query(
          'UPDATE accounts SET current_balance = current_balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [amount, sourceAccount.id]
        );
      } else if (type === 'expense') {
        await client.query(
          'UPDATE accounts SET current_balance = current_balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [amount, sourceAccount.id]
        );
      } else if (type === 'transfer' && resolvedDestAccount) {
        // Enforce deterministic global ordering (by UUID string) when acquiring row locks
        // to prevent circular lock wait deadlocks (PostgreSQL 40P01)
        const isSourceFirst = sourceAccount.id < resolvedDestAccount.id;
        const firstId = isSourceFirst ? sourceAccount.id : resolvedDestAccount.id;
        const secondId = isSourceFirst ? resolvedDestAccount.id : sourceAccount.id;
        const firstDiff = isSourceFirst ? -amount : amount;
        const secondDiff = isSourceFirst ? amount : -amount;

        await client.query(
          'UPDATE accounts SET current_balance = current_balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [firstDiff, firstId]
        );
        await client.query(
          'UPDATE accounts SET current_balance = current_balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [secondDiff, secondId]
        );
      }

      return insertRes.rows[0];
    });

    return apiSuccess(
      {
        id: createdTx.id,
        type: createdTx.type,
        amount: Number(createdTx.amount),
        description: createdTx.description,
        date: new Date(createdTx.date).toISOString(),
        paymentMethod: createdTx.payment_method,
        notes: createdTx.notes || '',
        receiptUrl: createdTx.receipt_url || null,
        status: createdTx.status,
        account: {
          id: sourceAccount.id,
          name: sourceAccount.name,
          type: sourceAccount.type,
          color: sourceAccount.color,
        },
        destinationAccount: resolvedDestAccount
          ? {
              id: resolvedDestAccount.id,
              name: resolvedDestAccount.name,
              type: resolvedDestAccount.type,
              color: resolvedDestAccount.color,
            }
          : null,
        category: resolvedCategory
          ? {
              id: resolvedCategory.id,
              name: resolvedCategory.name,
              color: resolvedCategory.color,
              icon: resolvedCategory.icon,
            }
          : null,
      },
      undefined,
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
