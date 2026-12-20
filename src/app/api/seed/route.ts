import { NextRequest } from 'next/server';
import { query, withTransaction } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, handleApiError } from '@/lib/api-response';

export async function GET() {
  try {
    const user = await requireUser();

    const [
      accountCountRes,
      transactionCountRes,
      categoryCountRes,
      budgetCountRes,
      goalCountRes,
      subscriptionCountRes,
    ] = await Promise.all([
      query<{ count: string }>('SELECT count(*)::text as count FROM accounts WHERE user_id = $1', [user.id]),
      query<{ count: string }>('SELECT count(*)::text as count FROM transactions WHERE user_id = $1', [user.id]),
      query<{ count: string }>('SELECT count(*)::text as count FROM categories WHERE user_id = $1 OR is_system = TRUE', [user.id]),
      query<{ count: string }>('SELECT count(*)::text as count FROM budgets WHERE user_id = $1', [user.id]),
      query<{ count: string }>('SELECT count(*)::text as count FROM savings_goals WHERE user_id = $1', [user.id]),
      query<{ count: string }>('SELECT count(*)::text as count FROM subscriptions WHERE user_id = $1', [user.id]),
    ]);

    const accountCount = parseInt(accountCountRes.rows[0]?.count || '0', 10);
    const transactionCount = parseInt(transactionCountRes.rows[0]?.count || '0', 10);
    const categoryCount = parseInt(categoryCountRes.rows[0]?.count || '0', 10);
    const budgetCount = parseInt(budgetCountRes.rows[0]?.count || '0', 10);
    const goalCount = parseInt(goalCountRes.rows[0]?.count || '0', 10);
    const subscriptionCount = parseInt(subscriptionCountRes.rows[0]?.count || '0', 10);

    const isZeroState = accountCount === 0 && transactionCount === 0;

    return apiSuccess({
      userId: user.id,
      isZeroState,
      counts: {
        accounts: accountCount,
        transactions: transactionCount,
        categories: categoryCount,
        budgets: budgetCount,
        goals: goalCount,
        subscriptions: subscriptionCount,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const withSample = url.searchParams.get('sample') === 'true';

    // 1. Seed Categories if not exist
    const defaultCategories = [
      { name: 'Gaji', type: 'income', color: '#0f766e', icon: 'Briefcase' },
      { name: 'Freelance', type: 'income', color: '#0284c7', icon: 'Laptop' },
      { name: 'Investasi & Dividen', type: 'income', color: '#0369a1', icon: 'TrendingUp' },
      { name: 'Bonus & Hadiah', type: 'income', color: '#1e40af', icon: 'Gift' },
      { name: 'Makan & Minum', type: 'expense', color: '#dc2626', icon: 'Utensils' },
      { name: 'Transportasi', type: 'expense', color: '#ea580c', icon: 'Car' },
      { name: 'Belanja Bulanan', type: 'expense', color: '#d97706', icon: 'ShoppingBag' },
      { name: 'Tagihan & Utilitas', type: 'expense', color: '#1d5fbf', icon: 'FileText' },
      { name: 'Hiburan & Rekreasi', type: 'expense', color: '#be185d', icon: 'Film' },
      { name: 'Kesehatan', type: 'expense', color: '#0f766e', icon: 'HeartPulse' },
      { name: 'Pendidikan', type: 'expense', color: '#047857', icon: 'GraduationCap' },
      { name: 'Lainnya', type: 'expense', color: '#475569', icon: 'MoreHorizontal' },
    ];

    for (const cat of defaultCategories) {
      await query(
        `INSERT INTO categories (user_id, name, type, color, icon, is_system)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         ON CONFLICT (user_id, name, type) DO UPDATE
         SET color = EXCLUDED.color, icon = EXCLUDED.icon`,
        [user.id, cat.name, cat.type, cat.color, cat.icon]
      );
    }

    // 2. Default Accounts
    const defaultAccounts = [
      { name: 'BCA Utama', type: 'Bank', balance: withSample ? 28450000 : 0, color: '#1d5fbf' },
      { name: 'Mandiri Tabungan', type: 'Bank', balance: withSample ? 14200000 : 0, color: '#0284c7' },
      { name: 'GoPay & QRIS', type: 'E-Wallet', balance: withSample ? 1850000 : 0, color: '#0f766e' },
      { name: 'Dompet Tunai', type: 'Cash', balance: withSample ? 950000 : 0, color: '#d97706' },
    ];

    const accountMap = new Map<string, string>();
    for (const acc of defaultAccounts) {
      const res = await query<{ id: string }>(
        `INSERT INTO accounts (user_id, name, type, initial_balance, current_balance, color)
         VALUES ($1, $2, $3, $4, $4, $5)
         ON CONFLICT (user_id, name) DO UPDATE
         SET current_balance = EXCLUDED.current_balance
         RETURNING id`,
        [user.id, acc.name, acc.type, acc.balance, acc.color]
      );
      accountMap.set(acc.name, res.rows[0].id);
    }

    // If sample requested, seed transactions, budgets, goals, subscriptions
    if (withSample) {
      const categoriesRes = await query<{ id: string; name: string }>(
        'SELECT id, name FROM categories WHERE user_id = $1 OR is_system = TRUE',
        [user.id]
      );
      const catMap = new Map(categoriesRes.rows.map((c) => [c.name, c.id]));

      const bcaId = accountMap.get('BCA Utama')!;
      const gopayId = accountMap.get('GoPay & QRIS')!;
      const cashId = accountMap.get('Dompet Tunai')!;

      // Clear old sample transactions to prevent duplicate bloat
      await query('DELETE FROM transactions WHERE user_id = $1', [user.id]);

      const sampleTx = [
        {
          accountId: bcaId,
          categoryId: catMap.get('Gaji'),
          type: 'income',
          amount: 25000000,
          description: 'Gaji Bulanan PT Teknologi Indonesia',
          paymentMethod: 'Transfer Bank',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          notes: 'Payroll rutin awal bulan',
        },
        {
          accountId: bcaId,
          categoryId: catMap.get('Freelance'),
          type: 'income',
          amount: 6500000,
          description: 'Desain UI/UX Web Dashboard',
          paymentMethod: 'Transfer Bank',
          date: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
          notes: 'Proyek freelance Klien Singapore',
        },
        {
          accountId: gopayId,
          categoryId: catMap.get('Makan & Minum'),
          type: 'expense',
          amount: 85000,
          description: 'Kopi Kenangan & Sarapan Roti',
          paymentMethod: 'QRIS',
          date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
          notes: 'Meeting pagi santai',
        },
        {
          accountId: bcaId,
          categoryId: catMap.get('Belanja Bulanan'),
          type: 'expense',
          amount: 1450000,
          description: 'Belanja Sayur & Buah Supermarket',
          paymentMethod: 'Debit Card',
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          notes: 'Stok logistik dapur rumah',
        },
        {
          accountId: gopayId,
          categoryId: catMap.get('Transportasi'),
          type: 'expense',
          amount: 45000,
          description: 'GoCar ke Stasiun MRT',
          paymentMethod: 'E-Wallet',
          date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
          notes: 'Perjalanan dinas ke kantor pusat',
        },
        {
          accountId: bcaId,
          categoryId: catMap.get('Tagihan & Utilitas'),
          type: 'expense',
          amount: 850000,
          description: 'Tagihan Listrik PLN & IndiHome Fiber',
          paymentMethod: 'Transfer Bank',
          date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          notes: 'Tagihan utilitas rumah bulan ini',
        },
        {
          accountId: cashId,
          categoryId: catMap.get('Makan & Minum'),
          type: 'expense',
          amount: 35000,
          description: 'Makan Siang Soto Betawi',
          paymentMethod: 'Tunai',
          date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          notes: 'Makan siang bersama rekan kerja',
        },
      ];

      for (const tx of sampleTx) {
        await query(
          `INSERT INTO transactions (
            user_id, account_id, category_id, type, amount, description, payment_method, date, notes, status
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'completed')`,
          [
            user.id,
            tx.accountId,
            tx.categoryId || null,
            tx.type,
            tx.amount,
            tx.description,
            tx.paymentMethod,
            tx.date,
            tx.notes,
          ]
        );
      }

      // Budgets
      const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM
      const sampleBudgets = [
        { categoryName: 'Makan & Minum', limit: 3500000 },
        { categoryName: 'Transportasi', limit: 1200000 },
        { categoryName: 'Belanja Bulanan', limit: 2500000 },
        { categoryName: 'Tagihan & Utilitas', limit: 1500000 },
        { categoryName: 'Hiburan & Rekreasi', limit: 1000000 },
      ];

      for (const b of sampleBudgets) {
        const catId = catMap.get(b.categoryName);
        if (catId) {
          await query(
            `INSERT INTO budgets (user_id, category_id, monthly_limit, month)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (user_id, category_id, month) DO UPDATE
             SET monthly_limit = EXCLUDED.monthly_limit`,
            [user.id, catId, b.limit, currentMonth]
          );
        }
      }

      // Savings Goals
      await query('DELETE FROM savings_goals WHERE user_id = $1', [user.id]);
      const goals = [
        {
          name: 'Dana Darurat 6 Bulan',
          targetAmount: 50000000,
          currentAmount: 32500000,
          deadline: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
          icon: 'Shield',
        },
        {
          name: 'Liburan Akhir Tahun Jepang',
          targetAmount: 25000000,
          currentAmount: 18000000,
          deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
          icon: 'Plane',
        },
        {
          name: 'DP Rumah Impian',
          targetAmount: 120000000,
          currentAmount: 45000000,
          deadline: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          icon: 'Home',
        },
      ];

      for (const g of goals) {
        await query(
          `INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline, icon, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'in_progress')`,
          [user.id, g.name, g.targetAmount, g.currentAmount, g.deadline, g.icon]
        );
      }

      // Subscriptions
      await query('DELETE FROM subscriptions WHERE user_id = $1', [user.id]);
      const subs = [
        {
          accountId: bcaId,
          categoryId: catMap.get('Hiburan & Rekreasi'),
          serviceName: 'Netflix Premium 4K',
          price: 186000,
          billingCycle: 'Monthly',
          nextBillingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          reminderDaysBefore: 3,
        },
        {
          accountId: gopayId,
          categoryId: catMap.get('Hiburan & Rekreasi'),
          serviceName: 'Spotify Family Plan',
          price: 86900,
          billingCycle: 'Monthly',
          nextBillingDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
          reminderDaysBefore: 2,
        },
        {
          accountId: bcaId,
          categoryId: catMap.get('Tagihan & Utilitas'),
          serviceName: 'Google One 2TB Storage',
          price: 430000,
          billingCycle: 'Yearly',
          nextBillingDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
          reminderDaysBefore: 7,
        },
      ];

      for (const s of subs) {
        await query(
          `INSERT INTO subscriptions (
            user_id, account_id, category_id, service_name, price, billing_cycle, next_billing_date, reminder_days_before, is_active
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)`,
          [
            user.id,
            s.accountId,
            s.categoryId || null,
            s.serviceName,
            s.price,
            s.billingCycle,
            s.nextBillingDate,
            s.reminderDaysBefore,
          ]
        );
      }
    }

    return apiSuccess({
      message: withSample
        ? 'Database berhasil di-seed dengan data sampel lengkap!'
        : 'Database berhasil diinisialisasi dengan kategori dan rekening default.',
      mode: withSample ? 'sample_full' : 'minimal_init',
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();

    // Reset database to pure zero state atomically
    await withTransaction(async (client) => {
      await client.query('DELETE FROM transactions WHERE user_id = $1', [user.id]);
      await client.query('DELETE FROM budgets WHERE user_id = $1', [user.id]);
      await client.query('DELETE FROM savings_goals WHERE user_id = $1', [user.id]);
      await client.query('DELETE FROM subscriptions WHERE user_id = $1', [user.id]);
      await client.query('DELETE FROM accounts WHERE user_id = $1', [user.id]);
    });

    return apiSuccess({
      message: 'Database telah direset ke Zero-State murni (0 akun, 0 transaksi).',
      isZeroState: true,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
