'use client';

import React, { useMemo, useState } from 'react';
import { FileDown, FileText, TrendingUp } from 'lucide-react';
import type { Article, CustomerInquiry } from '@/lib/types';
import {
  buildMarkdownReport,
  buildPrintableReportHtml,
  computeAnalytics,
  fmtInr,
  type ReportPeriod,
} from '@/lib/analytics';

interface SalesAnalyticsProps {
  inquiries: CustomerInquiry[];
  articles: Article[];
}

export function SalesAnalytics({ inquiries, articles }: SalesAnalyticsProps) {
  const currentYear = new Date().getFullYear();
  const [period, setPeriod] = useState<ReportPeriod>('this_month');
  const [year, setYear] = useState<number>(currentYear);

  const availableYears = useMemo(() => {
    const yrs = new Set<number>([currentYear]);
    for (const r of inquiries) {
      const d = new Date((r.is_sold && r.sold_at) || r.created_at || Date.now());
      if (!Number.isNaN(d.getTime())) yrs.add(d.getFullYear());
    }
    return [...yrs].sort((a, b) => b - a);
  }, [inquiries, currentYear]);

  const summary = useMemo(
    () => computeAnalytics(inquiries, articles, period, year),
    [inquiries, articles, period, year]
  );

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(summary);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bombay-nx-sales-report-${summary.periodLabel.toLowerCase().replace(/\s+/g, '-')}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const html = buildPrintableReportHtml(summary);
    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) {
      window.alert('Please allow popups for this site to open the printable PDF report.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  // Monthly SVG bar chart geometry
  const maxBar = Math.max(
    100,
    ...summary.monthly.map((m) => Math.max(m.revenue, Math.max(0, m.profit)))
  );
  const maxCustBar = Math.max(
    4,
    ...summary.monthly.map((m) => Math.max(m.newCustomers, m.returningCustomers))
  );

  // Donut chart geometry
  const totalCust = summary.newCustomerCount + summary.returningCustomerCount;
  const r = 46;
  const c = 2 * Math.PI * r;
  const newLen = totalCust > 0 ? (summary.newCustomerCount / totalCust) * c : 0;
  const retLen = c - newLen;
  const newPct = totalCust > 0 ? Math.round((summary.newCustomerCount / totalCust) * 100) : 0;
  const retPct = totalCust > 0 ? 100 - newPct : 0;

  return (
    <div className="space-y-6">
      {/* Toolbar: Period Filters + Export Markdown / PDF */}
      <div className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent uppercase tracking-wider mr-1">
            <TrendingUp className="w-4 h-4" />
            <span>Sales &amp; Growth</span>
          </div>
          {([
            { id: 'this_month', label: 'This Month' },
            { id: 'last_month', label: 'Last Month' },
            { id: 'this_year', label: 'This Year' },
            { id: 'all_time', label: 'All Time' },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                period === p.id
                  ? 'bg-primary text-white'
                  : 'bg-background border border-border text-primary hover:border-accent'
              }`}
            >
              {p.label}
            </button>
          ))}
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-1.5 rounded-full border border-border bg-background text-xs font-semibold text-primary"
            aria-label="Chart year"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border bg-background hover:border-accent text-xs font-semibold text-primary transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-accent" />
            <span>Download .md</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors shadow-sm"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* Profit & Sales KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-card">
          <p className="text-[11px] text-muted uppercase tracking-wider font-medium">
            Revenue ({summary.periodLabel})
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-primary mt-1.5">
            {fmtInr(summary.totalRevenue)}
          </p>
        </div>
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-card">
          <p className="text-[11px] text-muted uppercase tracking-wider font-medium">Actual Cost</p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-primary mt-1.5">
            {fmtInr(summary.totalCost)}
          </p>
        </div>
        <div className="bg-surface border border-emerald-200 rounded-2xl p-4 shadow-card">
          <p className="text-[11px] text-emerald-700 uppercase tracking-wider font-medium">
            Net Profit ({summary.profitMargin}%)
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-emerald-700 mt-1.5">
            {fmtInr(summary.totalProfit)}
          </p>
        </div>
        <div className="bg-surface border border-accent/40 rounded-2xl p-4 shadow-card">
          <p className="text-[11px] text-accent uppercase tracking-wider font-medium">
            Sold / Inquiries
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-accent mt-1.5">
            {summary.totalSold} / {summary.totalInquiries}
          </p>
          <p className="text-[10px] text-muted mt-0.5">{summary.conversionRate}% conversion</p>
        </div>
        <div className="bg-surface border border-border rounded-2xl p-4 shadow-card col-span-2 lg:col-span-1">
          <p className="text-[11px] text-muted uppercase tracking-wider font-medium">
            New vs Returning
          </p>
          <p className="font-editorial text-2xl sm:text-3xl font-semibold text-primary mt-1.5">
            {summary.newCustomerCount} : {summary.returningCustomerCount}
          </p>
          <p className="text-[10px] text-muted mt-0.5">{summary.uniqueCustomers} unique emails</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Monthly Revenue & Profit Grouped Bar Chart */}
        <div className="lg:col-span-8 bg-surface border border-border rounded-2xl p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-editorial text-lg font-semibold text-primary">
              Monthly Revenue vs. Net Profit ({year})
            </h3>
            <div className="flex items-center gap-4 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent inline-block" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                Net Profit
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 680 215" className="w-full min-w-[520px] h-auto">
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const y = 14 + (1 - f) * 165;
                const val = Math.round(maxBar * f);
                return (
                  <g key={f}>
                    <line x1="52" y1={y} x2="668" y2={y} stroke="#E5E7EB" strokeWidth="1" />
                    <text x="44" y={y + 4} textAnchor="end" fontSize="10" fill="#6B7280">
                      ₹{val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val}
                    </text>
                  </g>
                );
              })}

              {summary.monthly.map((m, i) => {
                const slot = (668 - 52) / 12;
                const cx = 52 + i * slot + slot / 2;
                const bw = Math.max(9, slot * 0.32);
                const revH = Math.max(0, (m.revenue / maxBar) * 165);
                const profH = Math.max(0, (Math.max(0, m.profit) / maxBar) * 165);
                return (
                  <g key={m.label}>
                    <title>{`${m.label} ${year} — Sold: ${m.soldCount}, Revenue: ${fmtInr(m.revenue)}, Profit: ${fmtInr(m.profit)}`}</title>
                    <rect
                      x={cx - bw - 1}
                      y={14 + 165 - revH}
                      width={bw}
                      height={revH}
                      rx="3"
                      fill="#8C6A4A"
                    />
                    <rect
                      x={cx + 1}
                      y={14 + 165 - profH}
                      width={bw}
                      height={profH}
                      rx="3"
                      fill="#059669"
                    />
                    <text x={cx} y="200" textAnchor="middle" fontSize="10" fill="#374151">
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Customer Growth Donut + Conversion Funnel */}
        <div className="lg:col-span-4 bg-surface border border-border rounded-2xl p-5 shadow-card flex flex-col justify-between gap-5">
          <div>
            <h3 className="font-editorial text-lg font-semibold text-primary mb-3">
              New vs. Returning Customers
            </h3>
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0">
                <g transform="translate(60,60) rotate(-90)">
                  <circle r={r} cx="0" cy="0" fill="none" stroke="#E5E7EB" strokeWidth="16" />
                  {totalCust > 0 && (
                    <circle
                      r={r}
                      cx="0"
                      cy="0"
                      fill="none"
                      stroke="#8C6A4A"
                      strokeWidth="16"
                      strokeDasharray={`${newLen} ${c}`}
                    />
                  )}
                  {totalCust > 0 && summary.returningCustomerCount > 0 && (
                    <circle
                      r={r}
                      cx="0"
                      cy="0"
                      fill="none"
                      stroke="#1F2937"
                      strokeWidth="16"
                      strokeDasharray={`${retLen} ${c}`}
                      strokeDashoffset={-newLen}
                    />
                  )}
                </g>
                <text x="60" y="58" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1F2937">
                  {totalCust}
                </text>
                <text x="60" y="72" textAnchor="middle" fontSize="9" fill="#6B7280">
                  Total
                </text>
              </svg>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-accent shrink-0" />
                  <span className="text-primary font-semibold">
                    New: {summary.newCustomerCount} ({newPct}%)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-primary shrink-0" />
                  <span className="text-primary font-semibold">
                    Returning: {summary.returningCustomerCount} ({retPct}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border space-y-2.5">
            <h4 className="text-xs font-semibold text-primary uppercase tracking-wider">
              Conversion Funnel
            </h4>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-muted">Verified Inquiries</span>
                <span className="font-semibold text-primary">{summary.totalInquiries}</span>
              </div>
              <div className="h-2.5 rounded-full bg-background overflow-hidden">
                <div className="h-full bg-accent rounded-full w-full" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-muted">Sold / Delivered</span>
                <span className="font-semibold text-emerald-700">
                  {summary.totalSold} ({summary.conversionRate}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-background overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${summary.conversionRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Customer Growth + Top Selling Articles */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-editorial text-lg font-semibold text-primary">
              Monthly New vs. Returning Growth ({year})
            </h3>
            <div className="flex items-center gap-4 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent inline-block" />
                New
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />
                Returning
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <svg viewBox="0 0 640 190" className="w-full min-w-[460px] h-auto">
              {[0, 0.5, 1].map((f) => {
                const y = 14 + (1 - f) * 140;
                const val = Math.round(maxCustBar * f);
                return (
                  <g key={f}>
                    <line x1="36" y1={y} x2="628" y2={y} stroke="#E5E7EB" strokeWidth="1" />
                    <text x="28" y={y + 4} textAnchor="end" fontSize="10" fill="#6B7280">
                      {val}
                    </text>
                  </g>
                );
              })}
              {summary.monthly.map((m, i) => {
                const slot = (628 - 36) / 12;
                const cx = 36 + i * slot + slot / 2;
                const bw = Math.max(8, slot * 0.32);
                const newH = Math.max(0, (m.newCustomers / maxCustBar) * 140);
                const retH = Math.max(0, (m.returningCustomers / maxCustBar) * 140);
                return (
                  <g key={m.label}>
                    <title>{`${m.label} ${year} — New: ${m.newCustomers}, Returning: ${m.returningCustomers}`}</title>
                    <rect
                      x={cx - bw - 1}
                      y={14 + 140 - newH}
                      width={bw}
                      height={newH}
                      rx="3"
                      fill="#8C6A4A"
                    />
                    <rect
                      x={cx + 1}
                      y={14 + 140 - retH}
                      width={bw}
                      height={retH}
                      rx="3"
                      fill="#1F2937"
                    />
                    <text x={cx} y="176" textAnchor="middle" fontSize="10" fill="#374151">
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-6 bg-surface border border-border rounded-2xl p-5 shadow-card overflow-hidden">
          <h3 className="font-editorial text-lg font-semibold text-primary mb-3">
            Top Articles Performance ({summary.periodLabel})
          </h3>
          <div className="overflow-x-auto max-h-[210px] overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 bg-background border-b border-border text-[10px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="py-2 pr-3">Article</th>
                  <th className="py-2 px-2 text-right">Inq / Sold</th>
                  <th className="py-2 px-2 text-right">Revenue</th>
                  <th className="py-2 pl-2 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {summary.topArticles.slice(0, 8).map((a) => (
                  <tr key={a.articleNumber}>
                    <td className="py-2 pr-3">
                      <span className="font-semibold text-primary">#{a.articleNumber}</span>
                      <span className="block text-[11px] text-muted truncate max-w-[170px]">
                        {a.title}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right whitespace-nowrap text-muted">
                      {a.inquiries} / <span className="font-semibold text-primary">{a.soldCount}</span>
                    </td>
                    <td className="py-2 px-2 text-right whitespace-nowrap font-medium text-primary">
                      {fmtInr(a.revenue)}
                    </td>
                    <td
                      className={`py-2 pl-2 text-right whitespace-nowrap font-semibold ${
                        a.profit >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {fmtInr(a.profit)}
                    </td>
                  </tr>
                ))}
                {summary.topArticles.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted">
                      No inquiries or sales recorded in {summary.periodLabel}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
