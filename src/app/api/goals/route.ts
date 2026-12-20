import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const goalSchema = z.object({
  name: z.string().min(1, 'Nama impian / target tabungan wajib diisi'),
  targetAmount: z.number().positive('Target dana harus lebih dari 0'),
  currentAmount: z.number().min(0, 'Saldo saat ini tidak boleh negatif').default(0),
  deadline: z.string().min(1, 'Target tanggal batas wajib diisi'),
  icon: z.string().default('Target'),
});

interface GoalRow {
  id: string;
  name: string;
  target_amount: string | number;
  current_amount: string | number;
  deadline: Date;
  icon: string;
  status: 'in_progress' | 'completed' | 'abandoned';
}

export async function GET() {
  try {
    const user = await requireUser();

    const res = await query<GoalRow>(
      `SELECT id, name, target_amount, current_amount, deadline, icon, status
       FROM savings_goals
       WHERE user_id = $1
       ORDER BY deadline ASC`,
      [user.id]
    );

    const goals = res.rows;

    if (goals.length === 0) {
      return apiZeroState(
        [],
        'Belum ada target tabungan yang ditetapkan. Buat target pertama Anda untuk melacak impian finansial.'
      );
    }

    const now = new Date().getTime();

    const formatted = goals.map((g) => {
      const target = Number(g.target_amount);
      const current = Number(g.current_amount);
      const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
      const remaining = Math.max(0, target - current);

      const deadlineTime = new Date(g.deadline).getTime();
      const diffDays = Math.ceil((deadlineTime - now) / (1000 * 60 * 60 * 24));

      return {
        id: g.id,
        name: g.name,
        targetAmount: target,
        currentAmount: current,
        remainingAmount: remaining,
        percentage,
        deadline: new Date(g.deadline).toISOString().split('T')[0],
        daysRemaining: diffDays,
        icon: g.icon,
        status: g.status,
      };
    });

    const totalTarget = formatted.reduce((acc, g) => acc + g.targetAmount, 0);
    const totalCollected = formatted.reduce((acc, g) => acc + g.currentAmount, 0);

    return apiSuccess(formatted, {
      totalGoals: goals.length,
      totalTarget,
      totalCollected,
      overallProgress: totalTarget > 0 ? Math.round((totalCollected / totalTarget) * 100) : 0,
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
    const parsed = goalSchema.safeParse(body);

    if (!parsed.success) {
      return apiError('Data target tabungan tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const { name, targetAmount, currentAmount, deadline, icon } = parsed.data;
    const status = currentAmount >= targetAmount ? 'completed' : 'in_progress';

    const insertRes = await query<GoalRow>(
      `INSERT INTO savings_goals (user_id, name, target_amount, current_amount, deadline, icon, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, target_amount, current_amount, deadline, icon, status`,
      [user.id, name, targetAmount, currentAmount, new Date(deadline), icon, status]
    );

    const goal = insertRes.rows[0];

    return apiSuccess(
      {
        id: goal.id,
        name: goal.name,
        targetAmount: Number(goal.target_amount),
        currentAmount: Number(goal.current_amount),
        deadline: new Date(goal.deadline).toISOString().split('T')[0],
        status: goal.status,
      },
      undefined,
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
