import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();

    const existingRes = await query(
      'SELECT id, service_name, price, billing_cycle, next_billing_date, reminder_days_before, is_active, account_id, category_id FROM subscriptions WHERE id = $1 AND user_id = $2',
      [id, user.id]
    );

    if (existingRes.rows.length === 0) {
      return apiError('Langganan tidak ditemukan', 'NOT_FOUND', 404);
    }

    const sub = existingRes.rows[0];

    const serviceName = body.serviceName ?? sub.service_name;
    const price = typeof body.price === 'number' ? body.price : sub.price;
    const billingCycle = body.billingCycle ?? sub.billing_cycle;
    const nextBillingDate = body.nextBillingDate ? new Date(body.nextBillingDate) : sub.next_billing_date;
    const reminderDaysBefore = typeof body.reminderDaysBefore === 'number' ? body.reminderDaysBefore : sub.reminder_days_before;
    const isActive = typeof body.isActive === 'boolean' ? body.isActive : sub.is_active;
    const accountId = body.accountId !== undefined ? body.accountId : sub.account_id;
    const categoryId = body.categoryId !== undefined ? body.categoryId : sub.category_id;

    const updateRes = await query<{
      id: string;
      service_name: string;
      price: string | number;
      is_active: boolean;
    }>(
      `UPDATE subscriptions
       SET service_name = $1, price = $2, billing_cycle = $3, next_billing_date = $4,
           reminder_days_before = $5, is_active = $6, account_id = $7, category_id = $8,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $9 AND user_id = $10
       RETURNING id, service_name, price, is_active`,
      [
        serviceName,
        price,
        billingCycle,
        nextBillingDate,
        reminderDaysBefore,
        isActive,
        accountId || null,
        categoryId || null,
        id,
        user.id,
      ]
    );

    const updated = updateRes.rows[0];

    return apiSuccess({
      id: updated.id,
      serviceName: updated.service_name,
      price: Number(updated.price),
      isActive: updated.is_active,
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

    const delRes = await query('DELETE FROM subscriptions WHERE id = $1 AND user_id = $2 RETURNING id', [id, user.id]);

    if (delRes.rows.length === 0) {
      return apiError('Langganan tidak ditemukan', 'NOT_FOUND', 404);
    }

    return apiSuccess({ message: 'Langganan berhasil dihapus.' });
  } catch (error) {
    return handleApiError(error);
  }
}
