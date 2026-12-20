import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';

interface GoalRow {
  id: string;
  name: string;
  target_amount: string | number;
  current_amount: string | number;
  deadline: Date;
  icon: string;
  status: 'in_progress' | 'completed' | 'abandoned';
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const res = await query<GoalRow>(
      `SELECT id, name, target_amount, current_amount, deadline, icon, status
       FROM savings_goals
       WHERE id = $1 AND user_id = $2
       LIMIT 1`,
      [id, user.id]
    );

    if (res.rows.length === 0) {
      return apiError('Target tabungan tidak ditemukan', 'NOT_FOUND', 404);
    }

    const goal = res.rows[0];
    const target = Number(goal.target_amount);
    const current = Number(goal.current_amount);

    return apiSuccess({
      id: goal.id,
      name: goal.name,
      targetAmount: target,
      currentAmount: current,
      remainingAmount: Math.max(0, target - current),
      percentage: target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0,
      deadline: new Date(goal.deadline).toISOString().split('T')[0],
      status: goal.status,
      icon: goal.icon,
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

    const existingRes = await query<GoalRow>(
      `SELECT id, name, target_amount, current_amount, deadline, icon, status
       FROM savings_goals
       WHERE id = $1 AND user_id = $2
       LIMIT 1`,
      [id, user.id]
    );

    if (existingRes.rows.length === 0) {
      return apiError('Target tabungan tidak ditemukan', 'NOT_FOUND', 404);
    }

    const goal = existingRes.rows[0];

    let newCurrentAmount = Number(goal.current_amount);
    if (typeof body.addAmount === 'number') {
      newCurrentAmount += body.addAmount;
    } else if (typeof body.currentAmount === 'number') {
      newCurrentAmount = body.currentAmount;
    }

    const targetAmount = typeof body.targetAmount === 'number' ? body.targetAmount : Number(goal.target_amount);
    const status = newCurrentAmount >= targetAmount ? 'completed' : (body.status || goal.status);
    const name = body.name || goal.name;
    const deadline = body.deadline ? new Date(body.deadline) : goal.deadline;
    const icon = body.icon || goal.icon;

    const updateRes = await query<GoalRow>(
      `UPDATE savings_goals
       SET name = $1, target_amount = $2, current_amount = $3, deadline = $4, icon = $5, status = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING id, name, target_amount, current_amount, status`,
      [name, targetAmount, newCurrentAmount, deadline, icon, status, id, user.id]
    );

    const updated = updateRes.rows[0];

    return apiSuccess({
      id: updated.id,
      name: updated.name,
      targetAmount: Number(updated.target_amount),
      currentAmount: Number(updated.current_amount),
      status: updated.status,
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

    const delRes = await query('DELETE FROM savings_goals WHERE id = $1 AND user_id = $2 RETURNING id', [id, user.id]);

    if (delRes.rows.length === 0) {
      return apiError('Target tabungan tidak ditemukan', 'NOT_FOUND', 404);
    }

    return apiSuccess({ message: 'Target tabungan berhasil dihapus.' });
  } catch (error) {
    return handleApiError(error);
  }
}
