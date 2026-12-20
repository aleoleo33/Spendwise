import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-response';
import { z } from 'zod';

const categorySchema = z.object({
  name: z.string().min(1, 'Nama kategori wajib diisi'),
  type: z.enum(['income', 'expense']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#64748b'),
  icon: z.string().default('Tag'),
});

interface CategoryRow {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
  icon: string;
  is_system: boolean;
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const typeParam = url.searchParams.get('type');
    if (typeParam !== null && typeParam !== '' && typeParam !== 'income' && typeParam !== 'expense') {
      return apiError('Parameter tipe tidak valid', 'VALIDATION_ERROR', 400);
    }
    const type = typeParam === 'income' || typeParam === 'expense' ? typeParam : null;

    let sql = `
      SELECT id, name, type, color, icon, is_system
      FROM categories
      WHERE (user_id = $1 OR is_system = TRUE)
    `;
    const params: (string | boolean)[] = [user.id];

    if (type) {
      sql += ` AND type = $2`;
      params.push(type);
    }

    sql += ` ORDER BY is_system DESC, name ASC`;

    const res = await query<CategoryRow>(sql, params);

    return apiSuccess(
      res.rows.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        color: c.color,
        icon: c.icon,
        isSystem: c.is_system,
      }))
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);

    if (!parsed.success) {
      return apiError('Data kategori tidak valid', 'VALIDATION_ERROR', 400, parsed.error.format());
    }

    const { name, type, color, icon } = parsed.data;

    // Check unique constraint per user & type
    const existing = await query(
      'SELECT id FROM categories WHERE user_id = $1 AND LOWER(name) = LOWER($2) AND type = $3 LIMIT 1',
      [user.id, name, type]
    );

    if (existing.rows.length > 0) {
      return apiError(`Kategori "${name}" untuk jenis ${type} sudah ada`, 'CONFLICT', 409);
    }

    const insertRes = await query<CategoryRow>(
      `INSERT INTO categories (user_id, name, type, color, icon, is_system)
       VALUES ($1, $2, $3, $4, $5, FALSE)
       RETURNING id, name, type, color, icon, is_system`,
      [user.id, name, type, color, icon]
    );

    const cat = insertRes.rows[0];

    return apiSuccess(
      {
        id: cat.id,
        name: cat.name,
        type: cat.type,
        color: cat.color,
        icon: cat.icon,
      },
      undefined,
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
