import React from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, ArrowRight, Compass } from 'lucide-react';
import type { FullAnalysisResponse } from '../types/whatif';

const BAND_COLORS: Record<string, string> = {
  'Very Low': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Low: 'bg-emerald-50 text-forest border-accent-green/40',
  Moderate: 'bg-amber-100 text-amber-900 border-amber-300',
  High: 'bg-orange-100 text-orange-900 border-orange-300',
  'Very High': 'bg-rose-100 text-rose-900 border-rose-300',
};

export function RiskAssessmentPanel({ risk }: { risk: FullAnalysisResponse['risk_assessment'] }) {
  const bands = [
    { range: '0–20%', label: 'Very Low' },
    { range: '21–40%', label: 'Low' },
    { range: '41–60%', label: 'Moderate' },
    { range: '61–80%', label: 'High' },
    { range: '81–100%', label: 'Very High' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Risk Gauge Banner */}
      <div className="rounded-3xl bg-forest-deep text-sand-warm p-6 sm:p-8 shadow-card border border-forest-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest text-accent-soft text-xs font-bold border border-forest-border uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" />
            Central Business Risk Assessment (Weighted Model)
          </div>

          <div className="flex items-baseline gap-4">
            <div className="text-3xl sm:text-4xl font-extrabold text-sand">
              RISK SCORE: <span className="text-accent-soft">{risk.business_risk_score_pct}%</span>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${BAND_COLORS[risk.risk_category]}`}>
              {risk.risk_category} Risk
            </span>
          </div>

          <p className="text-xs text-sand/80 leading-relaxed">{risk.disclaimer}</p>
        </div>

        {/* Non-Double Counted Split Card */}
        <div className="bg-forest rounded-2xl border border-forest-border p-5 text-xs space-y-2.5 min-w-[280px]">
          <div className="font-extrabold text-sand uppercase tracking-wider text-[11px]">
            Risk Contribution Split
          </div>
          <div className="flex justify-between items-center text-sand/90">
            <span>Location &amp; Competition (32%):</span>
            <span className="font-extrabold text-sand">{risk.location_and_competition_contribution_pct}%</span>
          </div>
          <div className="flex justify-between items-center text-sand/90">
            <span>Financial, Product &amp; Ops (68%):</span>
            <span className="font-extrabold text-sand">{risk.core_and_financial_contribution_pct}%</span>
          </div>
        </div>
      </div>

      {/* 5 Risk Tiers */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {bands.map((b) => (
          <div
            key={b.label}
            className={`rounded-2xl p-3.5 text-center border text-xs font-bold transition ${BAND_COLORS[b.label]} ${
              risk.risk_category === b.label ? 'ring-2 ring-forest-deep shadow-md scale-102' : 'opacity-60'
            }`}
          >
            <div className="text-[11px] opacity-80">{b.range}</div>
            <div className="font-extrabold mt-0.5">{b.label}</div>
          </div>
        ))}
      </div>

      {/* Risk Factors Breakdown Table */}
      <div className="rounded-3xl bg-white border border-sand-border p-6 sm:p-8 shadow-subtle space-y-5">
        <div>
          <h3 className="text-lg font-extrabold text-forest-deep">Transparent Indicator Breakdown</h3>
          <p className="text-xs text-ink-muted">
            All 5 weighted dimensions with normalized scores and recommended mitigation actions.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-sand-border text-ink-muted font-bold">
                <th className="py-3 px-3">Dimension</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Observed Indicator</th>
                <th className="py-3 px-3">Weight</th>
                <th className="py-3 px-3">Score</th>
                <th className="py-3 px-3">Mitigation Playbook</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-border/60">
              {risk.factor_breakdown.map((f, i) => (
                <tr key={i} className="hover:bg-sand/20 transition">
                  <td className="py-3.5 px-3 font-bold text-forest-deep">{f.dimension}</td>
                  <td className="py-3.5 px-3 font-semibold text-ink-muted">{f.category}</td>
                  <td className="py-3.5 px-3">{f.raw_indicator}</td>
                  <td className="py-3.5 px-3">{f.weight_pct}%</td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        f.normalized_score <= 35
                          ? 'bg-emerald-100 text-emerald-800'
                          : f.normalized_score <= 65
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {f.normalized_score}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-3 max-w-xs text-ink-muted leading-relaxed">{f.mitigation_action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Contributors & Recommendations */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-sand/30 border border-sand-border space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-forest">Top Risk Contributors</h4>
          <ul className="text-xs space-y-2 text-ink/90">
            {risk.top_risk_contributors.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 rounded-3xl bg-sand/30 border border-sand-border space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-forest">Key Risk Reduction Actions</h4>
          <ul className="text-xs space-y-2 text-ink/90">
            {risk.risk_reduction_recommendations.map((r, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
