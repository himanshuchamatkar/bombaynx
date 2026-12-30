import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { CustomerInquiry } from '@/lib/types';

const LOCAL_INQUIRIES_PATH = path.join(process.cwd(), 'data', 'customer-inquiries.json');

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await req.json()) as Partial<CustomerInquiry>;

  if (isSupabaseConfigured()) {
    const patch: Record<string, unknown> = {};
    if (body.is_sold !== undefined) patch.is_sold = Boolean(body.is_sold);
    const rows = await supabaseAdmin<CustomerInquiry[]>(`customer_inquiries?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }
    return NextResponse.json(rows[0]);
  }

  const all = fs.existsSync(LOCAL_INQUIRIES_PATH)
    ? (JSON.parse(fs.readFileSync(LOCAL_INQUIRIES_PATH, 'utf-8')) as CustomerInquiry[])
    : [];
  const idx = all.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
  }
  all[idx] = { ...all[idx], is_sold: Boolean(body.is_sold) };
  fs.writeFileSync(LOCAL_INQUIRIES_PATH, JSON.stringify(all, null, 2), 'utf-8');
  return NextResponse.json(all[idx]);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    await supabaseAdmin<void>(`customer_inquiries?id=eq.${id}`, { method: 'DELETE' });
    return new NextResponse(null, { status: 204 });
  }

  const all = fs.existsSync(LOCAL_INQUIRIES_PATH)
    ? (JSON.parse(fs.readFileSync(LOCAL_INQUIRIES_PATH, 'utf-8')) as CustomerInquiry[])
    : [];
  fs.writeFileSync(
    LOCAL_INQUIRIES_PATH,
    JSON.stringify(all.filter((r) => r.id !== id), null, 2),
    'utf-8'
  );
  return new NextResponse(null, { status: 204 });
}
