import { query } from '@/lib/db';
import { apiSuccess, handleApiError } from '@/lib/api-response';

export async function GET() {
  const startTime = Date.now();
  try {
    // Ping PostgreSQL directly
    await query('SELECT 1 as ping');
    const latencyMs = Date.now() - startTime;

    const [accountRes, transactionRes, categoryRes] = await Promise.all([
      query<{ count: string }>('SELECT count(*)::text as count FROM accounts'),
      query<{ count: string }>('SELECT count(*)::text as count FROM transactions'),
      query<{ count: string }>('SELECT count(*)::text as count FROM categories'),
    ]);

    const accountCount = parseInt(accountRes.rows[0]?.count || '0', 10);
    const transactionCount = parseInt(transactionRes.rows[0]?.count || '0', 10);
    const categoryCount = parseInt(categoryRes.rows[0]?.count || '0', 10);

    const isZeroState = accountCount === 0 && transactionCount === 0;

    return apiSuccess({
      status: 'healthy',
      database: 'PostgreSQL (Native Driver)',
      latencyMs,
      stats: {
        accounts: accountCount,
        transactions: transactionCount,
        categories: categoryCount,
      },
      isZeroState,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
