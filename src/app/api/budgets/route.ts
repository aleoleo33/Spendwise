import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const budgetSchema = z.object({
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  monthlyLimit: z.number().positive('Batas anggaran harus lebih dari 0'),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Format bulan harus YYYY-MM (contoh: 2026-11)'),
});

interface BudgetJoinRow {
  id: string;
  category_id: string;
  monthly_limit: string | number;
  month: string;
  category_name: string;
  category_color: string;
  category_icon: string;
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);

    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const month = url.searchParams.get('month') || currentMonthStr;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return apiError('Parameter bulan tidak valid (format YYYY-MM)', 'VALIDATION_ERROR', 400);
    }

    // Parse month date range for expense calculations
    const [yearStr, monthNumStr] = month.split('-');
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(monthNumStr, 10) - 1;
    const startOfMonth = new Date(year, monthIndex, 1);
    const endOfMonth = new Date(year, monthIndex + 1, 0, 23, 59, 59);

    const [budgetsRes, expensesRes] = await Promise.all([
      query<BudgetJoinRow>(
        `SELECT 
          b.id, 
          b.category_id, 
          b.monthly_limit, 
          b.month,
          c.name AS category_name, 
          c.color AS category_color, 
          c.icon AS category_icon
        FROM budgets b
        JOIN categories c ON b.category_id = c.id
        WHERE b.user_id = $1 AND b.month = $2
        ORDER BY b.monthly_limit DESC`,
        [user.id, month]
      ),
      query<{ category_id: string; spent: string | number }>(
        `SELECT category_id, SUM(amount) AS spent
         FROM transactions
         WHERE user_id = $1 AND type = 'expense' AND date >= $2 AND date <= $3 AND category_id IS NOT NULL
         GROUP BY category_id`,
        [user.id, startOfMonth, endOfMonth]
      ),
    ]);

    const budgets = budgetsRes.rows;

    if (budgets.length === 0) {
      return apiZeroState(
        [],
        `Belum ada rencana anggaran untuk periode ${month}. Buat batas anggaran per kategori untuk mengontrol pengeluaran.`
      );
    }

    const spentByCat = new Map<string, number>();
    for (const exp of expensesRes.rows) {
      spentByCat.set(exp.category_id, Number(exp.spent));
    }

    let totalBudgetLimit = 0;
    let totalSpent = 0;

    const formatted = budgets.map((b) => {
      const limit = Number(b.monthly_limit);
      const spent = spentByCat.get(b.category_id) || 0;
      const remaining = Math.max(0, limit - spent);
      const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;

      totalBudgetLimit += limit;
      totalSpent += spent;

      let status: 'on_track' | 'warning' | 'exceeded' = 'on_track';
      if (percentage >= 100) status = 'exceeded';
      else if (percentage >= 80) status = 'warning';

      return {
        id: b.id,
        categoryId: b.category_id,
        categoryName: b.category_name,
        categoryColor: b.category_color,
        categoryIcon: b.category_icon,
        monthlyLimit: limit,
        spent,
        remaining,
        percentage,
        status,
        month: b.month,
      };
    });

    const overallPercentage = totalBudgetLimit > 0 ? Math.round((totalSpent / totalBudgetLimit) * 100) : 0;

    return apiSuccess(formatted, {
      month,
      totalBudgetLimit,
      totalSpent,
      overallPercentage,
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
    const parsed = budgetSchema.safeParse(body);

    if (!parsed.success) {
      return apiError('Data anggaran tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const { categoryId, monthlyLimit, month } = parsed.data;

    // Verify category
    const catRes = await query<{ id: string; name: string }>(
      'SELECT id, name FROM categories WHERE id = $1 AND (user_id = $2 OR is_system = TRUE) LIMIT 1',
      [categoryId, user.id]
    );

    if (catRes.rows.length === 0) {
      return apiError('Kategori tidak ditemukan', 'NOT_FOUND', 404);
    }

    const category = catRes.rows[0];

    const upsertRes = await query<{
      id: string;
      category_id: string;
      monthly_limit: string | number;
      month: string;
    }>(
      `INSERT INTO budgets (user_id, category_id, monthly_limit, month)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, category_id, month)
       DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit, updated_at = CURRENT_TIMESTAMP
       RETURNING id, category_id, monthly_limit, month`,
      [user.id, categoryId, monthlyLimit, month]
    );

    const budget = upsertRes.rows[0];

    return apiSuccess(
      {
        id: budget.id,
        categoryId: budget.category_id,
        categoryName: category.name,
        monthlyLimit: Number(budget.monthly_limit),
        month: budget.month,
      },
      undefined,
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
