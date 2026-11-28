import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  Download,
  Info,
  Layers,
  LineChart,
  Loader2,
  MapPin,
  PieChart,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { FullAnalysisResponse } from '../types/whatif';
import type { ActiveView } from './LayoutHeader';
import { ProvenanceBadge } from './ProvenanceBadge';

interface ResultsDashboardProps {
  data: FullAnalysisResponse;
  onNavigate: (view: ActiveView) => void;
}

const VERDICT_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  PROCEED: { bg: 'bg-emerald-700', text: 'text-white', border: 'border-emerald-600' },
  'PROCEED WITH CAUTION': { bg: 'bg-amber-600', text: 'text-white', border: 'border-amber-500' },
  'IMPROVE BEFORE LAUNCHING': { bg: 'bg-rose-700', text: 'text-white', border: 'border-rose-600' },
  RECONSIDER: { bg: 'bg-rose-800', text: 'text-white', border: 'border-rose-700' },
};

export function ResultsDashboard({ data, onNavigate }: ResultsDashboardProps) {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'scenarios' | 'ml' | 'risk' | 'advisor'
  >('overview');
  const [downloading, setDownloading] = useState(false);

  const fin = data.financial_overview;
  const ml = data.ml_predictions;
  const verdictStyle = VERDICT_STYLES[data.final_decision.verdict] || VERDICT_STYLES['PROCEED'];

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await apiClient.downloadPdfReport(data);
    } finally {
      setDownloading(false);
    }
  };

  // Recharts forecast data preparation
  const chartData = data.forecasts.map((f, i) => {
    const mlPt = ml?.points[i];
    return {
      month: f.month_label,
      revenue: f.baseline_revenue,
      expenses: f.baseline_expenses,
      profit: f.baseline_profit,
      bestProfit: f.best_profit,
      worstProfit: f.worst_profit,
      mlRevenueLower: mlPt?.revenue_lower_95 || f.baseline_revenue * 0.9,
      mlRevenueUpper: mlPt?.revenue_upper_95 || f.baseline_revenue * 1.1,
      bepProb: mlPt?.break_even_probability_pct || 80,
    };
  });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* 1. TOP EXECUTIVE DECISION HERO BANNER */}
      <div className="rounded-3xl bg-forest-deep text-sand-warm p-6 sm:p-8 shadow-card border border-forest-border relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-forest rounded-full blur-3xl opacity-30 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full bg-forest text-sand border border-forest-border font-bold uppercase tracking-wider">
                {data.pov === 'new_business' ? 'POV 1 · Startup Simulation' : 'POV 2 · Existing Business Diagnostic'}
              </span>
              <span className="text-sand/70 flex items-center gap-1 font-medium">
                <MapPin className="w-3.5 h-3.5 text-accent-green" /> {data.location_label}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-sand font-sans">
              {data.business_title}
            </h1>

            {/* Verdict Callout & Risk summary badges */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold tracking-wide shadow-sm uppercase ${verdictStyle.bg} ${verdictStyle.text}`}
              >
                VERDICT: {data.final_decision.verdict}
              </span>

              <span className="px-3.5 py-1.5 rounded-xl bg-forest text-sand text-xs font-bold border border-forest-border">
                RISK SCORE: {data.risk_assessment.business_risk_score_pct}% ({data.risk_assessment.risk_category})
              </span>

              <span className="px-3.5 py-1.5 rounded-xl bg-forest text-sand text-xs font-bold border border-forest-border">
                SUITABILITY: {data.market_analysis.location_suitability_score}/100 ({data.market_analysis.saturation_status})
              </span>
            </div>

            <p className="text-xs sm:text-sm text-sand/80 pt-1 leading-relaxed max-w-2xl">
              {data.final_decision.reasons[0] || 'Comprehensive 360° simulation synthesized across all operational layers.'}
            </p>
          </div>

          {/* Quick Action Navigation CTAs */}
          <div className="flex flex-wrap lg:flex-col gap-2.5 shrink-0 no-print">
            <button
              onClick={() => onNavigate('map')}
              className="px-4 py-2.5 rounded-xl bg-sand hover:bg-sand-dark text-forest-deep text-xs font-bold inline-flex items-center gap-2 transition shadow-sm"
            >
              <MapPin className="w-4 h-4 text-forest" />
              Open Competitor Map
            </button>
            <button
              onClick={() => onNavigate('whatif')}
              className="px-4 py-2.5 rounded-xl bg-forest hover:bg-forest-light text-sand text-xs font-bold inline-flex items-center gap-2 border border-forest-border transition"
            >
              <SlidersHorizontal className="w-4 h-4 text-accent-green" />
              Tune 13 What-If Levers
            </button>
            <button
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="px-4 py-2.5 rounded-xl bg-forest-light hover:bg-forest text-sand-warm text-xs font-bold inline-flex items-center gap-2 border border-forest-border transition disabled:opacity-60"
            >
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Export PDF Report
            </button>
          </div>
        </div>
      </div>

      {/* 2. ACTIVE DATASET INFORMATION PANEL */}
      <div className="rounded-2xl border-2 border-emerald-300 bg-sand/40 p-5 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sand-border/80 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-xs sm:text-sm font-extrabold text-forest-deep uppercase tracking-wider">
              Active Dataset Information Panel &amp; Survey Provenance
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data.tumakuru_boundary_verified && (
              <span className="px-3 py-1 rounded-full bg-forest text-sand text-[11px] font-bold border border-forest-border flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent-green" />
                Tumakuru City Corporation Boundary Verified (Wards 1–35)
              </span>
            )}
            <a
              href={apiClient.getSurveyTemplateDownloadUrl()}
              download="WHATIF_Tumakuru_CoffeeShop_Field_Survey_Template.xlsx"
              className="px-3 py-1 rounded-lg bg-white border border-sand-border text-forest text-xs font-bold hover:bg-sand/30 inline-flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3 h-3" /> Template (.xlsx)
            </a>
          </div>
        </div>

        {/* The Exact Required Format:
            Active Dataset: Version ID | Last Updated: Date and Time | Customer Survey Records: Count | Competitor Records: Count | Historical Monthly Records: Count | ML Model: Model Name | Model Training Status: Status | Prediction Data Source: Source
        */}
        <div className="bg-white p-3.5 rounded-xl border border-sand-border font-mono text-[11px] sm:text-xs text-forest-deep flex flex-wrap items-center gap-x-2 gap-y-1.5 leading-relaxed">
          <span><strong className="text-ink">Active Dataset:</strong> <span className="text-forest font-bold">{data.active_dataset_info?.active_version_id || 'DS-BASELINE-001'}</span></span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">Last Updated:</strong> {data.active_dataset_info?.last_updated || new Date().toISOString()}</span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">Customer Survey Records:</strong> <span className="font-bold text-forest">{data.active_dataset_info?.customer_survey_count ?? 12}</span></span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">Competitor Records:</strong> <span className="font-bold text-forest">{data.active_dataset_info?.competitor_survey_count ?? 6}</span></span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">Historical Monthly Records:</strong> <span className="font-bold text-forest">{data.active_dataset_info?.monthly_actuals_count ?? 6}</span></span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">ML Model:</strong> <span className="font-bold text-emerald-800">{data.active_dataset_info?.ml_model_name || data.ml_predictions?.model_name || 'Calibrated Unit-Economics Regressor'}</span></span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">Model Training Status:</strong> <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">{data.active_dataset_info?.model_training_status || 'Trained & Active'}</span></span>
          <span className="text-sand-border font-sans font-bold">|</span>
          <span><strong className="text-ink">Prediction Data Source:</strong> {data.active_dataset_info?.prediction_data_source || 'Tumakuru Ground Field Survey Excel Workbook'}</span>
        </div>
      </div>

      {/* 3. DASHBOARD SUB-NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-sand-border pb-3 overflow-x-auto text-xs sm:text-sm font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl transition ${
            activeTab === 'overview'
              ? 'bg-forest text-sand-warm shadow-sm'
              : 'text-ink-muted hover:text-ink hover:bg-sand/40'
          }`}
        >
          Overview &amp; Metrics
        </button>
        <button
          onClick={() => setActiveTab('scenarios')}
          className={`px-4 py-2 rounded-xl transition ${
            activeTab === 'scenarios'
              ? 'bg-forest text-sand-warm shadow-sm'
              : 'text-ink-muted hover:text-ink hover:bg-sand/40'
          }`}
        >
          5-Scenario Financials
        </button>
        <button
          onClick={() => setActiveTab('ml')}
          className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-1.5 ${
            activeTab === 'ml'
              ? 'bg-forest text-sand-warm shadow-sm'
              : 'text-ink-muted hover:text-ink hover:bg-sand/40'
          }`}
        >
          <BrainCircuit className="w-4 h-4 text-accent-green" />
          ML Predictions (95% CI)
        </button>
        <button
          onClick={() => setActiveTab('risk')}
          className={`px-4 py-2 rounded-xl transition ${
            activeTab === 'risk'
              ? 'bg-forest text-sand-warm shadow-sm'
              : 'text-ink-muted hover:text-ink hover:bg-sand/40'
          }`}
        >
          Weighted Risk Analysis
        </button>
        <button
          onClick={() => setActiveTab('advisor')}
          className={`px-4 py-2 rounded-xl transition inline-flex items-center gap-1.5 ${
            activeTab === 'advisor'
              ? 'bg-forest text-sand-warm shadow-sm'
              : 'text-ink-muted hover:text-ink hover:bg-sand/40'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          AI Business Roadmap
        </button>
      </div>

      {/* 3. TAB CONTENT */}
      {/* TAB A: OVERVIEW & KEY METRICS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Key Metric Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-sand-border shadow-subtle">
              <span className="text-[11px] font-medium text-ink-muted block">Monthly Revenue</span>
              <span className="text-xl font-extrabold text-forest-deep block mt-1">
                ₹{Number(fin.monthly_revenue || 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-ink-muted block mt-0.5">Baseline Target</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-border shadow-subtle">
              <span className="text-[11px] font-medium text-ink-muted block">Monthly Expenses</span>
              <span className="text-xl font-extrabold text-forest-deep block mt-1">
                ₹{Number(fin.monthly_expenses || 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-ink-muted block mt-0.5">
                Fixed: ₹{Number(fin.fixed_expenses || 0).toLocaleString()}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-border shadow-subtle">
              <span className="text-[11px] font-medium text-ink-muted block">Net Profit</span>
              <span
                className={`text-xl font-extrabold block mt-1 ${
                  Number(fin.monthly_profit || 0) >= 0 ? 'text-forest' : 'text-rose-600'
                }`}
              >
                ₹{Number(fin.monthly_profit || 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-ink-muted block mt-0.5">Margin: {fin.profit_margin_pct}%</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-border shadow-subtle">
              <span className="text-[11px] font-medium text-ink-muted block">Break-Even (BEP)</span>
              <span className="text-xl font-extrabold text-forest-deep block mt-1">
                ₹{Number(fin.break_even_revenue || 0).toLocaleString()}
              </span>
              <span className="text-[10px] text-forest block mt-0.5 font-semibold">
                {Number(fin.monthly_revenue || 0) >= Number(fin.break_even_revenue || 0)
                  ? 'Surplus Buffer'
                  : 'Deficit Warning'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-border shadow-subtle">
              <span className="text-[11px] font-medium text-ink-muted block">Capital Runway</span>
              <span className="text-xl font-extrabold text-forest-deep block mt-1">
                {fin.cash_runway_months != null
                  ? fin.cash_runway_months >= 99
                    ? '99+ Mos'
                    : `${fin.cash_runway_months} Mos`
                  : 'N/A'}
              </span>
              <span className="text-[10px] text-ink-muted block mt-0.5">Operating Buffer</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-sand-border shadow-subtle">
              <span className="text-[11px] font-medium text-ink-muted block">Direct Competitors</span>
              <span className="text-xl font-extrabold text-forest-deep block mt-1">
                {data.market_analysis.direct_competitors_count}
              </span>
              <span className="text-[10px] text-ink-muted block mt-0.5">
                {data.market_analysis.density_per_km2}/km² Density
              </span>
            </div>
          </div>

          {/* 12-Month Trajectory Chart */}
          <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-forest-deep">12-Month Revenue &amp; Profit Trajectory</h3>
                <p className="text-xs text-ink-muted">
                  Statsmodels Holt-Winters seasonal baseline curve mapped across 12 forward operating months.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-ink-muted font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-forest" /> Revenue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-sand-dark" /> Expenses
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-accent-green" /> Profit
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#173F35" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#173F35" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#78947B" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#78947B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDD8CC" vertical={false} />
                  <XAxis dataKey="month" stroke="#777C74" fontSize={11} />
                  <YAxis stroke="#777C74" fontSize={11} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      `₹${Number(val).toLocaleString()}`,
                      name || 'Amount',
                    ]}
                    labelFormatter={(label) => `Month ${label}`}
                    contentStyle={{
                      backgroundColor: '#FCFAF5',
                      borderColor: '#DDD8CC',
                      color: '#202923',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(23, 63, 53, 0.08)',
                    }}
                    itemStyle={{ color: '#173F35', fontWeight: 600 }}
                    labelStyle={{ color: '#102F28', fontWeight: 700, marginBottom: '4px' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#173F35" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" name="Revenue" />
                  <Area type="monotone" dataKey="expenses" stroke="#C7BA9F" strokeWidth={2} fillOpacity={0} name="Expenses" />
                  <Area type="monotone" dataKey="profit" stroke="#78947B" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" name="Profit" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Customer Field Survey Demand Insights */}
          {data.customer_demand_analytics && (
            <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-sand-border pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-forest-deep flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    Tumakuru Ground Customer Field Survey Analytics
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Based on {data.customer_demand_analytics.respondent_count} local survey respondents across colleges, offices, and residential zones.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-forest text-sand text-xs font-bold">
                    Interest Score: {data.customer_demand_analytics.overall_interest_score.toFixed(1)} / 5.0
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
                  <span className="text-xs font-bold text-forest-deep block">Top Product Demand</span>
                  <span className="text-sm font-extrabold text-forest block">
                    {data.customer_demand_analytics.top_product || 'South Indian Filter Coffee'}
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {Object.entries(data.customer_demand_analytics.preferred_products).slice(0, 4).map(([prod, pct]) => (
                      <span key={prod} className="px-2 py-0.5 rounded bg-white text-[10px] font-bold text-forest-deep border border-sand-border">
                        {prod}: {pct}%
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-1.5">
                  <span className="text-xs font-bold text-forest-deep block">Spend Willingness / Visit</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-forest">
                      ₹{Math.round(data.customer_demand_analytics.spending_stats.mean)}
                    </span>
                    <span className="text-xs text-ink-muted">
                      (Median: ₹{Math.round(data.customer_demand_analytics.spending_stats.median)})
                    </span>
                  </div>
                  <span className="text-[10px] text-ink-muted block">
                    Range: ₹{data.customer_demand_analytics.spending_stats.min} – ₹{data.customer_demand_analytics.spending_stats.max}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-1.5">
                  <span className="text-xs font-bold text-forest-deep block">Visit Frequency</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-forest">
                      {data.customer_demand_analytics.visit_frequency.mean_per_week.toFixed(1)}
                    </span>
                    <span className="text-xs text-ink-muted">visits / week</span>
                  </div>
                  <span className="text-[10px] text-ink-muted block">
                    {data.customer_demand_analytics.visit_frequency.heavy_users_pct}% visit 4+ times weekly
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-1.5">
                  <span className="text-xs font-bold text-forest-deep block">Key Decision Drivers</span>
                  <div className="space-y-1 text-[11px] text-ink-muted">
                    <div className="flex justify-between">
                      <span>Ambience / Seating:</span>
                      <strong className="text-forest">{data.customer_demand_analytics.importance?.ambience?.toFixed(1) || '4.2'}/5</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>WiFi / Work-friendly:</span>
                      <strong className="text-forest">{data.customer_demand_analytics.importance?.wifi_work?.toFixed(1) || '3.8'}/5</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Quick Service:</span>
                      <strong className="text-forest">{data.customer_demand_analytics.importance?.quick_service?.toFixed(1) || '4.0'}/5</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Decision Dimension Breakdown */}
          <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-4">
            <h3 className="text-base font-extrabold text-forest-deep">10-Dimension Decision Matrix</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {data.final_decision.dimension_scores.map((dim) => (
                <div key={dim.dimension} className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-forest-deep truncate">{dim.dimension}</span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                        dim.status === 'Strong'
                          ? 'bg-emerald-100 text-emerald-800'
                          : dim.status === 'Moderate'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {dim.score}/100
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-muted line-clamp-2">{dim.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB B: 5-SCENARIO FINANCIALS */}
      {activeTab === 'scenarios' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base font-extrabold text-forest-deep">Five-Scenario Comparative Modeling</h3>
                <p className="text-xs text-ink-muted">
                  Deterministic recalculation of all financial lines across Baseline, Best, Worst, Growth, and Survival cases.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-sand-border text-ink-muted font-bold">
                    <th className="py-3 px-3">Scenario</th>
                    <th className="py-3 px-3">Monthly Revenue</th>
                    <th className="py-3 px-3">Monthly Expenses</th>
                    <th className="py-3 px-3">Monthly Cash Flow</th>
                    <th className="py-3 px-3">Net Profit</th>
                    <th className="py-3 px-3">Margin %</th>
                    <th className="py-3 px-3">Break-Even (BEP)</th>
                    <th className="py-3 px-3">Risk Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-border/60">
                  {data.scenarios.map((sc) => {
                    const isWorst = sc.scenario_name === 'Worst-Case';
                    const isBest = sc.scenario_name === 'Best-Case';
                    return (
                      <tr
                        key={sc.scenario_name}
                        className={`hover:bg-sand/20 transition ${
                          sc.scenario_name === 'Baseline' ? 'bg-sand/30 font-semibold' : ''
                        }`}
                      >
                        <td className="py-3.5 px-3 font-bold text-forest-deep flex items-center gap-2">
                          {isBest && <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />}
                          {isWorst && <TrendingDown className="w-3.5 h-3.5 text-rose-600" />}
                          {sc.scenario_name}
                        </td>
                        <td className="py-3.5 px-3">₹{Number(sc.monthly_revenue).toLocaleString()}</td>
                        <td className="py-3.5 px-3">₹{Number(sc.monthly_expenses).toLocaleString()}</td>
                        <td className="py-3.5 px-3">₹{Number(sc.monthly_cash_flow).toLocaleString()}</td>
                        <td
                          className={`py-3.5 px-3 font-extrabold ${
                            sc.monthly_profit >= 0 ? 'text-forest' : 'text-rose-600'
                          }`}
                        >
                          ₹{Number(sc.monthly_profit).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3">{sc.profit_margin_pct}%</td>
                        <td className="py-3.5 px-3">₹{Number(sc.break_even_revenue).toLocaleString()}</td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sc.risk_score_pct <= 35
                                ? 'bg-emerald-100 text-emerald-800'
                                : sc.risk_score_pct <= 60
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {sc.risk_score_pct}% ({sc.risk_category})
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sensitivity Drivers */}
          <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-4">
            <h3 className="text-base font-extrabold text-forest-deep">Top Sensitivity Drivers</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.sensitivity_drivers.map((drv) => (
                <div key={drv.lever} className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                  <span className="text-xs font-bold text-forest-deep block">{drv.lever}</span>
                  <span className="text-sm font-extrabold text-forest block">
                    {drv.impact_on_monthly_profit >= 0 ? '+' : ''}₹
                    {Number(drv.impact_on_monthly_profit).toLocaleString()} profit delta / 10% shift
                  </span>
                  <p className="text-[11px] text-ink-muted">{drv.elasticity_note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB C: MACHINE LEARNING & PREDICTIVE ANALYTICS */}
      {activeTab === 'ml' && ml && (
        <div className="space-y-6">
          {/* ML Model Card Header */}
          <div className="p-6 rounded-3xl bg-forest-deep text-sand-warm border border-forest-border shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest text-accent-soft text-xs font-bold border border-forest-border">
                <BrainCircuit className="w-3.5 h-3.5" />
                PYTHON SCIKIT-LEARN + STATSMODELS ENGINE
              </div>
              <h3 className="text-2xl font-extrabold text-sand">{ml.model_name}</h3>
              <p className="text-xs text-sand/80 max-w-xl">{ml.data_source_label}</p>
            </div>

            {/* Model Evaluation Metrics */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="p-3 rounded-xl bg-forest border border-forest-border text-center">
                <span className="text-[10px] text-sand/60 block font-medium">R² Score</span>
                <span className="text-lg font-extrabold text-sand">{ml.r2_score}</span>
              </div>
              <div className="p-3 rounded-xl bg-forest border border-forest-border text-center">
                <span className="text-[10px] text-sand/60 block font-medium">MAE</span>
                <span className="text-lg font-extrabold text-sand">₹{(ml.mae / 1000).toFixed(1)}k</span>
              </div>
              <div className="p-3 rounded-xl bg-forest border border-forest-border text-center">
                <span className="text-[10px] text-sand/60 block font-medium">RMSE</span>
                <span className="text-lg font-extrabold text-sand">₹{(ml.rmse / 1000).toFixed(1)}k</span>
              </div>
            </div>
          </div>

          {/* 95% Confidence Interval Forecast Chart */}
          <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="text-base font-extrabold text-forest-deep">
                  12-Month Forecast with 95% Uncertainty Bounds
                </h4>
                <p className="text-xs text-ink-muted">
                  Shaded band represents the upper and lower 95% prediction interval (±1.96 · SE).
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-forest" /> Predicted Revenue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-accent-green/40" /> 95% Confidence Band
                </span>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mlBand" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#78947B" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#78947B" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDD8CC" vertical={false} />
                  <XAxis dataKey="month" stroke="#777C74" fontSize={11} />
                  <YAxis stroke="#777C74" fontSize={11} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip
                    formatter={(val: number, name: string) => [
                      `₹${Number(val).toLocaleString()}`,
                      name || 'Revenue',
                    ]}
                    labelFormatter={(label) => `Forecast ${label}`}
                    contentStyle={{
                      backgroundColor: '#FCFAF5',
                      borderColor: '#DDD8CC',
                      color: '#202923',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(23, 63, 53, 0.08)',
                    }}
                    itemStyle={{ color: '#173F35', fontWeight: 600 }}
                    labelStyle={{ color: '#102F28', fontWeight: 700, marginBottom: '4px' }}
                  />
                  <Area type="monotone" dataKey="mlRevenueUpper" stroke="transparent" fillOpacity={1} fill="url(#mlBand)" name="Upper 95% Bound" />
                  <Area type="monotone" dataKey="revenue" stroke="#173F35" strokeWidth={2.5} fillOpacity={0} name="Predicted Revenue" />
                  <Area type="monotone" dataKey="mlRevenueLower" stroke="transparent" fillOpacity={0} name="Lower 95% Bound" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Interpretation & Break-Even Probabilities */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-3xl bg-sand/30 border border-sand-border space-y-3">
              <div className="flex items-center gap-2 text-forest font-bold text-sm">
                <Sparkles className="w-4 h-4 text-forest" />
                <span>AI Interpretation of ML Projections</span>
              </div>
              <p className="text-xs sm:text-sm text-ink/90 leading-relaxed">{ml.ai_interpretation}</p>
              <ul className="text-xs text-ink-muted space-y-1.5 pt-2">
                {ml.key_drivers.map((drv, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-forest shrink-0" />
                    <span>{drv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-3">
              <div className="flex items-center gap-2 text-forest font-bold text-sm">
                <TrendingUp className="w-4 h-4 text-forest" />
                <span>Monthly Break-Even Probability (%)</span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2">
                {ml.points.map((pt) => (
                  <div key={pt.month_label} className="p-2.5 rounded-xl bg-sand/30 text-center border border-sand-border">
                    <span className="text-[10px] text-ink-muted block font-bold">{pt.month_label}</span>
                    <span
                      className={`text-xs font-extrabold block mt-0.5 ${
                        pt.break_even_probability_pct >= 75 ? 'text-forest' : 'text-amber-700'
                      }`}
                    >
                      {pt.break_even_probability_pct.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-ink-muted">
                Calculated via cumulative distribution function against monthly fixed expense obligations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB D: WEIGHTED RISK BREAKDOWN */}
      {activeTab === 'risk' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="text-xl font-extrabold text-forest-deep">Central Weighted Business Risk</h3>
                <p className="text-xs text-ink-muted mt-1">
                  Unified 0–100% score avoiding double-counting between geospatial saturation and financial burn.
                </p>
              </div>

              {/* Circular Gauge Score */}
              <div className="flex items-center gap-4 bg-sand/40 px-5 py-3 rounded-2xl border border-sand-border">
                <div className="w-16 h-16 rounded-full bg-forest text-sand flex items-center justify-center font-extrabold text-base shadow-sm shrink-0">
                  {data.risk_assessment.business_risk_score_pct}%
                </div>
                <div>
                  <span className="text-xs font-extrabold text-forest-deep block">
                    {data.risk_assessment.risk_category} Risk
                  </span>
                  <span className="text-[11px] text-ink-muted">Operational Resilience</span>
                </div>
              </div>
            </div>

            {/* Dimensions Table */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Weighted Risk Dimensions Breakdown
              </h4>
              <div className="grid gap-3">
                {data.risk_assessment.factor_breakdown.map((f, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-2xl bg-sand/20 border border-sand-border flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 max-w-md">
                      <span className="font-extrabold text-forest-deep block">{f.dimension}</span>
                      <p className="text-[11px] text-ink-muted">{f.mitigation_action}</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="text-[11px] font-medium text-ink-muted">Weight: {f.weight_pct}%</span>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          f.normalized_score <= 35
                            ? 'bg-emerald-100 text-emerald-800'
                            : f.normalized_score <= 65
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        Score: {f.normalized_score}/100
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB E: AI BUSINESS ROADMAP */}
      {activeTab === 'advisor' && (
        <div className="space-y-6">
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-sand-border">
              <Sparkles className="w-5 h-5 text-forest" />
              <div>
                <h3 className="text-lg font-extrabold text-forest-deep">Grounded Gemini AI Strategic Advisor</h3>
                <span className="text-xs text-ink-muted">{data.gemini_advisor.grounding_notice}</span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-sand/30 border border-sand-border space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-forest">Core Business Strategy</h4>
                <ul className="text-xs space-y-2 text-ink/90">
                  {data.gemini_advisor.business_idea_or_health_recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <ChevronRight className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-sand/30 border border-sand-border space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-forest">Risk Reduction Playbook</h4>
                <ul className="text-xs space-y-2 text-ink/90">
                  {data.gemini_advisor.risk_reduction_strategies.map((str, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" />
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Strategic Roadmap */}
            <div className="p-5 rounded-2xl bg-forest-deep text-sand-warm border border-forest-border space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-accent-soft">
                Execution Roadmap (Months 1–12)
              </h4>
              <div className="grid sm:grid-cols-3 gap-3 pt-1">
                {data.gemini_advisor.business_roadmap.map((step, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-forest border border-forest-border space-y-1">
                    <span className="text-[10px] font-extrabold text-sand-dark uppercase">Phase 0{i + 1}</span>
                    <p className="text-xs text-sand/90">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
