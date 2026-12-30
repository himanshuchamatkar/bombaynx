import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { CustomerInquiry } from '@/lib/types';

export const dynamic = 'force-dynamic';

const LOCAL_INQUIRIES_PATH = path.join(process.cwd(), 'data', 'customer-inquiries.json');

export async function GET(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (isSupabaseConfigured()) {
    try {
      const rows = await supabaseAdmin<CustomerInquiry[]>(
        'customer_inquiries?order=created_at.desc'
      );
      return NextResponse.json(rows || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('customer_inquiries') && msg.includes('schema cache')) {
        return NextResponse.json([]);
      }
      return NextResponse.json({ error: msg || 'Failed to load inquiries' }, { status: 500 });
    }
  }

  try {
    if (!fs.existsSync(LOCAL_INQUIRIES_PATH)) return NextResponse.json([]);
    const rows = JSON.parse(fs.readFileSync(LOCAL_INQUIRIES_PATH, 'utf-8')) as CustomerInquiry[];
    return NextResponse.json(rows);
  } catch {
    return NextResponse.json([]);
  }
}
