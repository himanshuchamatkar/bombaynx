import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { CustomerInquiry } from '@/lib/types';

const LOCAL_INQUIRIES_PATH = path.join(process.cwd(), 'data', 'customer-inquiries.json');

function stripMissingColumn(payload: Record<string, unknown>, message: string): boolean {
  const match = message.match(/Could not find the '([^']+)' column/);
  if (match && match[1] in payload) {
    delete payload[match[1]];
    return true;
  }
  return false;
}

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

    if (body.is_sold !== undefined) {
      patch.is_sold = Boolean(body.is_sold);
      patch.sold_at = body.is_sold
        ? body.sold_at || new Date().toISOString()
        : null;
    } else if (body.sold_at !== undefined) {
      patch.sold_at = body.sold_at || null;
    }

    if (body.cost_price !== undefined) {
      patch.cost_price =
        body.cost_price === null ? null : Math.max(0, Number(body.cost_price));
    }
    if (body.sale_price !== undefined) {
      patch.sale_price =
        body.sale_price === null ? null : Math.max(0, Number(body.sale_price));
    }

    // Recompute profit snapshot if marking sold or editing prices
    if (body.is_sold || body.cost_price !== undefined || body.sale_price !== undefined) {
      try {
        const curRows = await supabaseAdmin<CustomerInquiry[]>(
          `customer_inquiries?id=eq.${id}`
        );
        const cur = curRows?.[0];
        if (cur) {
          let effCost =
            patch.cost_price !== undefined
              ? (patch.cost_price as number | null)
              : cur.cost_price ?? null;
          if (effCost === null && cur.article_id) {
            const artRows = await supabaseAdmin<{ cost_price?: number | null }[]>(
              `articles?id=eq.${cur.article_id}&select=cost_price`
            ).catch(() => []);
            const rc = artRows?.[0]?.cost_price;
            if (rc !== null && rc !== undefined && Number.isFinite(Number(rc))) {
              effCost = Number(rc);
              patch.cost_price = effCost;
            }
          }
          const effSale =
            patch.sale_price !== undefined
              ? (patch.sale_price as number | null)
              : cur.sale_price ??
                (cur.article_price != null
                  ? Math.round(
                      Number(cur.article_price) * (1 - Number(cur.discount_percent || 0) / 100)
                    )
                  : null);
          if (effSale !== null) patch.sale_price = effSale;
          if (effSale !== null && effCost !== null) {
            patch.profit = Math.round((effSale - effCost) * 100) / 100;
          }
        }
      } catch {
        // Ignore snapshot lookup failures
      }
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const rows = await supabaseAdmin<CustomerInquiry[]>(
          `customer_inquiries?id=eq.${id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(patch),
          }
        );
        if (!rows || rows.length === 0) {
          return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
        }
        return NextResponse.json(rows[0]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update inquiry';
        if (stripMissingColumn(patch, msg)) continue;
        return NextResponse.json({ error: msg }, { status: 500 });
      }
    }
    return NextResponse.json({ error: 'Failed to update inquiry' }, { status: 500 });
  }

  const all = fs.existsSync(LOCAL_INQUIRIES_PATH)
    ? (JSON.parse(fs.readFileSync(LOCAL_INQUIRIES_PATH, 'utf-8')) as CustomerInquiry[])
    : [];
  const idx = all.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
  }
  const cur = all[idx];
  const nextSold = body.is_sold !== undefined ? Boolean(body.is_sold) : cur.is_sold;
  const nextSoldAt =
    body.sold_at !== undefined
      ? body.sold_at
      : nextSold
      ? cur.sold_at || new Date().toISOString()
      : null;
  const nextCost = body.cost_price !== undefined ? body.cost_price : cur.cost_price ?? null;
  const nextSale =
    body.sale_price !== undefined
      ? body.sale_price
      : cur.sale_price ??
        (cur.article_price != null
          ? Math.round(Number(cur.article_price) * (1 - Number(cur.discount_percent || 0) / 100))
          : null);
  const nextProfit =
    nextSale !== null && nextCost !== null
      ? Math.round((Number(nextSale) - Number(nextCost)) * 100) / 100
      : null;

  all[idx] = {
    ...cur,
    is_sold: nextSold,
    sold_at: nextSoldAt,
    cost_price: nextCost,
    sale_price: nextSale,
    profit: nextProfit,
  };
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
