import type { Article, CustomerInquiry } from './types';

export type ReportPeriod = 'this_month' | 'last_month' | 'this_year' | 'all_time';

export const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export interface EnrichedInquiry extends CustomerInquiry {
  effectiveSaleDate: Date;
  effectiveCost: number | null;
  effectiveSale: number | null;
  effectiveProfit: number | null;
}

export interface MonthlyBucket {
  monthIndex: number;
  label: string;
  inquiries: number;
  soldCount: number;
  revenue: number;
  cost: number;
  profit: number;
  newCustomers: number;
  returningCustomers: number;
}

export interface TopArticleRow {
  articleNumber: string;
  title: string;
  soldCount: number;
  inquiries: number;
  revenue: number;
  cost: number;
  profit: number;
}

export interface AnalyticsSummary {
  periodLabel: string;
  year: number;
  rows: EnrichedInquiry[];
  soldRows: EnrichedInquiry[];
  totalInquiries: number;
  totalSold: number;
  conversionRate: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  newCustomerCount: number;
  returningCustomerCount: number;
  uniqueCustomers: number;
  uniqueReturningEmails: number;
  monthly: MonthlyBucket[];
  topArticles: TopArticleRow[];
}

export function fmtInr(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export function getPeriodLabel(period: ReportPeriod, year: number): string {
  const now = new Date();
  if (period === 'this_month') {
    return `${MONTH_LABELS[now.getMonth()]} ${now.getFullYear()}`;
  }
  if (period === 'last_month') {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${MONTH_LABELS[d.getMonth()]} ${d.getFullYear()}`;
  }
  if (period === 'this_year') {
    return `Year ${year}`;
  }
  return 'All Time';
}

export function computeAnalytics(
  inquiries: CustomerInquiry[],
  articles: Article[],
  period: ReportPeriod,
  year: number
): AnalyticsSummary {
  const articleById = new Map<string, Article>();
  const articleByNum = new Map<string, Article>();
  for (const a of articles) {
    articleById.set(a.id, a);
    articleByNum.set(a.article_number.toUpperCase(), a);
  }

  const enrichedAll: EnrichedInquiry[] = inquiries.map((row) => {
    const art =
      (row.article_id ? articleById.get(row.article_id) : undefined) ||
      articleByNum.get((row.article_number || '').toUpperCase());

    const saleDateRaw = (row.is_sold && row.sold_at) ? row.sold_at : row.created_at;
    const effectiveSaleDate = saleDateRaw ? new Date(saleDateRaw) : new Date();

    const effectiveCost =
      typeof row.cost_price === 'number'
        ? row.cost_price
        : typeof art?.cost_price === 'number'
        ? art.cost_price
        : null;

    const effectiveSale =
      typeof row.sale_price === 'number'
        ? row.sale_price
        : typeof row.article_price === 'number'
        ? Math.round(row.article_price * (1 - Number(row.discount_percent || 0) / 100))
        : typeof art?.price === 'number'
        ? Math.round(art.price * (1 - Number(row.discount_percent || 0) / 100))
        : null;

    const effectiveProfit =
      typeof row.profit === 'number'
        ? row.profit
        : effectiveSale !== null && effectiveCost !== null
        ? Math.round((effectiveSale - effectiveCost) * 100) / 100
        : null;

    return {
      ...row,
      effectiveSaleDate,
      effectiveCost,
      effectiveSale,
      effectiveProfit,
    };
  });

  const now = new Date();
  const rows = enrichedAll.filter((r) => {
    const d = r.effectiveSaleDate;
    if (period === 'this_month') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (period === 'last_month') {
      const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return d.getFullYear() === last.getFullYear() && d.getMonth() === last.getMonth();
    }
    if (period === 'this_year') {
      return d.getFullYear() === year;
    }
    return true;
  });

  const soldRows = rows.filter((r) => r.is_sold);
  const totalInquiries = rows.length;
  const totalSold = soldRows.length;
  const conversionRate = totalInquiries > 0 ? Math.round((totalSold / totalInquiries) * 100) : 0;

  let totalRevenue = 0;
  let totalCost = 0;
  let totalProfit = 0;
  for (const r of soldRows) {
    if (r.effectiveSale !== null) totalRevenue += r.effectiveSale;
    if (r.effectiveCost !== null) totalCost += r.effectiveCost;
    if (r.effectiveProfit !== null) totalProfit += r.effectiveProfit;
  }
  const profitMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

  const newCustomerCount = rows.filter((r) => r.is_new_customer).length;
  const returningCustomerCount = rows.filter((r) => !r.is_new_customer).length;

  const emailCounts = new Map<string, number>();
  for (const r of rows) {
    const em = r.email.trim().toLowerCase();
    emailCounts.set(em, (emailCounts.get(em) ?? 0) + 1);
  }
  const uniqueCustomers = emailCounts.size;
  const uniqueReturningEmails = new Set(
    rows.filter((r) => !r.is_new_customer).map((r) => r.email.trim().toLowerCase())
  ).size;

  // 12-month breakdown for the selected year
  const monthly: MonthlyBucket[] = MONTH_LABELS.map((label, monthIndex) => ({
    monthIndex,
    label,
    inquiries: 0,
    soldCount: 0,
    revenue: 0,
    cost: 0,
    profit: 0,
    newCustomers: 0,
    returningCustomers: 0,
  }));

  for (const r of enrichedAll) {
    if (r.effectiveSaleDate.getFullYear() !== year) continue;
    const b = monthly[r.effectiveSaleDate.getMonth()];
    b.inquiries += 1;
    if (r.is_new_customer) b.newCustomers += 1;
    else b.returningCustomers += 1;
    if (r.is_sold) {
      b.soldCount += 1;
      if (r.effectiveSale !== null) b.revenue += r.effectiveSale;
      if (r.effectiveCost !== null) b.cost += r.effectiveCost;
      if (r.effectiveProfit !== null) b.profit += r.effectiveProfit;
    }
  }

  // Top articles by revenue / sold count in selected period
  const artMap = new Map<string, TopArticleRow>();
  for (const r of rows) {
    const key = (r.article_number || 'UNKNOWN').toUpperCase();
    const cur = artMap.get(key) ?? {
      articleNumber: key,
      title: r.article_title || key,
      soldCount: 0,
      inquiries: 0,
      revenue: 0,
      cost: 0,
      profit: 0,
    };
    cur.inquiries += 1;
    if (r.is_sold) {
      cur.soldCount += 1;
      if (r.effectiveSale !== null) cur.revenue += r.effectiveSale;
      if (r.effectiveCost !== null) cur.cost += r.effectiveCost;
      if (r.effectiveProfit !== null) cur.profit += r.effectiveProfit;
    }
    artMap.set(key, cur);
  }
  const topArticles = [...artMap.values()].sort(
    (a, b) => b.revenue - a.revenue || b.soldCount - a.soldCount || b.inquiries - a.inquiries
  );

  return {
    periodLabel: getPeriodLabel(period, year),
    year,
    rows,
    soldRows,
    totalInquiries,
    totalSold,
    conversionRate,
    totalRevenue,
    totalCost,
    totalProfit,
    profitMargin,
    newCustomerCount,
    returningCustomerCount,
    uniqueCustomers,
    uniqueReturningEmails,
    monthly,
    topArticles,
  };
}

/** Builds clean Markdown (.md) sales, profit & growth report */
export function buildMarkdownReport(summary: AnalyticsSummary): string {
  const generatedAt = new Date().toLocaleString('en-IN');
  const lines: string[] = [
    `# BOMBAY NX — Sales, Profit & Customer Growth Report`,
    ``,
    `- **Store:** BOMBAY NX, Bade Chowk, Main Road, Wardha (Since 1995)`,
    `- **Report Period:** ${summary.periodLabel}`,
    `- **Generated On:** ${generatedAt}`,
    ``,
    `---`,
    ``,
    `## 1. Executive Summary`,
    ``,
    `| Metric | Value |`,
    `| :--- | ---: |`,
    `| Total Revenue (Sold) | ${fmtInr(summary.totalRevenue)} |`,
    `| Total Actual Cost | ${fmtInr(summary.totalCost)} |`,
    `| Net Profit | ${fmtInr(summary.totalProfit)} (${summary.profitMargin}% margin) |`,
    `| Total Inquiries | ${summary.totalInquiries} |`,
    `| Orders Sold / Delivered | ${summary.totalSold} (${summary.conversionRate}% conversion) |`,
    `| New Customer Inquiries | ${summary.newCustomerCount} |`,
    `| Returning Customer Inquiries | ${summary.returningCustomerCount} |`,
    `| Unique Customers | ${summary.uniqueCustomers} |`,
    ``,
    `## 2. Monthly Breakdown (${summary.year})`,
    ``,
    `| Month | Inquiries | Sold | Revenue | Cost | Profit | New | Returning |`,
    `| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`,
    ...summary.monthly.map(
      (m) =>
        `| ${m.label} ${summary.year} | ${m.inquiries} | ${m.soldCount} | ${fmtInr(m.revenue)} | ${fmtInr(m.cost)} | ${fmtInr(m.profit)} | ${m.newCustomers} | ${m.returningCustomers} |`
    ),
    ``,
    `## 3. Top Articles Performance (${summary.periodLabel})`,
    ``,
    `| Article # | Title | Inquiries | Sold | Revenue | Cost | Profit |`,
    `| :--- | :--- | ---: | ---: | ---: | ---: | ---: |`,
    ...summary.topArticles
      .slice(0, 15)
      .map(
        (a) =>
          `| #${a.articleNumber} | ${a.title.replace(/\|/g, '/')} | ${a.inquiries} | ${a.soldCount} | ${fmtInr(a.revenue)} | ${fmtInr(a.cost)} | ${fmtInr(a.profit)} |`
      ),
    ``,
    `## 4. Detailed Sales & Inquiry Ledger (${summary.periodLabel})`,
    ``,
    `| Date | Customer | Email | Article | Size | Type | Status | Cost | Sale | Profit |`,
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | ---: |`,
    ...summary.rows.map((r) => {
      const dateStr = r.effectiveSaleDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const typeStr = r.is_new_customer ? 'New' : 'Returning';
      const statusStr = r.is_sold ? 'Sold' : 'Inquiry';
      return `| ${dateStr} | ${r.customer_name.replace(/\|/g, '/')} | ${r.email} | #${r.article_number} | ${r.size || 'Any'} | ${typeStr} | ${statusStr} | ${r.effectiveCost !== null ? fmtInr(r.effectiveCost) : '—'} | ${r.effectiveSale !== null ? fmtInr(r.effectiveSale) : '—'} | ${r.effectiveProfit !== null ? fmtInr(r.effectiveProfit) : '—'} |`;
    }),
    ``,
    `---`,
    `*Generated from BOMBAY NX Admin Panel.*`,
  ];

  return lines.join('\n');
}

function buildMonthlyBarSvg(monthly: MonthlyBucket[], year: number): string {
  const w = 720;
  const h = 230;
  const padL = 56;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = Math.max(
    100,
    ...monthly.map((m) => Math.max(m.revenue, Math.max(0, m.profit)))
  );
  const slotW = plotW / 12;
  const barW = Math.max(8, slotW * 0.34);

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const y = padT + plotH - f * plotH;
      const val = Math.round(maxVal * f);
      return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E5E7EB" stroke-width="1"/>
              <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6B7280">₹${val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val}</text>`;
    })
    .join('');

  const bars = monthly
    .map((m, i) => {
      const xBase = padL + i * slotW + slotW / 2;
      const revH = Math.max(0, (m.revenue / maxVal) * plotH);
      const profH = Math.max(0, (Math.max(0, m.profit) / maxVal) * plotH);
      return `
        <rect x="${xBase - barW - 1}" y="${padT + plotH - revH}" width="${barW}" height="${revH}" rx="3" fill="#8C6A4A"/>
        <rect x="${xBase + 1}" y="${padT + plotH - profH}" width="${barW}" height="${profH}" rx="3" fill="#059669"/>
        <text x="${xBase}" y="${h - 14}" text-anchor="middle" font-size="10" fill="#374151">${m.label}</text>
      `;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" style="max-width:720px;display:block">
    <text x="${padL}" y="12" font-size="11" font-weight="600" fill="#1F2937">Monthly Revenue vs. Net Profit (${year})</text>
    ${gridLines}
    ${bars}
    <rect x="${w - 170}" y="4" width="10" height="10" rx="2" fill="#8C6A4A"/>
    <text x="${w - 156}" y="13" font-size="10" fill="#374151">Revenue</text>
    <rect x="${w - 94}" y="4" width="10" height="10" rx="2" fill="#059669"/>
    <text x="${w - 80}" y="13" font-size="10" fill="#374151">Net Profit</text>
  </svg>`;
}

function buildCustomerDonutSvg(newCount: number, retCount: number): string {
  const total = newCount + retCount;
  const r = 52;
  const c = 2 * Math.PI * r;
  const newFrac = total > 0 ? newCount / total : 0;
  const newLen = newFrac * c;
  const retLen = c - newLen;
  const newPct = total > 0 ? Math.round(newFrac * 100) : 0;
  const retPct = total > 0 ? 100 - newPct : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 155" width="320" height="155" style="display:block">
    <g transform="translate(80,78) rotate(-90)">
      <circle r="${r}" cx="0" cy="0" fill="none" stroke="#E5E7EB" stroke-width="20"/>
      ${total > 0 ? `<circle r="${r}" cx="0" cy="0" fill="none" stroke="#8C6A4A" stroke-width="20" stroke-dasharray="${newLen} ${c}"/>` : ''}
      ${total > 0 && retCount > 0 ? `<circle r="${r}" cx="0" cy="0" fill="none" stroke="#1F2937" stroke-width="20" stroke-dasharray="${retLen} ${c}" stroke-dashoffset="-${newLen}"/>` : ''}
    </g>
    <text x="80" y="75" text-anchor="middle" font-size="18" font-weight="700" fill="#1F2937">${total}</text>
    <text x="80" y="92" text-anchor="middle" font-size="10" fill="#6B7280">Inquiries</text>
    <rect x="165" y="48" width="12" height="12" rx="3" fill="#8C6A4A"/>
    <text x="184" y="58" font-size="12" font-weight="600" fill="#1F2937">New: ${newCount} (${newPct}%)</text>
    <rect x="165" y="82" width="12" height="12" rx="3" fill="#1F2937"/>
    <text x="184" y="92" font-size="12" font-weight="600" fill="#1F2937">Returning: ${retCount} (${retPct}%)</text>
  </svg>`;
}

function buildMonthlyCustomerGrowthSvg(monthly: MonthlyBucket[], year: number): string {
  const w = 720;
  const h = 195;
  const padL = 44;
  const padR = 16;
  const padT = 22;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = Math.max(
    4,
    ...monthly.map((m) => Math.max(m.newCustomers, m.returningCustomers))
  );
  const slotW = plotW / 12;
  const barW = Math.max(8, slotW * 0.34);

  const gridLines = [0, 0.5, 1]
    .map((f) => {
      const y = padT + plotH - f * plotH;
      const val = Math.round(maxVal * f);
      return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E5E7EB" stroke-width="1"/>
              <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6B7280">${val}</text>`;
    })
    .join('');

  const bars = monthly
    .map((m, i) => {
      const xBase = padL + i * slotW + slotW / 2;
      const newH = Math.max(0, (m.newCustomers / maxVal) * plotH);
      const retH = Math.max(0, (m.returningCustomers / maxVal) * plotH);
      return `
        <rect x="${xBase - barW - 1}" y="${padT + plotH - newH}" width="${barW}" height="${newH}" rx="3" fill="#8C6A4A"/>
        <rect x="${xBase + 1}" y="${padT + plotH - retH}" width="${barW}" height="${retH}" rx="3" fill="#1F2937"/>
        <text x="${xBase}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#374151">${m.label}</text>
      `;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" style="max-width:720px;display:block">
    <text x="${padL}" y="12" font-size="11" font-weight="600" fill="#1F2937">Monthly New vs. Returning Customer Growth (${year})</text>
    ${gridLines}
    ${bars}
    <rect x="${w - 190}" y="4" width="10" height="10" rx="2" fill="#8C6A4A"/>
    <text x="${w - 176}" y="13" font-size="10" fill="#374151">New</text>
    <rect x="${w - 130}" y="4" width="10" height="10" rx="2" fill="#1F2937"/>
    <text x="${w - 116}" y="13" font-size="10" fill="#374151">Returning</text>
  </svg>`;
}

/** Builds a crisp A4 print-ready HTML document containing all embedded vector SVG graphs & Markdown-structured tables */
export function buildPrintableReportHtml(summary: AnalyticsSummary): string {
  const esc = (s: string) =>
    String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const barSvg = buildMonthlyBarSvg(summary.monthly, summary.year);
  const custGrowthSvg = buildMonthlyCustomerGrowthSvg(summary.monthly, summary.year);
  const donutSvg = buildCustomerDonutSvg(
    summary.newCustomerCount,
    summary.returningCustomerCount
  );

  const soldWidth =
    summary.totalInquiries > 0
      ? Math.max(4, Math.round((summary.totalSold / summary.totalInquiries) * 100))
      : 0;

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>BOMBAY NX Sales Report — ${esc(summary.periodLabel)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      color: #1F2937;
      background: #FFFFFF;
      margin: 0;
      padding: 28px;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #1F2937;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .brand { font-family: Georgia, serif; font-size: 24px; font-weight: 800; letter-spacing: 0.14em; margin: 0; }
    .sub { color: #6B7280; font-size: 11px; margin: 3px 0 0; }
    .badge { background: #F5F1EB; color: #8C6A4A; border: 1px solid #8C6A4A; padding: 4px 10px; border-radius: 999px; font-weight: 700; font-size: 11px; }
    h2 { font-family: Georgia, serif; font-size: 16px; margin: 22px 0 10px; border-left: 3px solid #8C6A4A; padding-left: 8px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi { border: 1px solid #E5E7EB; border-radius: 10px; padding: 10px 12px; background: #FAFAFA; }
    .kpi-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #6B7280; font-weight: 600; }
    .kpi-val { font-family: Georgia, serif; font-size: 20px; font-weight: 700; margin-top: 4px; color: #1F2937; }
    .kpi-val.profit { color: #059669; }
    .kpi-val.accent { color: #8C6A4A; }
    .charts { display: grid; grid-template-columns: 1fr; gap: 14px; page-break-inside: avoid; }
    .chart-box { border: 1px solid #E5E7EB; border-radius: 12px; padding: 14px; background: #FFFFFF; page-break-inside: avoid; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; page-break-inside: avoid; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10.5px; }
    th { background: #F5F1EB; text-align: left; padding: 6px 8px; border-bottom: 1px solid #D1D5DB; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #374151; }
    td { padding: 6px 8px; border-bottom: 1px solid #E5E7EB; vertical-align: top; }
    .num { text-align: right; white-space: nowrap; }
    .pill { display: inline-block; padding: 1px 7px; border-radius: 999px; font-size: 9.5px; font-weight: 600; }
    .pill-sold { background: #ECFDF5; color: #047857; }
    .pill-inq { background: #FFFBEB; color: #92400E; }
    .pill-new { background: #F5EFE9; color: #8C6A4A; }
    .pill-ret { background: #F3F4F6; color: #4B5563; }
    .funnel-bar { height: 14px; background: #E5E7EB; border-radius: 999px; overflow: hidden; margin-top: 4px; }
    .funnel-fill { height: 100%; background: #059669; border-radius: 999px; }
    .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #E5E7EB; color: #6B7280; font-size: 10px; display: flex; justify-content: space-between; }
    @media print {
      body { padding: 14px; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="background:#F5F1EB;border:1px solid #8C6A4A;padding:10px 14px;border-radius:10px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;">
    <span style="font-size:12px;">Click <strong>Save as PDF</strong> (or Print) in the dialog to download this complete report with graphs.</span>
    <button onclick="window.print()" style="background:#8C6A4A;color:#fff;border:none;padding:7px 14px;border-radius:999px;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
  </div>

  <div class="header">
    <div>
      <p class="brand">BOMBAY NX</p>
      <p class="sub">Exclusive Men's Wear Collection • Bade Chowk, Main Road, Wardha (Since 1995)</p>
    </div>
    <div style="text-align:right">
      <span class="badge">${esc(summary.periodLabel)}</span>
      <p class="sub">Generated ${esc(new Date().toLocaleString('en-IN'))}</p>
    </div>
  </div>

  <h2>1. Sales &amp; Profit Summary</h2>
  <div class="kpis">
    <div class="kpi"><div class="kpi-label">Revenue (Sold)</div><div class="kpi-val">${esc(fmtInr(summary.totalRevenue))}</div></div>
    <div class="kpi"><div class="kpi-label">Actual Cost</div><div class="kpi-val">${esc(fmtInr(summary.totalCost))}</div></div>
    <div class="kpi"><div class="kpi-label">Net Profit (${summary.profitMargin}%)</div><div class="kpi-val profit">${esc(fmtInr(summary.totalProfit))}</div></div>
    <div class="kpi"><div class="kpi-label">Sold / Inquiries</div><div class="kpi-val accent">${summary.totalSold} / ${summary.totalInquiries}</div></div>
  </div>

  <h2>2. Growth &amp; Customer Graphs</h2>
  <div class="charts">
    <div class="chart-box">${barSvg}</div>
    <div class="chart-box">${custGrowthSvg}</div>
    <div class="two-col">
      <div class="chart-box">
        <div style="font-size:11px;font-weight:600;margin-bottom:4px;">New vs. Returning Customers</div>
        ${donutSvg}
      </div>
      <div class="chart-box">
        <div style="font-size:11px;font-weight:600;margin-bottom:12px;">Inquiry → Sale Conversion Funnel</div>
        <div style="display:flex;justify-content:space-between;font-size:11px;"><span>Total Verified Inquiries</span><strong>${summary.totalInquiries}</strong></div>
        <div class="funnel-bar"><div class="funnel-fill" style="width:100%;background:#8C6A4A"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:14px;"><span>Sold / Delivered (${summary.conversionRate}%)</span><strong>${summary.totalSold}</strong></div>
        <div class="funnel-bar"><div class="funnel-fill" style="width:${soldWidth}%"></div></div>
        <p style="color:#6B7280;font-size:10px;margin-top:14px;">Unique customers in period: <strong>${summary.uniqueCustomers}</strong> • Returning emails: <strong>${summary.uniqueReturningEmails}</strong></p>
      </div>
    </div>
  </div>

  <h2>3. Monthly Breakdown (${summary.year})</h2>
  <table>
    <thead>
      <tr>
        <th>Month</th>
        <th class="num">Inquiries</th>
        <th class="num">Sold</th>
        <th class="num">Revenue</th>
        <th class="num">Cost</th>
        <th class="num">Profit</th>
        <th class="num">New</th>
        <th class="num">Returning</th>
      </tr>
    </thead>
    <tbody>
      ${summary.monthly
        .map(
          (m) => `<tr>
            <td>${m.label} ${summary.year}</td>
            <td class="num">${m.inquiries}</td>
            <td class="num">${m.soldCount}</td>
            <td class="num">${fmtInr(m.revenue)}</td>
            <td class="num">${fmtInr(m.cost)}</td>
            <td class="num" style="color:#059669;font-weight:600">${fmtInr(m.profit)}</td>
            <td class="num">${m.newCustomers}</td>
            <td class="num">${m.returningCustomers}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>

  <h2>4. Top Articles Performance</h2>
  <table>
    <thead>
      <tr>
        <th>Article</th>
        <th>Title</th>
        <th class="num">Inquiries</th>
        <th class="num">Sold</th>
        <th class="num">Revenue</th>
        <th class="num">Cost</th>
        <th class="num">Profit</th>
      </tr>
    </thead>
    <tbody>
      ${summary.topArticles
        .slice(0, 15)
        .map(
          (a) => `<tr>
            <td><strong>#${esc(a.articleNumber)}</strong></td>
            <td>${esc(a.title)}</td>
            <td class="num">${a.inquiries}</td>
            <td class="num">${a.soldCount}</td>
            <td class="num">${fmtInr(a.revenue)}</td>
            <td class="num">${fmtInr(a.cost)}</td>
            <td class="num" style="color:#059669;font-weight:600">${fmtInr(a.profit)}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>

  <h2>5. Detailed Sales &amp; Inquiry Ledger</h2>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Customer &amp; Email</th>
        <th>Article &amp; Size</th>
        <th>Type</th>
        <th>Status</th>
        <th class="num">Cost</th>
        <th class="num">Sale</th>
        <th class="num">Profit</th>
      </tr>
    </thead>
    <tbody>
      ${summary.rows
        .map(
          (r) => `<tr>
            <td style="white-space:nowrap">${esc(
              r.effectiveSaleDate.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            )}</td>
            <td><strong>${esc(r.customer_name)}</strong><br/><span style="color:#6B7280">${esc(r.email)}</span></td>
            <td><strong>#${esc(r.article_number)}</strong> • ${esc(r.size || 'Any')}</td>
            <td><span class="pill ${r.is_new_customer ? 'pill-new' : 'pill-ret'}">${r.is_new_customer ? 'New' : 'Returning'}</span></td>
            <td><span class="pill ${r.is_sold ? 'pill-sold' : 'pill-inq'}">${r.is_sold ? 'Sold' : 'Inquiry'}</span></td>
            <td class="num">${r.effectiveCost !== null ? fmtInr(r.effectiveCost) : '—'}</td>
            <td class="num">${r.effectiveSale !== null ? fmtInr(r.effectiveSale) : '—'}</td>
            <td class="num" style="color:${(r.effectiveProfit ?? 0) >= 0 ? '#059669' : '#DC2626'};font-weight:600">${r.effectiveProfit !== null ? fmtInr(r.effectiveProfit) : '—'}</td>
          </tr>`
        )
        .join('')}
    </tbody>
  </table>

  <div class="footer">
    <span>BOMBAY NX Digital Catalog &amp; Sales Analytics</span>
    <span>Confidential — Admin Use Only</span>
  </div>
  <script>window.addEventListener('load', () => { setTimeout(() => window.print(), 350); });</script>
</body>
</html>`;
}
