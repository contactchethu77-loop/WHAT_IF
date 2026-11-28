import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, FileSpreadsheet, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { apiClient } from '../api/client';
import type {
  BusinessPOV,
  ExistingBusinessInput,
  NewBusinessInput,
  ProductItemInput,
  ValidationFollowUpResponse,
} from '../types/whatif';
import { InteractiveLocationPicker } from './InteractiveLocationPicker';

interface MinimumInputFormProps {
  pov: BusinessPOV;
  initialNew: NewBusinessInput;
  initialExisting: ExistingBusinessInput;
  onBack: () => void;
  onSubmitAnalysis: (payload: { new_business?: NewBusinessInput; existing_business?: ExistingBusinessInput }) => Promise<void>;
  onError: (msg: string) => void;
  loading: boolean;
}

export function MinimumInputForm({
  pov,
  initialNew,
  initialExisting,
  onBack,
  onSubmitAnalysis,
  onError,
  loading,
}: MinimumInputFormProps) {
  const [newForm, setNewForm] = useState<NewBusinessInput>(initialNew);
  const [exForm, setExForm] = useState<ExistingBusinessInput>(initialExisting);
  const [followUpState, setFollowUpState] = useState<ValidationFollowUpResponse | null>(null);
  const [followAnswers, setFollowAnswers] = useState<Record<string, string>>({});
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [checkingFollowUp, setCheckingFollowUp] = useState(false);

  const activeRadius = pov === 'new_business' ? newForm.radius_m : exForm.radius_m;

  const setRadius = (r: number) => {
    if (pov === 'new_business') setNewForm({ ...newForm, radius_m: r });
    else setExForm({ ...exForm, radius_m: r });
  };

  const handleFileUpload = async (file: File) => {
    try {
      const res = await apiClient.uploadSpreadsheet(file);
      if (pov === 'new_business') setNewForm({ ...newForm, uploaded_rows: res.rows });
      else setExForm({ ...exForm, uploaded_rows: res.rows });
      setUploadStatus(`Loaded ${res.row_count} rows from ${res.filename} (${res.columns.join(', ')})`);
    } catch (e) {
      setUploadStatus(`Upload error: ${e instanceof Error ? e.message : 'Invalid file'}`);
    }
  };

  const addProduct = () => {
    const empty: ProductItemInput = {
      name: '',
      unit_cost: null,
      selling_price: null,
      estimated_monthly_units: null,
      initial_investment: null,
      category: '',
      target_customer_segment: '',
      demand_type: 'auto',
      differentiation_note: '',
    };
    setNewForm({ ...newForm, products: [...newForm.products, empty] });
  };

  const handleValidateAndProceed = async () => {
    setCheckingFollowUp(true);
    onError('');
    try {
      const currentPayload =
        pov === 'new_business'
          ? { ...newForm, follow_up_answers: followAnswers }
          : { ...exForm, follow_up_answers: followAnswers };

      const check = await apiClient.validateFollowUp(pov, currentPayload);
      if (check.need_user_input && !followUpState) {
        setFollowUpState(check);
        setCheckingFollowUp(false);
        return;
      }
      if (pov === 'new_business') {
        await onSubmitAnalysis({ new_business: { ...newForm, follow_up_answers: followAnswers } });
      } else {
        await onSubmitAnalysis({ existing_business: { ...exForm, follow_up_answers: followAnswers } });
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Validation request failed');
    } finally {
      setCheckingFollowUp(false);
    }
  };

  const runDirectlyWithAnswers = async () => {
    if (pov === 'new_business') {
      await onSubmitAnalysis({ new_business: { ...newForm, follow_up_answers: followAnswers } });
    } else {
      await onSubmitAnalysis({ existing_business: { ...exForm, follow_up_answers: followAnswers } });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Perspective Selection
        </button>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-800">
          {pov === 'new_business'
            ? 'New Business / Startup Deep Intake · Domain, Product & Location Parameters'
            : 'Minimum Input Collection · Only 6 Essential Questions'}
        </span>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {pov === 'new_business'
              ? 'POV 1: New Business / Startup Blueprint & Location Parameters'
              : 'POV 2: Existing Business Essential Inputs'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {pov === 'new_business'
              ? 'Tell us your domain, venture type (local business vs. startup), offerings, and target location. WHATIF researches existing similar businesses at your pinned spot, quantifies how much they affect you, and evaluates demand separately for each product.'
              : 'WHATIF automatically runs geospatial discovery, financial modeling, WhatIf simulations, and weighted risk scoring from these 6 inputs.'}
          </p>
        </div>

        {pov === 'new_business' ? (
          <div className="space-y-5">
            {/* Step A: Venture & Domain Identity */}
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                1. Business Identity, Domain &amp; Startup Model
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Venture Type *
                  </label>
                  <select
                    value={newForm.venture_type ?? 'local_business'}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        venture_type: e.target.value as 'local_business' | 'startup' | 'hybrid_venture',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="local_business">Local / Physical Business</option>
                    <option value="startup">Scalable Startup (Tech / Brand)</option>
                    <option value="hybrid_venture">Hybrid (Physical + Scalable)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Business / Startup Idea *
                  </label>
                  <input
                    type="text"
                    value={newForm.business_idea}
                    onChange={(e) => setNewForm({ ...newForm, business_idea: e.target.value })}
                    placeholder="e.g., Specialty Coffee Shop, AI Logistics SaaS..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Domain / Industry Sector *
                  </label>
                  <input
                    type="text"
                    list="whatif-domain-list"
                    value={newForm.business_domain ?? ''}
                    onChange={(e) => setNewForm({ ...newForm, business_domain: e.target.value })}
                    placeholder="e.g., Food & Beverage, Retail, Healthcare, EdTech..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                  <datalist id="whatif-domain-list">
                    <option value="Food & Beverage / Café & Restaurant" />
                    <option value="Retail / Supermarket & Convenience" />
                    <option value="Healthcare / Pharmacy & Diagnostics" />
                    <option value="Apparel & Lifestyle Retail" />
                    <option value="Fitness, Wellness & Beauty" />
                    <option value="SaaS / Technology Startup" />
                    <option value="E-Commerce / D2C Brand" />
                    <option value="Education / Coaching & EdTech" />
                    <option value="Logistics, Cloud Kitchen & Delivery" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Offering Type *
                  </label>
                  <select
                    value={newForm.offering_type}
                    onChange={(e) =>
                      setNewForm({ ...newForm, offering_type: e.target.value as 'product' | 'service' | 'both' })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="product">Launch Physical / Digital Products</option>
                    <option value="service">Start a Service Business</option>
                    <option value="both">Both Products &amp; Services</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Primary Product / Flagship Service *
                  </label>
                  <input
                    type="text"
                    value={newForm.primary_product_or_service ?? ''}
                    onChange={(e) => setNewForm({ ...newForm, primary_product_or_service: e.target.value })}
                    placeholder="e.g., Craft Espresso, Fresh Groceries, Clinic Consults..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Audience / Customer Segment *
                  </label>
                  <input
                    type="text"
                    value={newForm.target_audience ?? ''}
                    onChange={(e) => setNewForm({ ...newForm, target_audience: e.target.value })}
                    placeholder="e.g., Students, IT Professionals, Families, SMBs..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Operating Channel *
                  </label>
                  <select
                    value={newForm.operating_channel ?? 'omnichannel'}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        operating_channel: e.target.value as 'offline_physical' | 'online_delivery' | 'omnichannel',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="offline_physical">Offline Physical Walk-In</option>
                    <option value="online_delivery">Online / Delivery-First / Digital</option>
                    <option value="omnichannel">Omnichannel (Storefront + Online/Delivery)</option>
                  </select>
                </div>
              </div>
            </div>

            <InteractiveLocationPicker
              title="2. Proposed Location (Country, State, City, Locality + Interactive Map Pin for Competitor Research)"
              value={newForm.location}
              onChange={(loc) => setNewForm({ ...newForm, location: loc })}
            />

            {/* Step B: Financial & Operational Parameters */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                3. Capital, Revenue Model &amp; Operating Parameters
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Available Investment (₹ INR) *
                  </label>
                  <input
                    type="number"
                    value={newForm.available_investment}
                    onChange={(e) => setNewForm({ ...newForm, available_investment: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Preferred Business Model *
                  </label>
                  <input
                    type="text"
                    value={newForm.business_model}
                    onChange={(e) => setNewForm({ ...newForm, business_model: e.target.value })}
                    placeholder="e.g., Retail Dine-in + Delivery, SaaS Subscription"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expected Monthly Profit Target (₹ INR) *
                  </label>
                  <input
                    type="number"
                    value={newForm.expected_monthly_profit}
                    onChange={(e) => setNewForm({ ...newForm, expected_monthly_profit: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Planned Team Size (Headcount)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={newForm.planned_team_size ?? ''}
                    placeholder="e.g., 4"
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        planned_team_size: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Monthly Rent / Cloud Budget (₹ INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newForm.target_monthly_rent ?? ''}
                    placeholder="Optional — leave blank for benchmark"
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        target_monthly_rent: e.target.value !== '' ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Planned Launch Timeline
                  </label>
                  <select
                    value={newForm.launch_timeline ?? '3-6 months'}
                    onChange={(e) => setNewForm({ ...newForm, launch_timeline: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Immediate (<1 month)">Immediate (&lt;1 month)</option>
                    <option value="1-3 months">1–3 months</option>
                    <option value="3-6 months">3–6 months</option>
                    <option value="6-12 months">6–12 months</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Individual Products / Services Builder */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    4. Products / Services Lineup — Researched Individually for Local Demand
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Each SKU below receives its own local competitor overlap count, segment fit score, seasonality profile, and demand multiplier (never one shared value for all products).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addProduct}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Product / Service
                </button>
              </div>
              {newForm.products.map((prod, idx) => (
                <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center">
                    <input
                      placeholder="Product / Service Name *"
                      value={prod.name}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, name: e.target.value };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg font-medium"
                    />
                    <input
                      type="number"
                      placeholder="Unit Cost (₹)"
                      value={prod.unit_cost ?? ''}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, unit_cost: e.target.value ? Number(e.target.value) : null };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="Selling Price (₹)"
                      value={prod.selling_price ?? ''}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, selling_price: e.target.value ? Number(e.target.value) : null };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="Target Units / mo"
                      value={prod.estimated_monthly_units ?? ''}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, estimated_monthly_units: e.target.value ? Number(e.target.value) : null };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setNewForm({ ...newForm, products: newForm.products.filter((_, i) => i !== idx) })}
                        className="inline-flex items-center gap-1 px-2 py-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" /> Remove
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      placeholder="Category (e.g. Beverage, Bakery, SaaS)"
                      value={prod.category ?? ''}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, category: e.target.value };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
                    />
                    <input
                      placeholder="Target Segment (e.g. Students, Commuters)"
                      value={prod.target_customer_segment ?? ''}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, target_customer_segment: e.target.value };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
                    />
                    <select
                      value={prod.demand_type ?? 'auto'}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = {
                          ...prod,
                          demand_type: e.target.value as ProductItemInput['demand_type'],
                        };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
                    >
                      <option value="auto">Demand Type: Auto-Detect</option>
                      <option value="essential_repeat">Essential Repeat Purchase</option>
                      <option value="daily_habit">Daily Habit / High Frequency</option>
                      <option value="discretionary">Discretionary / Premium</option>
                      <option value="seasonal_impulse">Seasonal / Impulse</option>
                      <option value="b2b_contract">B2B / Recurring Contract</option>
                    </select>
                    <input
                      placeholder="Differentiation / Edge (optional)"
                      value={prod.differentiation_note ?? ''}
                      onChange={(e) => {
                        const next = [...newForm.products];
                        next[idx] = { ...prod, differentiation_note: e.target.value };
                        setNewForm({ ...newForm, products: next });
                      }}
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  1. What type of business do you operate? *
                </label>
                <input
                  type="text"
                  value={exForm.business_type}
                  onChange={(e) => setExForm({ ...exForm, business_type: e.target.value })}
                  placeholder="e.g., Supermarket, Clothing Store, Pharmacy..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    3. Approx Monthly Revenue (₹ INR) *
                  </label>
                  <input
                    type="number"
                    value={exForm.monthly_revenue}
                    onChange={(e) => setExForm({ ...exForm, monthly_revenue: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4. Approx Monthly Expenses (₹ INR) *
                  </label>
                  <input
                    type="number"
                    value={exForm.monthly_expenses}
                    onChange={(e) => setExForm({ ...exForm, monthly_expenses: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <InteractiveLocationPicker
              title="2. Current Operating Business Location (Search Address or Pin on Map)"
              value={exForm.location}
              onChange={(loc) => setExForm({ ...exForm, location: loc })}
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  5. What is your main business challenge? *
                </label>
                <input
                  type="text"
                  value={exForm.main_challenge}
                  onChange={(e) => setExForm({ ...exForm, main_challenge: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  6. Desired business improvement or target? *
                </label>
                <input
                  type="text"
                  value={exForm.desired_improvement}
                  onChange={(e) => setExForm({ ...exForm, desired_improvement: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* Map Radius + Excel/CSV Upload Row */}
        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <div className="rounded-xl border border-slate-200 p-3.5 bg-slate-50 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-800">Competitor Discovery Radius</div>
              <div className="text-[11px] text-slate-500">Searches direct, indirect &amp; related businesses</div>
            </div>
            <select
              value={activeRadius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value={500}>500 metres</option>
              <option value={1000}>1 kilometre</option>
              <option value={3000}>3 kilometres</option>
              <option value={5000}>5 kilometres</option>
              <option value={10000}>10 kilometres</option>
              <option value={15000}>15 kilometres</option>
            </select>
          </div>

          <label className="rounded-xl border border-dashed border-slate-300 p-3.5 bg-slate-50 hover:bg-slate-100 cursor-pointer flex items-center gap-3 transition">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800">Optional Excel / CSV Upload</div>
              <div className="text-[11px] text-slate-500 truncate">
                {uploadStatus || 'Upload product catalog or historical sales/expense sheet (.csv, .xlsx)'}
              </div>
            </div>
            <input
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
            />
          </label>
        </div>

        {/* Dynamic Follow-Up Question Engine Drawer */}
        {followUpState && (
          <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50/70 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                Dynamic Follow-Up Question Engine &amp; Missing-Data Router
              </div>
              <span className="text-[11px] font-semibold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200">
                Minimal Targeted Follow-Ups Only
              </span>
            </div>

            {followUpState.validation_warnings.length > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>{followUpState.validation_warnings.join(' ')}</div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-2 text-[11px]">
              {followUpState.resolutions.map((r, i) => (
                <div key={i} className="bg-white rounded-lg border border-indigo-100 p-2.5 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-800">
                      {r.provenance_label}: <span className="font-mono text-[10px]">{r.field_name}</span>
                    </div>
                    <div className="text-slate-600">{r.explanation}</div>
                  </div>
                </div>
              ))}
            </div>

            {followUpState.follow_up_questions.length > 0 && (
              <div className="space-y-3 pt-1">
                {followUpState.follow_up_questions.map((q) => (
                  <div key={q.field_key} className="bg-white p-3 rounded-xl border border-indigo-200 space-y-1.5">
                    <label className="block text-xs font-bold text-slate-900">{q.question}</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type={q.input_type === 'number' ? 'number' : 'text'}
                        placeholder={q.suggested_benchmark || 'Leave blank to use labelled benchmark'}
                        value={followAnswers[q.field_key] || ''}
                        onChange={(e) => setFollowAnswers({ ...followAnswers, [q.field_key]: e.target.value })}
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <span className="text-[11px] text-slate-500">{q.why_needed}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={runDirectlyWithAnswers}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Run 360° Business &amp; Map Analysis
              </button>
            </div>
          </div>
        )}

        {!followUpState && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleValidateAndProceed}
              disabled={loading || checkingFollowUp}
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 shadow"
            >
              {(loading || checkingFollowUp) && <Loader2 className="w-4 h-4 animate-spin" />}
              Validate &amp; Launch 360° Simulation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
