import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiZeroState, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const subscriptionSchema = z.object({
  serviceName: z.string().min(1, 'Nama langganan atau tagihan wajib diisi'),
  price: z.number().positive('Biaya harus lebih dari 0'),
  billingCycle: z.enum(['Monthly', 'Quarterly', 'Yearly']).default('Monthly'),
  nextBillingDate: z.string().min(1, 'Tanggal tagihan berikutnya wajib diisi'),
  reminderDaysBefore: z.number().int().min(0).default(2),
  accountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
});

interface SubscriptionJoinRow {
  id: string;
  service_name: string;
  price: string | number;
  billing_cycle: 'Monthly' | 'Quarterly' | 'Yearly';
  next_billing_date: Date;
  reminder_days_before: number;
  is_active: boolean;
  account_id: string | null;
  account_name: string | null;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
}

export async function GET() {
  try {
    const user = await requireUser();

    const sql = `
      SELECT 
        s.id, 
        s.service_name, 
        s.price, 
        s.billing_cycle, 
        s.next_billing_date, 
        s.reminder_days_before, 
        s.is_active,
        a.id AS account_id,
        a.name AS account_name,
        c.id AS category_id,
        c.name AS category_name,
        c.color AS category_color
      FROM subscriptions s
      LEFT JOIN accounts a ON s.account_id = a.id
      LEFT JOIN categories c ON s.category_id = c.id
      WHERE s.user_id = $1
      ORDER BY s.is_active DESC, s.next_billing_date ASC
    `;

    const res = await query<SubscriptionJoinRow>(sql, [user.id]);
    const subs = res.rows;

    if (subs.length === 0) {
      return apiZeroState(
        [],
        'Belum ada langganan atau tagihan berkala tercatat. Pantau pengeluaran berulang Anda seperti streaming atau tagihan internet.'
      );
    }

    const now = new Date().getTime();
    let totalMonthlyCommitted = 0;

    const formatted = subs.map((s) => {
      const price = Number(s.price);
      let monthlyEquivalent = price;
      if (s.billing_cycle === 'Yearly') monthlyEquivalent = price / 12;
      else if (s.billing_cycle === 'Quarterly') monthlyEquivalent = price / 3;

      if (s.is_active) {
        totalMonthlyCommitted += monthlyEquivalent;
      }

      const billingTime = new Date(s.next_billing_date).getTime();
      const daysUntilDue = Math.ceil((billingTime - now) / (1000 * 60 * 60 * 24));

      return {
        id: s.id,
        serviceName: s.service_name,
        price,
        monthlyEquivalent: Math.round(monthlyEquivalent),
        billingCycle: s.billing_cycle,
        nextBillingDate: new Date(s.next_billing_date).toISOString().split('T')[0],
        daysUntilDue,
        reminderDaysBefore: s.reminder_days_before,
        isActive: s.is_active,
        account: s.account_id ? { id: s.account_id, name: s.account_name! } : null,
        category: s.category_id ? { id: s.category_id, name: s.category_name!, color: s.category_color! } : null,
      };
    });

    return apiSuccess(formatted, {
      totalSubscriptions: subs.length,
      activeCount: subs.filter((s) => s.is_active).length,
      totalMonthlyCommitted: Math.round(totalMonthlyCommitted),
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
    const parsed = subscriptionSchema.safeParse(body);

    if (!parsed.success) {
      return apiError('Data langganan tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const {
      serviceName,
      price,
      billingCycle,
      nextBillingDate,
      reminderDaysBefore,
      accountId,
      categoryId,
    } = parsed.data;

    const insertRes = await query<{
      id: string;
      service_name: string;
      price: string | number;
      billing_cycle: string;
      next_billing_date: Date;
    }>(
      `INSERT INTO subscriptions (
        user_id, service_name, price, billing_cycle, next_billing_date, reminder_days_before, account_id, category_id, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
      RETURNING id, service_name, price, billing_cycle, next_billing_date`,
      [
        user.id,
        serviceName,
        price,
        billingCycle,
        new Date(nextBillingDate),
        reminderDaysBefore,
        accountId || null,
        categoryId || null,
      ]
    );

    const sub = insertRes.rows[0];

    return apiSuccess(
      {
        id: sub.id,
        serviceName: sub.service_name,
        price: Number(sub.price),
        billingCycle: sub.billing_cycle,
        nextBillingDate: new Date(sub.next_billing_date).toISOString().split('T')[0],
      },
      undefined,
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
