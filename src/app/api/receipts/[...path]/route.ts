import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { getSupabaseAdmin, RECEIPTS_BUCKET } from '@/lib/supabase-storage';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    await requireUser();
  } catch {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { path } = await params;
  const filePath = path.join('/');

  if (!filePath || filePath.includes('..')) {
    return new NextResponse('Not found', { status: 404 });
  }

  const { data, error } = await getSupabaseAdmin()
    .storage.from(RECEIPTS_BUCKET)
    .createSignedUrl(filePath, 60 * 10);

  if (error || !data) {
    return new NextResponse('Not found', { status: 404 });
  }

  return NextResponse.redirect(data.signedUrl);
}
