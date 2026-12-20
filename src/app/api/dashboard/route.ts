import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, handleApiError } from '@/lib/api-response';

interface AccountSummaryRow {
  id: string;
  name: string;
  type: string;
  current_balance: string | number;
  color: string;
}

interface TxSummaryRow {
  amount: string | number;
  type: string;
  category_name: string | null;
  category_color: string | null;
}

interface RecentTxRow {
  id: string;
  description: string;
  type: string;
  amount: string | number;
  date: Date;
  payment_method: string;
  category_name: string | null;
  category_color: string | null;
  account_name: string;
}

interface SubSummaryRow {
  id: string;
  service_name: string;
  price: string | number;
  next_billing_date: Date;
  billing_cycle: string;
  category_name: string | null;
  account_name: string | null;
}

export async function GET() {
  try {
    const user = await requireUser();

    // Check account count and total transactions
    const [accountsRes, txCountRes] = await Promise.all([
      query<AccountSummaryRow>(
        `SELECT id, name, type, current_balance, color
         FROM accounts
         WHERE user_id = $1 AND is_archived = FALSE
         ORDER BY current_balance DESC`,
        [user.id]
      ),
      query<{ count: string }>(
        'SELECT count(*)::text as count FROM transactions WHERE user_id = $1',
        [user.id]
      ),
    ]);

    const accounts = accountsRes.rows;
    const totalTxCount = parseInt(txCountRes.rows[0]?.count || '0', 10);

    // Zero-state condition
    if (accounts.length === 0 && totalTxCount === 0) {
      return apiZeroState(
        {
          kpis: {
            totalBalance: 0,
            incomeThisMonth: 0,
            expenseThisMonth: 0,
            netSavings: 0,
            savingsRate: 0,
            monthlyBudget: 0,
            budgetSpent: 0,
            budgetUtilization: 0,
            comparison: {
              incomeChangePercent: 0,
              expenseChangePercent: 0,
            },
          },
          accounts: [],
          recentTransactions: [],
          categoryBreakdown: [],
          cashflowTrend: [],
          upcomingBills: [],
        },
        'Belum ada transaksi atau rekening tercatat. Mulai dengan membuat rekening atau seed data demo.'
      );
    }

    // Date boundaries for current month
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    // Queries in parallel
    const [
      currentMonthTxRes,
      lastMonthTxRes,
      recentTxRes,
      budgetsRes,
      subscriptionsRes,
      sixMonthsTxRes,
    ] = await Promise.all([
      query<TxSummaryRow>(
        `SELECT t.amount, t.type, c.name AS category_name, c.color AS category_color
         FROM transactions t
         LEFT JOIN categories c ON t.category_id = c.id
         WHERE t.user_id = $1 AND t.date >= $2 AND t.date <= $3`,
        [user.id, startOfCurrentMonth, endOfCurrentMonth]
      ),
      query<{ amount: string | number; type: string }>(
        `SELECT amount, type
         FROM transactions
         WHERE user_id = $1 AND date >= $2 AND date <= $3`,
        [user.id, startOfLastMonth, endOfLastMonth]
      ),
      query<RecentTxRow>(
        `SELECT 
          t.id, t.description, t.type, t.amount, t.date, t.payment_method,
          c.name AS category_name, c.color AS category_color,
          a.name AS account_name
         FROM transactions t
         LEFT JOIN categories c ON t.category_id = c.id
         JOIN accounts a ON t.account_id = a.id
         WHERE t.user_id = $1
         ORDER BY t.date DESC
         LIMIT 6`,
        [user.id]
      ),
      query<{ monthly_limit: string | number }>(
        'SELECT monthly_limit FROM budgets WHERE user_id = $1 AND month = $2',
        [user.id, currentMonthKey]
      ),
      query<SubSummaryRow>(
        `SELECT 
          s.id, s.service_name, s.price, s.next_billing_date, s.billing_cycle,
          c.name AS category_name, a.name AS account_name
         FROM subscriptions s
         LEFT JOIN categories c ON s.category_id = c.id
         LEFT JOIN accounts a ON s.account_id = a.id
         WHERE s.user_id = $1 AND s.is_active = TRUE
         ORDER BY s.next_billing_date ASC
         LIMIT 5`,
        [user.id]
      ),
      query<{ date: Date; type: string; amount: string | number }>(
        `SELECT date, type, amount
         FROM transactions
         WHERE user_id = $1 AND date >= $2`,
        [user.id, sixMonthsAgo]
      ),
    ]);

    const currentMonthTx = currentMonthTxRes.rows;
    const lastMonthTx = lastMonthTxRes.rows;
    const recentTx = recentTxRes.rows;
    const budgets = budgetsRes.rows;
    const subscriptions = subscriptionsRes.rows;
    const sixMonthsTx = sixMonthsTxRes.rows;

    // KPI Calculations
    const totalBalance = accounts.reduce((acc, a) => acc + Number(a.current_balance), 0);

    const incomeThisMonth = currentMonthTx
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const expenseThisMonth = currentMonthTx
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const netSavings = incomeThisMonth - expenseThisMonth;
    const savingsRate = incomeThisMonth > 0 ? Math.round((netSavings / incomeThisMonth) * 100) : 0;

    const totalMonthlyBudget = budgets.reduce((acc, b) => acc + Number(b.monthly_limit), 0);
    const budgetUtilization =
      totalMonthlyBudget > 0 ? Math.round((expenseThisMonth / totalMonthlyBudget) * 100) : 0;

    // Previous month comparison
    const incomeLastMonth = lastMonthTx
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const expenseLastMonth = lastMonthTx
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const incomeChangePercent =
      incomeLastMonth > 0
        ? Math.round(((incomeThisMonth - incomeLastMonth) / incomeLastMonth) * 100)
        : 0;

    const expenseChangePercent =
      expenseLastMonth > 0
        ? Math.round(((expenseThisMonth - expenseLastMonth) / expenseLastMonth) * 100)
        : 0;

    // Category breakdown for expenses
    const categoryMap = new Map<string, { name: string; amount: number; color: string }>();
    for (const tx of currentMonthTx.filter((t) => t.type === 'expense')) {
      const name = tx.category_name || 'Lainnya';
      const color = tx.category_color || '#64748b';
      const prev = categoryMap.get(name) || { name, amount: 0, color };
      prev.amount += Number(tx.amount);
      categoryMap.set(name, prev);
    }

    const categoryBreakdown = Array.from(categoryMap.values())
      .map((item) => ({
        ...item,
        percentage:
          expenseThisMonth > 0 ? Math.round((item.amount / expenseThisMonth) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Cashflow trend for the past 6 months
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const trendMonths: { label: string; year: number; month: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      trendMonths.push({
        label: `${monthNames[d.getMonth()]} ${d.getFullYear().toString().substring(2)}`,
        year: d.getFullYear(),
        month: d.getMonth(),
      });
    }

    const cashflowTrend = trendMonths.map((m) => {
      const txsInMonth = sixMonthsTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === m.year && d.getMonth() === m.month;
      });

      const income = txsInMonth
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0);

      const expense = txsInMonth
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0);

      return {
        month: m.label,
        pemasukan: income,
        pengeluaran: expense,
        net: income - expense,
      };
    });

    // Upcoming subscriptions / bills
    const upcomingBills = subscriptions.map((sub) => ({
      id: sub.id,
      name: sub.service_name,
      amount: Number(sub.price),
      dueDate: new Date(sub.next_billing_date).toISOString().split('T')[0],
      category: sub.category_name || 'Tagihan',
      account: sub.account_name || 'Utama',
      cycle: sub.billing_cycle,
    }));

    return apiSuccess(
      {
        kpis: {
          totalBalance,
          incomeThisMonth,
          expenseThisMonth,
          netSavings,
          savingsRate,
          monthlyBudget: totalMonthlyBudget,
          budgetSpent: expenseThisMonth,
          budgetUtilization,
          comparison: {
            incomeChangePercent,
            expenseChangePercent,
          },
        },
        accounts: accounts.map((a) => ({
          id: a.id,
          name: a.name,
          type: a.type,
          balance: Number(a.current_balance),
          color: a.color,
        })),
        recentTransactions: recentTx.map((t) => ({
          id: t.id,
          description: t.description,
          type: t.type,
          amount: Number(t.amount),
          date: new Date(t.date).toISOString(),
          category: t.category_name || 'Lainnya',
          categoryColor: t.category_color || '#64748b',
          account: t.account_name || 'Utama',
          paymentMethod: t.payment_method,
        })),
        categoryBreakdown,
        cashflowTrend,
        upcomingBills,
      },
      { isZeroState: false }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
