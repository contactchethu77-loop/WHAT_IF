import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Building2,
  DollarSign,
  Layers,
  LineChart,
  Loader2,
  PackagePlus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { ScenarioFinancials, WhatIfLevers } from '../types/whatif';

interface WhatIfSimulatorPanelProps {
  levers: WhatIfLevers;
  scenarios: ScenarioFinancials[];
  sensitivity: { lever: string; impact_on_monthly_profit: number; elasticity_note: string }[];
  onRunSimulation: (nextLevers: WhatIfLevers) => Promise<void>;
  loading: boolean;
}

const DEFAULT_LEVERS: WhatIfLevers = {
  sales_change_pct: 0,
  price_change_pct: 0,
  raw_material_change_pct: 0,
  rent_change_pct: 0,
  salary_change_pct: 0,
  marketing_change_pct: 0,
  demand_change_pct: 0,
  supplier_delay_days: 0,
  new_product_launch: false,
  new_branch_expansion: false,
  increased_production_pct: 0,
  additional_investment: 0,
  customer_retention_change_pct: 0,
  product_wastage_change_pct: 0,
  delivery_commission_pct: 18,
  operating_hours_change: 0,
};

export function WhatIfSimulatorPanel({
  levers,
  scenarios,
  sensitivity,
  onRunSimulation,
  loading,
}: WhatIfSimulatorPanelProps) {
  const [draft, setDraft] = useState<WhatIfLevers>({
    ...DEFAULT_LEVERS,
    ...levers,
    customer_retention_change_pct: levers.customer_retention_change_pct ?? 0,
    product_wastage_change_pct: levers.product_wastage_change_pct ?? 0,
    delivery_commission_pct: levers.delivery_commission_pct ?? 18,
    operating_hours_change: levers.operating_hours_change ?? 0,
  });
  const [activeGroup, setActiveGroup] = useState<'revenue' | 'costs' | 'expansion'>('revenue');

  const handleUpdate = (updated: WhatIfLevers) => {
    setDraft(updated);
    onRunSimulation(updated);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Simulation Header */}
      <div className="rounded-3xl bg-forest-deep text-sand-warm p-6 sm:p-8 shadow-card border border-forest-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest text-accent-soft text-xs font-bold border border-forest-border uppercase tracking-wider">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            13-Lever What-If Simulation Engine
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-sand">
            Dynamic Scenario Stress Testing
          </h2>
          <p className="text-xs sm:text-sm text-sand/80 max-w-2xl">
            Simulate price elasticity, inflation spikes, supplier delays, and branch expansions with real-time recalculation of revenue, profit, break-even, and risk.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              setDraft(DEFAULT_LEVERS);
              onRunSimulation(DEFAULT_LEVERS);
            }}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl border border-sand/30 text-sand hover:bg-forest text-xs font-semibold inline-flex items-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4" /> Reset Baseline
          </button>
          <button
            onClick={() => onRunSimulation(draft)}
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-sand hover:bg-sand-dark text-forest-deep text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Recalculate Model
          </button>
        </div>
      </div>

      {/* 3 LOGICAL GROUPS OF LEVERS */}
      <div className="p-6 rounded-3xl bg-white border border-sand-border shadow-subtle space-y-6">
        <div className="flex items-center gap-2 border-b border-sand-border pb-3 overflow-x-auto text-xs sm:text-sm font-semibold">
          <button
            onClick={() => setActiveGroup('revenue')}
            className={`px-4 py-2 rounded-xl transition ${
              activeGroup === 'revenue'
                ? 'bg-forest text-sand-warm shadow-sm'
                : 'text-ink-muted hover:text-ink hover:bg-sand/40'
            }`}
          >
            1. Revenue &amp; Pricing Levers (4)
          </button>
          <button
            onClick={() => setActiveGroup('costs')}
            className={`px-4 py-2 rounded-xl transition ${
              activeGroup === 'costs'
                ? 'bg-forest text-sand-warm shadow-sm'
                : 'text-ink-muted hover:text-ink hover:bg-sand/40'
            }`}
          >
            2. Cost &amp; Overhead Levers (5)
          </button>
          <button
            onClick={() => setActiveGroup('expansion')}
            className={`px-4 py-2 rounded-xl transition ${
              activeGroup === 'expansion'
                ? 'bg-forest text-sand-warm shadow-sm'
                : 'text-ink-muted hover:text-ink hover:bg-sand/40'
            }`}
          >
            3. Capital &amp; Expansion Levers (4)
          </button>
        </div>

        {/* GROUP 1: REVENUE & PRICING */}
        {activeGroup === 'revenue' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Cup Selling Price Shift</span>
                <span className="font-mono text-forest">{draft.price_change_pct > 0 ? `+${draft.price_change_pct}` : draft.price_change_pct}%</span>
              </div>
              <input
                type="range"
                min={-30}
                max={60}
                value={draft.price_change_pct}
                onChange={(e) => handleUpdate({ ...draft, price_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Direct coffee cup price elasticity</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Customer Demand / Footfall</span>
                <span className="font-mono text-forest">{draft.demand_change_pct > 0 ? `+${draft.demand_change_pct}` : draft.demand_change_pct}%</span>
              </div>
              <input
                type="range"
                min={-50}
                max={80}
                value={draft.demand_change_pct}
                onChange={(e) => handleUpdate({ ...draft, demand_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Footfall variance near college/market</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Customer Repeat Retention</span>
                <span className="font-mono text-forest">{(draft.customer_retention_change_pct ?? 0) > 0 ? `+${draft.customer_retention_change_pct}` : (draft.customer_retention_change_pct ?? 0)}%</span>
              </div>
              <input
                type="range"
                min={-30}
                max={50}
                value={draft.customer_retention_change_pct ?? 0}
                onChange={(e) => handleUpdate({ ...draft, customer_retention_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Loyalty card &amp; regular visitor rate</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Operating Hours Shift</span>
                <span className="font-mono text-forest">{(draft.operating_hours_change ?? 0) > 0 ? `+${draft.operating_hours_change}` : (draft.operating_hours_change ?? 0)} hrs/day</span>
              </div>
              <input
                type="range"
                min={-4}
                max={6}
                value={draft.operating_hours_change ?? 0}
                onChange={(e) => handleUpdate({ ...draft, operating_hours_change: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Extends morning/late evening hours</span>
            </div>
          </div>
        )}

        {/* GROUP 2: COST & OVERHEADS */}
        {activeGroup === 'costs' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Coffee Beans &amp; Dairy COGS</span>
                <span className="font-mono text-forest">{draft.raw_material_change_pct > 0 ? `+${draft.raw_material_change_pct}` : draft.raw_material_change_pct}%</span>
              </div>
              <input
                type="range"
                min={-30}
                max={80}
                value={draft.raw_material_change_pct}
                onChange={(e) => handleUpdate({ ...draft, raw_material_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Milk, roast beans &amp; cup packaging cost</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Tumakuru Rent / Lease</span>
                <span className="font-mono text-forest">{draft.rent_change_pct > 0 ? `+${draft.rent_change_pct}` : draft.rent_change_pct}%</span>
              </div>
              <input
                type="range"
                min={-30}
                max={100}
                value={draft.rent_change_pct}
                onChange={(e) => handleUpdate({ ...draft, rent_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Fixed commercial space rent</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Barista &amp; Staff Salaries</span>
                <span className="font-mono text-forest">{draft.salary_change_pct > 0 ? `+${draft.salary_change_pct}` : draft.salary_change_pct}%</span>
              </div>
              <input
                type="range"
                min={-25}
                max={80}
                value={draft.salary_change_pct}
                onChange={(e) => handleUpdate({ ...draft, salary_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Barista wages &amp; service staff payroll</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Milk &amp; Bean Spoilage / Wastage</span>
                <span className="font-mono text-rose-700">{(draft.product_wastage_change_pct ?? 0) > 0 ? `+${draft.product_wastage_change_pct}` : (draft.product_wastage_change_pct ?? 0)}%</span>
              </div>
              <input
                type="range"
                min={-10}
                max={30}
                value={draft.product_wastage_change_pct ?? 0}
                onChange={(e) => handleUpdate({ ...draft, product_wastage_change_pct: Number(e.target.value) })}
                className="w-full accent-rose-600 cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Unsold bakery items &amp; milk expiry</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Delivery Commission Rate</span>
                <span className="font-mono text-forest">{draft.delivery_commission_pct ?? 18}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={30}
                value={draft.delivery_commission_pct ?? 18}
                onChange={(e) => handleUpdate({ ...draft, delivery_commission_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">Swiggy &amp; Zomato aggregator take rate</span>
            </div>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-2">
              <div className="flex justify-between text-xs font-bold text-forest-deep">
                <span>Local Marketing Budget</span>
                <span className="font-mono text-forest">{draft.marketing_change_pct > 0 ? `+${draft.marketing_change_pct}` : draft.marketing_change_pct}%</span>
              </div>
              <input
                type="range"
                min={-50}
                max={150}
                value={draft.marketing_change_pct}
                onChange={(e) => handleUpdate({ ...draft, marketing_change_pct: Number(e.target.value) })}
                className="w-full accent-forest cursor-pointer"
              />
              <span className="text-[10px] text-ink-muted block">College fest sponsorships &amp; Instagram ads</span>
            </div>
          </div>
        )}

        {/* GROUP 3: EXPANSION & STRATEGY */}
        {activeGroup === 'expansion' && (
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="p-4 rounded-2xl bg-sand/30 border border-sand-border flex items-center justify-between cursor-pointer hover:bg-sand/50 transition">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <PackagePlus className="w-4 h-4 text-forest" />
                  <span className="text-xs font-bold text-forest-deep">New Product Launch</span>
                </div>
                <span className="text-[11px] text-ink-muted block">Models +12% revenue &amp; CapEx</span>
              </div>
              <input
                type="checkbox"
                checked={draft.new_product_launch}
                onChange={(e) => handleUpdate({ ...draft, new_product_launch: e.target.checked })}
                className="w-4 h-4 accent-forest cursor-pointer"
              />
            </label>

            <label className="p-4 rounded-2xl bg-sand/30 border border-sand-border flex items-center justify-between cursor-pointer hover:bg-sand/50 transition">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-forest" />
                  <span className="text-xs font-bold text-forest-deep">New Branch Expansion</span>
                </div>
                <span className="text-[11px] text-ink-muted block">Scales volume, rent &amp; staffing</span>
              </div>
              <input
                type="checkbox"
                checked={draft.new_branch_expansion}
                onChange={(e) => handleUpdate({ ...draft, new_branch_expansion: e.target.checked })}
                className="w-4 h-4 accent-forest cursor-pointer"
              />
            </label>

            <div className="p-4 rounded-2xl bg-sand/30 border border-sand-border space-y-1.5">
              <label className="block text-xs font-bold text-forest-deep">Additional Capital Investment (₹)</label>
              <input
                type="number"
                min={0}
                step={50000}
                value={draft.additional_investment}
                onChange={(e) => handleUpdate({ ...draft, additional_investment: Number(e.target.value) })}
                className="w-full px-3 py-1.5 rounded-xl border border-sand-border bg-white text-xs font-semibold text-ink"
              />
              <span className="text-[10px] text-ink-muted block">Injected equity/debt buffer</span>
            </div>
          </div>
        )}
      </div>

      {/* 5-SCENARIO MATRIX & BAR CHART */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-white border border-sand-border p-6 shadow-subtle overflow-x-auto space-y-4">
          <h3 className="text-sm font-extrabold text-forest-deep">Live 5-Scenario Results Table</h3>
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-sand-border text-ink-muted font-bold">
                <th className="py-2.5 px-2">Scenario</th>
                <th className="py-2.5 px-2">Revenue</th>
                <th className="py-2.5 px-2">Expenses</th>
                <th className="py-2.5 px-2">Net Profit</th>
                <th className="py-2.5 px-2">Margin</th>
                <th className="py-2.5 px-2">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-border/60">
              {scenarios.map((s) => (
                <tr
                  key={s.scenario_name}
                  className={s.scenario_name === 'Custom WhatIf' ? 'bg-sand/40 font-bold' : 'hover:bg-sand/20'}
                >
                  <td className="py-3 px-2 font-bold text-forest-deep">{s.scenario_name}</td>
                  <td className="py-3 px-2">₹{Number(s.monthly_revenue).toLocaleString()}</td>
                  <td className="py-3 px-2">₹{Number(s.monthly_expenses).toLocaleString()}</td>
                  <td
                    className={`py-3 px-2 font-extrabold ${
                      s.monthly_profit >= 0 ? 'text-forest' : 'text-rose-600'
                    }`}
                  >
                    ₹{Number(s.monthly_profit).toLocaleString()}
                  </td>
                  <td className="py-3 px-2">{s.profit_margin_pct}%</td>
                  <td className="py-3 px-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        s.risk_score_pct <= 35
                          ? 'bg-emerald-100 text-emerald-800'
                          : s.risk_score_pct <= 60
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {s.risk_score_pct}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white border border-sand-border p-6 shadow-subtle space-y-4">
          <h3 className="text-sm font-extrabold text-forest-deep">Revenue vs Net Profit by Scenario</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scenarios}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDD8CC" vertical={false} />
                <XAxis dataKey="scenario_name" tick={{ fontSize: 10, fill: '#777C74' }} />
                <YAxis tick={{ fontSize: 10, fill: '#777C74' }} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip
                  formatter={(v: number) => [`₹${Number(v).toLocaleString()}`, '']}
                  contentStyle={{
                    backgroundColor: '#102F28',
                    borderColor: '#173F35',
                    color: '#FCFAF5',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="monthly_revenue" name="Revenue (₹)" fill="#173F35" radius={[6, 6, 0, 0]} />
                <Bar dataKey="monthly_profit" name="Net Profit (₹)" fill="#78947B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
