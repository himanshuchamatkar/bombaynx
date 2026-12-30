import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { normalizeEmail, verifyOtpToken } from '@/lib/otp';
import { makeId } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { CustomerInquiry } from '@/lib/types';

export const dynamic = 'force-dynamic';

const LOCAL_INQUIRIES_PATH = path.join(process.cwd(), 'data', 'customer-inquiries.json');

function readLocalInquiries(): CustomerInquiry[] {
  try {
    if (!fs.existsSync(LOCAL_INQUIRIES_PATH)) return [];
    return JSON.parse(fs.readFileSync(LOCAL_INQUIRIES_PATH, 'utf-8')) as CustomerInquiry[];
  } catch {
    return [];
  }
}

function writeLocalInquiries(rows: CustomerInquiry[]) {
  fs.mkdirSync(path.dirname(LOCAL_INQUIRIES_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_INQUIRIES_PATH, JSON.stringify(rows, null, 2), 'utf-8');
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    otpToken?: string;
    otp?: string;
    email?: string;
    customerName?: string;
    address?: string;
    pincode?: string;
    articleId?: string;
    articleNumber?: string;
    articleTitle?: string;
    articlePrice?: number | null;
    size?: string;
  };

  const email = normalizeEmail(body.email || '');
  const customerName = (body.customerName || '').trim();
  const address = (body.address || '').trim();
  const pincode = (body.pincode || '').trim();
  const articleNumber = (body.articleNumber || '').trim();
  const articleTitle = (body.articleTitle || '').trim();
  const size = (body.size || '').trim() || null;
  const articlePrice =
    typeof body.articlePrice === 'number' && body.articlePrice > 0 ? body.articlePrice : null;

  const check = verifyOtpToken(body.otpToken || '', email, body.otp || '');
  if (!check.valid) {
    return NextResponse.json({ error: check.reason || 'Invalid OTP.' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    try {
      // Customer stays eligible for 10% first-order discount until they have a Sold/Delivered order
      const priorSold = await supabaseAdmin<{ id: string }[]>(
        `customer_inquiries?email=ilike.${encodeURIComponent(email)}&is_sold=eq.true&select=id`
      );
      const isNewCustomer = !priorSold || priorSold.length === 0;
      const discountPercent = isNewCustomer ? 10 : 0;

      const [saved] = await supabaseAdmin<CustomerInquiry[]>('customer_inquiries', {
        method: 'POST',
        body: JSON.stringify({
          article_id: body.articleId || null,
          article_number: articleNumber,
          article_title: articleTitle,
          article_price: articlePrice,
          size,
          customer_name: customerName,
          address,
          pincode,
          email,
          is_new_customer: isNewCustomer,
          discount_percent: discountPercent,
          is_sold: false,
        }),
      });

      return NextResponse.json(
        {
          ok: true,
          inquiry: saved,
          isNewCustomer,
          discountPercent,
          previousCount: priorSold?.length ?? 0,
        },
        { status: 201 }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Database error';
      console.error('Supabase customer_inquiries insert failed:', msg);
      return NextResponse.json(
        {
          error:
            msg.includes('customer_inquiries') && msg.includes('schema cache')
              ? 'Customer inquiries table is not created in Supabase yet. Please run the SQL snippet from schema.sql.'
              : `Could not save inquiry: ${msg}`,
        },
        { status: 500 }
      );
    }
  }

  const all = readLocalInquiries();
  const prevSoldCount = all.filter((r) => normalizeEmail(r.email) === email && r.is_sold).length;
  const isNewCustomer = prevSoldCount === 0;
  const discountPercent = isNewCustomer ? 10 : 0;
  const saved: CustomerInquiry = {
    id: makeId('inq'),
    article_id: body.articleId || null,
    article_number: articleNumber,
    article_title: articleTitle,
    article_price: articlePrice,
    size,
    customer_name: customerName,
    address,
    pincode,
    email,
    is_new_customer: isNewCustomer,
    discount_percent: discountPercent,
    is_sold: false,
    created_at: new Date().toISOString(),
  };
  all.unshift(saved);
  writeLocalInquiries(all);

  return NextResponse.json(
    {
      ok: true,
      inquiry: saved,
      isNewCustomer,
      discountPercent,
      previousCount: prevSoldCount,
    },
    { status: 201 }
  );
}
