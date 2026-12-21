import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const RECEIPTS_BUCKET = 'receipts';

const globalForStorage = globalThis as unknown as {
  supabaseAdmin: SupabaseClient | undefined;
};

export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error('Supabase Storage belum dikonfigurasi (SUPABASE_SECRET_KEY).');
  }

  globalForStorage.supabaseAdmin ??= createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return globalForStorage.supabaseAdmin;
}
