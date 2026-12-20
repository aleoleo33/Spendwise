import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, apiError, handleApiError } from '@/lib/api-response';

interface TxCalendarRow {
  id: string;
  type: string;
  amount: string | number;
  description: string;
  date: Date;
  category_name: string | null;
  category_color: string | null;
  account_name: string | null;
}

interface SubCalendarRow {
  id: string;
  service_name: string;
  price: string | number;
  billing_cycle: string;
  next_billing_date: Date;
  category_name: string | null;
  category_color: string | null;
  account_name: string | null;
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);

    const now = new Date();
    const yearParam = url.searchParams.get('year');
    const monthParam = url.searchParams.get('month');
    const year = yearParam === null || yearParam === '' ? now.getFullYear() : Number(yearParam);
    const month = monthParam === null || monthParam === '' ? now.getMonth() + 1 : Number(monthParam); // 1-12

    if (!Number.isInteger(year) || year < 1970 || year > 9999) {
      return apiError('Parameter tahun tidak valid', 'VALIDATION_ERROR', 400);
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      return apiError('Parameter bulan tidak valid (1-12)', 'VALIDATION_ERROR', 400);
    }

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);

    const [transactionsRes, subscriptionsRes] = await Promise.all([
      query<TxCalendarRow>(
        `SELECT 
          t.id, 
          t.type, 
          t.amount, 
          t.description, 
          t.date,
          c.name AS category_name, 
          c.color AS category_color,
          a.name AS account_name
        FROM transactions t
        LEFT JOIN categories c ON t.category_id = c.id
        LEFT JOIN accounts a ON t.account_id = a.id
        WHERE t.user_id = $1 AND t.date >= $2 AND t.date <= $3
        ORDER BY t.date ASC`,
        [user.id, startOfMonth, endOfMonth]
      ),
      query<SubCalendarRow>(
        `SELECT 
          s.id, 
          s.service_name, 
          s.price, 
          s.billing_cycle, 
          s.next_billing_date,
          c.name AS category_name, 
          c.color AS category_color,
          a.name AS account_name
        FROM subscriptions s
        LEFT JOIN categories c ON s.category_id = c.id
        LEFT JOIN accounts a ON s.account_id = a.id
        WHERE s.user_id = $1 AND s.is_active = TRUE`,
        [user.id]
      ),
    ]);

    const transactions = transactionsRes.rows;
    const subscriptions = subscriptionsRes.rows;

    const isZero = transactions.length === 0 && subscriptions.length === 0;
    if (isZero) {
      return apiZeroState(
        {
          year,
          month,
          totalIncome: 0,
          totalExpense: 0,
          days: {},
          upcomingDues: [],
        },
        'Belum ada transaksi atau tagihan terjadwal untuk bulan ini.'
      );
    }

    const daysMap: Record<
      string,
      {
        date: string;
        income: number;
        expense: number;
        transactions: Array<{
          id: string;
          description: string;
          type: string;
          amount: number;
          categoryName: string;
          categoryColor: string;
        }>;
        dueSubscriptions: Array<{
          id: string;
          serviceName: string;
          price: number;
          categoryName: string;
        }>;
      }
    > = {};

    let totalMonthIncome = 0;
    let totalMonthExpense = 0;

    for (const tx of transactions) {
      const dateStr = new Date(tx.date).toISOString().split('T')[0];
      if (!daysMap[dateStr]) {
        daysMap[dateStr] = {
          date: dateStr,
          income: 0,
          expense: 0,
          transactions: [],
          dueSubscriptions: [],
        };
      }

      const amount = Number(tx.amount);
      if (tx.type === 'income') {
        daysMap[dateStr].income += amount;
        totalMonthIncome += amount;
      } else if (tx.type === 'expense') {
        daysMap[dateStr].expense += amount;
        totalMonthExpense += amount;
      }

      daysMap[dateStr].transactions.push({
        id: tx.id,
        description: tx.description,
        type: tx.type,
        amount,
        categoryName: tx.category_name || 'Lainnya',
        categoryColor: tx.category_color || '#64748b',
      });
    }

    // Match subscriptions falling in this month
    const upcomingDues: Array<{
      id: string;
      serviceName: string;
      price: number;
      dueDate: string;
      billingCycle: string;
      categoryName: string;
      categoryColor: string;
    }> = [];

    for (const sub of subscriptions) {
      const subDate = new Date(sub.next_billing_date);
      if (subDate.getFullYear() === year && subDate.getMonth() + 1 === month) {
        const dateStr = subDate.toISOString().split('T')[0];
        if (!daysMap[dateStr]) {
          daysMap[dateStr] = {
            date: dateStr,
            income: 0,
            expense: 0,
            transactions: [],
            dueSubscriptions: [],
          };
        }

        const price = Number(sub.price);
        daysMap[dateStr].dueSubscriptions.push({
          id: sub.id,
          serviceName: sub.service_name,
          price,
          categoryName: sub.category_name || 'Tagihan',
        });

        upcomingDues.push({
          id: sub.id,
          serviceName: sub.service_name,
          price,
          dueDate: dateStr,
          billingCycle: sub.billing_cycle,
          categoryName: sub.category_name || 'Tagihan',
          categoryColor: sub.category_color || '#1d5fbf',
        });
      }
    }

    return apiSuccess({
      year,
      month,
      totalIncome: totalMonthIncome,
      totalExpense: totalMonthExpense,
      days: daysMap,
      upcomingDues: upcomingDues.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
