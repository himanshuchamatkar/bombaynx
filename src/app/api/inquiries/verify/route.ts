import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import {
  createVerifiedEmailToken,
  normalizeEmail,
  verifyEmailSessionToken,
  verifyOtpToken,
} from '@/lib/otp';
import { makeId, readLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { CustomerInquiry, ShopSettings } from '@/lib/types';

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
    verifiedEmailToken?: string;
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

  if (!customerName || !address || !pincode || !email) {
    return NextResponse.json(
      { error: 'Name, address, PIN code, and email ID are required.' },
      { status: 400 }
    );
  }

  // Allow reusing a valid 10-minute verified email token OR a fresh 6-digit OTP
  let verifiedEmailToken = '';
  let verifiedExpiresAt = 0;

  if (body.verifiedEmailToken) {
    const reuseCheck = verifyEmailSessionToken(body.verifiedEmailToken, email);
    if (!reuseCheck.valid) {
      return NextResponse.json(
        { error: reuseCheck.reason || 'Verification expired.', requiresOtp: true },
        { status: 401 }
      );
    }
    verifiedEmailToken = body.verifiedEmailToken;
    verifiedExpiresAt = reuseCheck.expiresAt!;
  } else {
    const check = verifyOtpToken(body.otpToken || '', email, body.otp || '');
    if (!check.valid) {
      return NextResponse.json({ error: check.reason || 'Invalid OTP.' }, { status: 400 });
    }
    const issued = createVerifiedEmailToken(email);
    verifiedEmailToken = issued.token;
    verifiedExpiresAt = issued.expiresAt;
  }

  if (isSupabaseConfigured()) {
    try {
      // Read live first-order discount config from shop_settings
      let discountEnabled = true;
      let configuredPct = 10;
      try {
        const sRows = await supabaseAdmin<ShopSettings[]>('shop_settings?id=eq.1');
        const s = sRows?.[0];
        if (s && s.first_order_discount_enabled !== undefined) {
          discountEnabled = Boolean(s.first_order_discount_enabled);
        }
        if (s && typeof s.first_order_discount_percent === 'number') {
          configuredPct = Math.min(100, Math.max(0, Math.round(s.first_order_discount_percent)));
        }
      } catch {
        // Fallback to defaults if columns aren't added yet
      }

      // Customer stays eligible until they have a Sold/Delivered order
      const priorSold = await supabaseAdmin<{ id: string }[]>(
        `customer_inquiries?email=ilike.${encodeURIComponent(email)}&is_sold=eq.true&select=id`
      );
      const isNewCustomer = !priorSold || priorSold.length === 0;
      const discountPercent = isNewCustomer && discountEnabled ? configuredPct : 0;

      // Snapshot article actual/cost price & final sale price for accurate profit reporting
      let costPrice: number | null = null;
      if (body.articleId) {
        try {
          const artRows = await supabaseAdmin<{ cost_price?: number | null }[]>(
            `articles?id=eq.${body.articleId}&select=cost_price`
          );
          const rawCost = artRows?.[0]?.cost_price;
          if (rawCost !== null && rawCost !== undefined && Number.isFinite(Number(rawCost))) {
            costPrice = Number(rawCost);
          }
        } catch {
          // Ignore if cost_price column not created yet
        }
      }
      const salePrice =
        articlePrice !== null
          ? Math.round(articlePrice * (1 - discountPercent / 100))
          : null;
      const profit =
        salePrice !== null && costPrice !== null
          ? Math.round((salePrice - costPrice) * 100) / 100
          : null;

      const payload: Record<string, unknown> = {
        article_id: body.articleId || null,
        article_number: articleNumber,
        article_title: articleTitle,
        article_price: articlePrice,
        cost_price: costPrice,
        sale_price: salePrice,
        profit,
        size,
        customer_name: customerName,
        address,
        pincode,
        email,
        is_new_customer: isNewCustomer,
        discount_percent: discountPercent,
        is_sold: false,
        sold_at: null,
      };

      let savedRows: CustomerInquiry[] = [];
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          savedRows = await supabaseAdmin<CustomerInquiry[]>('customer_inquiries', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          break;
        } catch (innerErr) {
          const m = innerErr instanceof Error ? innerErr.message : '';
          const col = m.match(/Could not find the '([^']+)' column/);
          if (col && col[1] in payload) {
            delete payload[col[1]];
            continue;
          }
          throw innerErr;
        }
      }
      const saved = savedRows[0];

      return NextResponse.json(
        {
          ok: true,
          inquiry: saved,
          isNewCustomer,
          discountPercent,
          previousCount: priorSold?.length ?? 0,
          verifiedEmailToken,
          verifiedExpiresAt,
          verifiedEmail: email,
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
  const localSettings = readLocalDb().shop_settings;
  const discountEnabled = localSettings.first_order_discount_enabled ?? true;
  const configuredPct = Math.min(
    100,
    Math.max(0, Math.round(localSettings.first_order_discount_percent ?? 10))
  );
  const discountPercent = isNewCustomer && discountEnabled ? configuredPct : 0;
  const localArt = readLocalDb().articles.find(
    (a) =>
      (body.articleId && a.id === body.articleId) ||
      a.article_number.toUpperCase() === articleNumber.toUpperCase()
  );
  const costPrice =
    typeof localArt?.cost_price === 'number' && Number.isFinite(localArt.cost_price)
      ? localArt.cost_price
      : null;
  const salePrice =
    articlePrice !== null
      ? Math.round(articlePrice * (1 - discountPercent / 100))
      : null;
  const profit =
    salePrice !== null && costPrice !== null
      ? Math.round((salePrice - costPrice) * 100) / 100
      : null;

  const saved: CustomerInquiry = {
    id: makeId('inq'),
    article_id: body.articleId || null,
    article_number: articleNumber,
    article_title: articleTitle,
    article_price: articlePrice,
    cost_price: costPrice,
    sale_price: salePrice,
    profit,
    size,
    customer_name: customerName,
    address,
    pincode,
    email,
    is_new_customer: isNewCustomer,
    discount_percent: discountPercent,
    is_sold: false,
    sold_at: null,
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
      verifiedEmailToken,
      verifiedExpiresAt,
      verifiedEmail: email,
    },
    { status: 201 }
  );
}
