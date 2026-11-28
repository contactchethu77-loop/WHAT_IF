import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Filter,
  Lightbulb,
  Loader2,
  PackageCheck,
  PackageMinus,
  Search,
  ShoppingCart,
  Sliders,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient } from '../api/client';
import type { SupermarketAnalysisResponse, SupermarketProductMetric } from '../types/whatif';

interface SupermarketDashboardProps {
  data: SupermarketAnalysisResponse;
  onDataUpdate: (nextData: SupermarketAnalysisResponse) => void;
  onBack: () => void;
}

export function SupermarketDashboard({ data, onDataUpdate, onBack }: SupermarketDashboardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  // Date Filtering State
  const [startDate, setStartDate] = useState(data.summary.filtered_start_date || '');
  const [endDate, setEndDate] = useState(data.summary.filtered_end_date || '');
  const [filtering, setFiltering] = useState(false);

  // Table Search and Sort States
  const [profitSearch, setProfitSearch] = useState('');
  const [profitSortBy, setProfitSortBy] = useState<'profit' | 'unit_profit' | 'margin' | 'revenue'>('profit');

  const [salesSearch, setSalesSearch] = useState('');
  const [salesSortBy, setSalesSortBy] = useState<'rank' | 'quantity' | 'share' | 'revenue'>('rank');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await apiClient.uploadSupermarketDataset(file, startDate || undefined, endDate || undefined);
      if (res.success) {
        onDataUpdate(res);
        setUploadSuccess(`Successfully loaded and analysed "${res.filename}" with ${res.summary.total_products} products.`);
      } else {
        setUploadError(res.error || 'Failed to process dataset');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Error uploading dataset');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleApplyDateFilter = async () => {
    setFiltering(true);
    setUploadError(null);
    try {
      const res = await apiClient.getSupermarketDemo(startDate || undefined, endDate || undefined);
      if (res.success) {
        onDataUpdate(res);
      } else {
        setUploadError(res.error || 'Failed to apply date filter');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to apply date filter');
    } finally {
      setFiltering(false);
    }
  };

  const handleClearDateFilter = async () => {
    setStartDate('');
    setEndDate('');
    setFiltering(true);
    try {
      const res = await apiClient.getSupermarketDemo();
      if (res.success) onDataUpdate(res);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to reset date filter');
    } finally {
      setFiltering(false);
    }
  };

  // Filter and sort Factor 1 Table
  const filteredProfitTable = data.factor_1_profitability.product_profit_table
    .filter((p) => p.product_name.toLowerCase().includes(profitSearch.toLowerCase()))
    .sort((a, b) => {
      if (profitSortBy === 'profit') return b.total_product_profit - a.total_product_profit;
      if (profitSortBy === 'unit_profit') return b.profit_per_unit - a.profit_per_unit;
      if (profitSortBy === 'margin') return b.profit_margin_pct - a.profit_margin_pct;
      if (profitSortBy === 'revenue') return b.total_revenue - a.total_revenue;
      return 0;
    });

  // Filter and sort Factor 2 Table
  const filteredSalesTable = data.factor_2_sales_performance.product_ranking_table
    .filter((p) => p.product_name.toLowerCase().includes(salesSearch.toLowerCase()))
    .sort((a, b) => {
      if (salesSortBy === 'rank') return (a.sales_rank || 0) - (b.sales_rank || 0);
      if (salesSortBy === 'quantity') return b.quantity_sold - a.quantity_sold;
      if (salesSortBy === 'share') return (b.sales_share_pct || 0) - (a.sales_share_pct || 0);
      if (salesSortBy === 'revenue') return b.total_revenue - a.total_revenue;
      return 0;
    });

  const highestProfit = data.factor_1_profitability.highest_profit_product;
  const lowestProfit = data.factor_1_profitability.lowest_profit_product;
  const bestSeller = data.factor_2_sales_performance.best_selling_product;
  const worstSeller = data.factor_2_sales_performance.worst_selling_product;

  return (
    <div className="bg-sand-warm text-ink min-h-screen pb-20">
      {/* Top Header Bar */}
      <div className="border-b border-sand-border bg-white shadow-subtle sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 rounded-xl border border-sand-border hover:bg-sand/60 text-forest transition"
              title="Back to Perspectives"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-forest/10 text-forest text-[11px] font-extrabold uppercase tracking-wider">
                  POV 2 · Existing Supermarket
                </span>
                <span className="text-xs text-ink-muted">
                  Active Dataset: <strong className="text-forest-deep">{data.filename}</strong>
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-forest-deep tracking-tight">
                Supermarket Product Profitability &amp; Sales Dashboard
              </h1>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".xlsx,.xls,.csv"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest hover:bg-forest-deep text-sand-warm text-xs font-bold shadow-sm transition disabled:opacity-60"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Upload Dataset (.xlsx / .csv)
            </button>
            <a
              href={apiClient.getSupermarketTemplateDownloadUrl()}
              download="WHATIF_Supermarket_Product_Dataset_Template.xlsx"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-sand-border bg-sand/40 hover:bg-sand text-forest-deep text-xs font-semibold transition"
            >
              <Download className="w-4 h-4 text-emerald-800" />
              Download Template (.xlsx)
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        {/* Upload Alert Notices */}
        {uploadError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-start gap-2.5 shadow-sm">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <div>
              <strong className="font-bold block mb-0.5">Dataset Error:</strong>
              {uploadError}
            </div>
          </div>
        )}

        {uploadSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-center justify-between gap-2.5 shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
            <button onClick={() => setUploadSuccess(null)} className="text-emerald-700 hover:text-emerald-900 text-xs font-bold">
              Dismiss
            </button>
          </div>
        )}

        {/* Global Summary Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-sand-border p-5 shadow-subtle">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">Total Products</span>
            <div className="text-2xl font-extrabold text-forest-deep mt-1">
              {data.summary.total_products} <span className="text-xs font-medium text-ink-muted">SKUs</span>
            </div>
            <span className="text-[11px] text-ink-muted mt-1 block">Active catalog items</span>
          </div>

          <div className="rounded-2xl bg-white border border-sand-border p-5 shadow-subtle">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">Total Units Sold</span>
            <div className="text-2xl font-extrabold text-forest-deep mt-1">
              {data.summary.total_units_sold.toLocaleString()} <span className="text-xs font-medium text-ink-muted">units</span>
            </div>
            <span className="text-[11px] text-ink-muted mt-1 block">Aggregate sales volume</span>
          </div>

          <div className="rounded-2xl bg-white border border-sand-border p-5 shadow-subtle">
            <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">Total Revenue</span>
            <div className="text-2xl font-extrabold text-forest-deep mt-1">
              ₹{data.summary.total_revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <span className="text-[11px] text-ink-muted mt-1 block">Gross turnover</span>
          </div>

          <div className="rounded-2xl bg-white border border-sand-border p-5 shadow-subtle">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">Total Net Profit</span>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1">
              ₹{data.summary.total_profit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <span className="text-[11px] font-medium text-emerald-800 mt-1 block">
              Overall Margin: <strong>{data.summary.overall_profit_margin_pct}%</strong>
            </span>
          </div>
        </div>

        {/* Optional Date Filtering Bar */}
        {data.summary.has_dates && (
          <div className="rounded-2xl bg-white border border-sand-border p-4 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 text-forest-deep font-bold">
              <Calendar className="w-4 h-4 text-forest" />
              <span>Filter Dataset by Sales Date:</span>
              <span className="text-ink-muted font-normal text-[11px]">
                (Range: {data.summary.min_date} to {data.summary.max_date})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 font-medium">
                From:
                <input
                  type="date"
                  value={startDate}
                  min={data.summary.min_date || undefined}
                  max={data.summary.max_date || undefined}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-sand-border bg-sand-warm/40 text-xs"
                />
              </label>

              <label className="flex items-center gap-1.5 font-medium">
                To:
                <input
                  type="date"
                  value={endDate}
                  min={data.summary.min_date || undefined}
                  max={data.summary.max_date || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-sand-border bg-sand-warm/40 text-xs"
                />
              </label>

              <button
                onClick={handleApplyDateFilter}
                disabled={filtering}
                className="px-3.5 py-1.5 rounded-lg bg-forest hover:bg-forest-deep text-sand-warm font-bold transition disabled:opacity-60"
              >
                {filtering ? 'Applying...' : 'Apply Filter'}
              </button>

              {(startDate || endDate) && (
                <button
                  onClick={handleClearDateFilter}
                  disabled={filtering}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700 transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* FACTOR 1: PRODUCT PROFITABILITY ANALYSIS */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-white border border-sand-border p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-sand-border gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-900">
                  Factor 1 of 2
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-forest-deep mt-1">
                Product Profitability Analysis
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Profit per Unit = Selling Price − Purchase Price · Total Product Profit = Profit per Unit × Quantity Sold
              </p>
            </div>
          </div>

          {/* Factor 1 Highlights: Highest & Lowest Profit Products */}
          <div className="grid md:grid-cols-2 gap-5">
            {/* Highest Profit Product Card */}
            {highestProfit && (
              <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/50 p-5 space-y-3 shadow-subtle">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-emerald-700 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <ArrowUpRight className="w-3.5 h-3.5" /> Highest-Profit Product
                  </span>
                  <span className="text-xs font-bold text-emerald-900 font-mono">
                    Margin: {highestProfit.profit_margin_pct}%
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-emerald-950">
                    {highestProfit.product_name}
                  </h3>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-200">
                      <span className="text-ink-muted text-[10px] block">Profit / Unit</span>
                      <strong className="text-emerald-900 font-bold text-sm">₹{highestProfit.profit_per_unit}</strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-200">
                      <span className="text-ink-muted text-[10px] block">Quantity Sold</span>
                      <strong className="text-emerald-900 font-bold text-sm">{highestProfit.quantity_sold} units</strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-emerald-200">
                      <span className="text-ink-muted text-[10px] block">Total Profit</span>
                      <strong className="text-emerald-700 font-extrabold text-sm">
                        ₹{highestProfit.total_product_profit.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Lowest Profit Product Card */}
            {lowestProfit && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/50 p-5 space-y-3 shadow-subtle">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-amber-700 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <ArrowDownRight className="w-3.5 h-3.5" /> Lowest-Profit Product
                  </span>
                  <span className="text-xs font-bold text-amber-900 font-mono">
                    Margin: {lowestProfit.profit_margin_pct}%
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-amber-950">
                    {lowestProfit.product_name}
                  </h3>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white/80 p-2 rounded-xl border border-amber-200">
                      <span className="text-ink-muted text-[10px] block">Profit / Unit</span>
                      <strong className="text-amber-900 font-bold text-sm">₹{lowestProfit.profit_per_unit}</strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-amber-200">
                      <span className="text-ink-muted text-[10px] block">Quantity Sold</span>
                      <strong className="text-amber-900 font-bold text-sm">{lowestProfit.quantity_sold} units</strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-amber-200">
                      <span className="text-ink-muted text-[10px] block">Total Profit</span>
                      <strong className={`font-extrabold text-sm ${lowestProfit.total_product_profit < 0 ? 'text-rose-600' : 'text-amber-800'}`}>
                        ₹{lowestProfit.total_product_profit.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Profitability Bar Chart */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-forest-deep flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-forest" />
                Product Profitability Comparison (Top 15 Products by Total Profit)
              </h3>
              <span className="text-[11px] text-ink-muted">Values in ₹ INR</span>
            </div>

            <div className="h-72 w-full rounded-2xl bg-sand/30 border border-sand-border p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.factor_1_profitability.chart_data}
                  margin={{ top: 10, right: 10, left: 10, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2D9C8" />
                  <XAxis
                    dataKey="product_name"
                    interval={0}
                    angle={-35}
                    textAnchor="end"
                    tick={{ fontSize: 10, fill: '#334155' }}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
                  <Tooltip
                    formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Total Profit']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #D1D5DB', fontSize: 12 }}
                  />
                  <Bar dataKey="total_profit" name="Total Profit (₹)" fill="#173F35" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Product-Wise Profit Table */}
          <div className="space-y-3 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-forest-deep">
                Product-Wise Profit Table ({filteredProfitTable.length} products)
              </h3>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={profitSearch}
                    onChange={(e) => setProfitSearch(e.target.value)}
                    placeholder="Search product..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>

                <select
                  value={profitSortBy}
                  onChange={(e) => setProfitSortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-medium"
                >
                  <option value="profit">Sort by Total Profit (High to Low)</option>
                  <option value="unit_profit">Sort by Unit Profit</option>
                  <option value="margin">Sort by Profit Margin (%)</option>
                  <option value="revenue">Sort by Total Revenue</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sand-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-sand/70 border-b border-sand-border text-forest-deep font-bold">
                    <th className="py-3 px-3.5">#</th>
                    <th className="py-3 px-3.5">Product Name</th>
                    <th className="py-3 px-3.5 text-right">Purchase Price (₹)</th>
                    <th className="py-3 px-3.5 text-right">Selling Price (₹)</th>
                    <th className="py-3 px-3.5 text-right">Profit / Unit (₹)</th>
                    <th className="py-3 px-3.5 text-right">Qty Sold</th>
                    <th className="py-3 px-3.5 text-right">Total Profit (₹)</th>
                    <th className="py-3 px-3.5 text-right">Margin (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-border/60 bg-white">
                  {filteredProfitTable.map((p, idx) => {
                    const isHighest = highestProfit?.product_name === p.product_name;
                    const isLowest = lowestProfit?.product_name === p.product_name;
                    return (
                      <tr
                        key={p.product_name}
                        className={`hover:bg-sand/30 transition ${
                          isHighest ? 'bg-emerald-50/60 font-semibold' : isLowest ? 'bg-amber-50/60' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                        <td className="py-2.5 px-3.5 text-slate-900 font-medium">
                          {p.product_name}
                          {isHighest && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                              ★ Highest Profit
                            </span>
                          )}
                          {isLowest && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              ▼ Lowest Profit
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-slate-600">
                          ₹{p.purchase_price.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-slate-800">
                          ₹{p.selling_price.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-800">
                          ₹{p.profit_per_unit.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-forest">
                          {p.quantity_sold.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-extrabold text-emerald-800">
                          ₹{p.total_product_profit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] ${
                              p.profit_margin_pct >= 25
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.profit_margin_pct >= 15
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {p.profit_margin_pct}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* FACTOR 2: BEST & WORST-SELLING PRODUCTS */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-white border border-sand-border p-6 sm:p-8 shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-sand-border gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                <span className="text-xs font-extrabold uppercase tracking-widest text-blue-900">
                  Factor 2 of 2
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-forest-deep mt-1">
                Best &amp; Worst-Selling Products Analysis
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Product sales volume ranking · Fast-moving vs. slow-moving classification · Customer velocity comparison
              </p>
            </div>
          </div>

          {/* Factor 2 Highlights: Best & Worst Sellers */}
          <div className="grid md:grid-cols-2 gap-5">
            {/* Best Seller Card */}
            {bestSeller && (
              <div className="rounded-2xl border-2 border-blue-300 bg-blue-50/50 p-5 space-y-3 shadow-subtle">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-blue-700 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" /> Best-Selling Product (#1)
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-200 text-blue-900 font-mono">
                    {bestSeller.sales_share_pct}% Volume Share
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-blue-950">
                    {bestSeller.product_name}
                  </h3>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white/80 p-2 rounded-xl border border-blue-200">
                      <span className="text-ink-muted text-[10px] block">Units Sold</span>
                      <strong className="text-blue-900 font-extrabold text-sm">
                        {bestSeller.quantity_sold.toLocaleString()}
                      </strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-blue-200">
                      <span className="text-ink-muted text-[10px] block">Velocity</span>
                      <strong className="text-emerald-700 font-bold text-sm">Fast-Moving</strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-blue-200">
                      <span className="text-ink-muted text-[10px] block">Total Sales Value</span>
                      <strong className="text-blue-950 font-bold text-sm">
                        ₹{bestSeller.total_revenue.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Worst Seller Card */}
            {worstSeller && (
              <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/50 p-5 space-y-3 shadow-subtle">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-rose-700 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5" /> Worst-Selling Product
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-200 text-rose-900 font-mono">
                    {worstSeller.sales_share_pct}% Volume Share
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-rose-950">
                    {worstSeller.product_name}
                  </h3>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-white/80 p-2 rounded-xl border border-rose-200">
                      <span className="text-ink-muted text-[10px] block">Units Sold</span>
                      <strong className="text-rose-900 font-extrabold text-sm">
                        {worstSeller.quantity_sold.toLocaleString()}
                      </strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-rose-200">
                      <span className="text-ink-muted text-[10px] block">Velocity</span>
                      <strong className="text-rose-700 font-bold text-sm">Slow-Moving</strong>
                    </div>
                    <div className="bg-white/80 p-2 rounded-xl border border-rose-200">
                      <span className="text-ink-muted text-[10px] block">Total Sales Value</span>
                      <strong className="text-rose-950 font-bold text-sm">
                        ₹{worstSeller.total_revenue.toLocaleString('en-IN')}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sales Comparison Bar Chart */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-forest-deep flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-forest" />
                Product Sales Comparison (Top 15 Products by Units Sold)
              </h3>
              <span className="text-[11px] text-ink-muted">Quantity Sold</span>
            </div>

            <div className="h-72 w-full rounded-2xl bg-sand/30 border border-sand-border p-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.factor_2_sales_performance.chart_data}
                  margin={{ top: 10, right: 10, left: 10, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2D9C8" />
                  <XAxis
                    dataKey="product_name"
                    interval={0}
                    angle={-35}
                    textAnchor="end"
                    tick={{ fontSize: 10, fill: '#334155' }}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
                  <Tooltip
                    formatter={(val: any) => [`${Number(val).toLocaleString()} units`, 'Quantity Sold']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #D1D5DB', fontSize: 12 }}
                  />
                  <Bar dataKey="quantity_sold" name="Quantity Sold" radius={[6, 6, 0, 0]}>
                    {data.factor_2_sales_performance.chart_data.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.movement_status === 'Fast-Moving'
                            ? '#2563EB'
                            : entry.movement_status === 'Slow-Moving'
                            ? '#DC2626'
                            : '#78947B'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Product Sales Ranking Table */}
          <div className="space-y-3 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-forest-deep">
                Product Sales Ranking Table ({filteredSalesTable.length} products)
              </h3>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={salesSearch}
                    onChange={(e) => setSalesSearch(e.target.value)}
                    placeholder="Search product..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                </div>

                <select
                  value={salesSortBy}
                  onChange={(e) => setSalesSortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-medium"
                >
                  <option value="rank">Sort by Sales Rank (#1 Top Seller)</option>
                  <option value="quantity">Sort by Quantity Sold</option>
                  <option value="share">Sort by Volume Share (%)</option>
                  <option value="revenue">Sort by Sales Turnover</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sand-border">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-sand/70 border-b border-sand-border text-forest-deep font-bold">
                    <th className="py-3 px-3.5">Rank</th>
                    <th className="py-3 px-3.5">Product Name</th>
                    <th className="py-3 px-3.5 text-right">Quantity Sold</th>
                    <th className="py-3 px-3.5 text-right">Volume Share (%)</th>
                    <th className="py-3 px-3.5 text-center">Movement Status</th>
                    <th className="py-3 px-3.5 text-right">Total Turnover (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-border/60 bg-white">
                  {filteredSalesTable.map((p) => {
                    const isTop = p.sales_rank === 1;
                    const isWorst = worstSeller?.product_name === p.product_name;
                    return (
                      <tr
                        key={p.product_name}
                        className={`hover:bg-sand/30 transition ${
                          isTop ? 'bg-blue-50/60 font-semibold' : isWorst ? 'bg-rose-50/60' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5 font-bold font-mono">
                          <span
                            className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs ${
                              isTop
                                ? 'bg-blue-600 text-white font-extrabold'
                                : (p.sales_rank || 0) <= 3
                                ? 'bg-slate-200 text-slate-800'
                                : 'text-slate-500'
                            }`}
                          >
                            {p.sales_rank}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-900 font-medium">
                          {p.product_name}
                          {isTop && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">
                              ★ Top Best-Seller
                            </span>
                          )}
                          {isWorst && (
                            <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                              ▼ Worst Seller
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-extrabold text-blue-900">
                          {p.quantity_sold.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-700">
                          {p.sales_share_pct}%
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              p.movement_status === 'Fast-Moving'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : p.movement_status === 'Slow-Moving'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {p.movement_status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-slate-800 font-bold">
                          ₹{p.total_revenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* BUSINESS RECOMMENDATIONS */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-forest text-sand-warm p-6 sm:p-8 shadow-card space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent-green" />
              <span className="text-xs font-extrabold uppercase tracking-widest text-accent-green">
                Grounded Supermarket Strategy
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-sand mt-1">
              Data-Driven Business Recommendations
            </h2>
            <p className="text-xs text-sand/80 mt-0.5">
              Actionable operational steps derived exclusively from your product profitability and sales volume calculations.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {data.recommendations.map((rec, i) => (
              <div
                key={i}
                className="rounded-2xl bg-forest-deep/80 border border-forest-border/60 p-5 space-y-2 hover:border-accent-green/50 transition shadow-subtle"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-forest text-accent-green border border-forest-border">
                    {rec.category}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-sand">
                  {rec.title}
                </h3>
                <p className="text-xs text-sand/80 leading-relaxed">
                  {rec.recommendation}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
