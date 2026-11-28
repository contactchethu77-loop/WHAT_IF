import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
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
  const [newForm, setNewForm] = useState<NewBusinessInput>({
    ...initialNew,
    business_domain: 'Food & Beverage / Coffee Shop & Cafe (Tumakuru)',
    business_idea: initialNew.business_idea ?? '',
    primary_product_or_service: initialNew.primary_product_or_service ?? '',
    target_audience: initialNew.target_audience ?? '',
  });
  const [exForm, setExForm] = useState<ExistingBusinessInput>({
    ...initialExisting,
    business_type: initialExisting.business_type ?? '',
  });
  const [followUpState, setFollowUpState] = useState<ValidationFollowUpResponse | null>(null);
  const [followAnswers, setFollowAnswers] = useState<Record<string, string>>({});
  const [checkingFollowUp, setCheckingFollowUp] = useState(false);

  const activeRadius = pov === 'new_business' ? newForm.radius_m : exForm.radius_m;

  const setRadius = (r: number) => {
    if (pov === 'new_business') setNewForm({ ...newForm, radius_m: r });
    else setExForm({ ...exForm, radius_m: r });
  };

  const addProduct = () => {
    const empty: ProductItemInput = {
      name: '',
      unit_cost: null,
      selling_price: null,
      estimated_monthly_units: null,
      initial_investment: null,
      category: 'Beverage',
      target_customer_segment: 'Students / Office Workers',
      demand_type: 'daily_habit',
      differentiation_note: '',
    };
    setNewForm({ ...newForm, products: [...newForm.products, empty] });
  };

  const validateFormBeforeSubmit = (): boolean => {
    if (pov === 'new_business') {
      if (!newForm.business_idea || newForm.business_idea.trim().length < 2) {
        onError('Please enter your Coffee Shop Name (e.g., "Tumakuru Filter Coffee & Cafe").');
        return false;
      }
      if (!newForm.available_investment || newForm.available_investment <= 0) {
        onError('Please enter an Available Startup Budget greater than ₹0 (e.g., ₹5,00,000).');
        return false;
      }
      if (!newForm.business_model || newForm.business_model.trim().length < 2) {
        newForm.business_model = 'Counter Walk-In & Takeaway Sales';
      }
      if (!newForm.expected_monthly_profit || newForm.expected_monthly_profit <= 0) {
        newForm.expected_monthly_profit = Math.round(newForm.available_investment * 0.1);
      }
    } else {
      if (!exForm.business_type || exForm.business_type.trim().length < 2) {
        onError('Please enter your Operating Coffee Shop Type or Name.');
        return false;
      }
      if (!exForm.monthly_revenue || exForm.monthly_revenue <= 0) {
        onError('Please enter your Current Monthly Revenue (₹).');
        return false;
      }
      if (!exForm.monthly_expenses || exForm.monthly_expenses <= 0) {
        onError('Please enter your Current Monthly Operating Expenses (₹).');
        return false;
      }
    }
    return true;
  };

  const handleValidateAndProceed = async () => {
    onError('');
    if (!validateFormBeforeSubmit()) return;

    setCheckingFollowUp(true);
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
    onError('');
    if (!validateFormBeforeSubmit()) return;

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
              ? 'Start Your Coffee Shop Business · Tumakuru City Corporation'
              : 'POV 2: Existing Coffee Shop Diagnostic'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {pov === 'new_business'
              ? 'Evaluate your coffee shop idea, understand customer demand, analyse nearby coffee shops, estimate investment and predict business performance before investing in Tumakuru City.'
              : 'Diagnose coffee cup margins, milk/bean cost inflation, footfall shifts, and customer retention for your operating cafe.'}
          </p>
        </div>

        {pov === 'new_business' ? (
          <div className="space-y-5">
            {/* Step A: Coffee Venture & Shop Format */}
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                1. Coffee Shop Identity &amp; Setup (Tumakuru City)
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Coffee Shop / Cafe Name *
                  </label>
                  <input
                    type="text"
                    value={newForm.business_idea}
                    onChange={(e) => setNewForm({ ...newForm, business_idea: e.target.value })}
                    placeholder="e.g., Sri Krishna Filter Coffee, SIT Campus Cafe"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Shop Format *
                  </label>
                  <select
                    value={newForm.venture_type ?? 'local_business'}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        venture_type: e.target.value as 'local_business' | 'startup' | 'hybrid_venture',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-medium"
                  >
                    <option value="local_business">Fast-Service Filter Coffee &amp; Tea Counter (Darshini style)</option>
                    <option value="startup">Specialty Coffee Shop &amp; Bakery Cafe (Seated Tables)</option>
                    <option value="hybrid_venture">Express Kiosk / Takeaway Counter (Near College / Bus Stand)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Main Offerings *
                  </label>
                  <select
                    value={newForm.offering_type}
                    onChange={(e) =>
                      setNewForm({ ...newForm, offering_type: e.target.value as 'product' | 'service' | 'both' })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="product">Traditional Filter Coffee, Tea &amp; Milk Beverages</option>
                    <option value="both">Coffee, Tea + Snacks (Bun Maska, Samosa, Sandwiches)</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Signature Beverage / Flagship Item *
                  </label>
                  <input
                    type="text"
                    value={newForm.primary_product_or_service ?? ''}
                    onChange={(e) => setNewForm({ ...newForm, primary_product_or_service: e.target.value })}
                    placeholder="e.g., South Indian Filter Coffee, Belgian Cold Coffee, Ginger Chai"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Customers *
                  </label>
                  <input
                    type="text"
                    value={newForm.target_audience ?? ''}
                    onChange={(e) => setNewForm({ ...newForm, target_audience: e.target.value })}
                    placeholder="e.g., SIT Students, Morning Walkers, Office Commuters, Families"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sales Mode *
                  </label>
                  <select
                    value={newForm.operating_channel ?? 'offline_physical'}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        operating_channel: e.target.value as 'offline_physical' | 'online_delivery' | 'omnichannel',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="offline_physical">Counter Walk-In &amp; Takeaway (Most Common)</option>
                    <option value="omnichannel">Dine-in Tables + Takeaway + Swiggy/Zomato Delivery</option>
                    <option value="online_delivery">Delivery &amp; Cloud Counter Focused</option>
                  </select>
                </div>
              </div>
            </div>

            <InteractiveLocationPicker
              title="2. Proposed Coffee Shop Location in Tumakuru (Locality, Street, PIN & Map Marker)"
              value={newForm.location}
              onChange={(loc) => setNewForm({ ...newForm, location: loc })}
            />

            {/* Step B: Financial & Operational Parameters */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                3. Shopkeeper Budget, Rent &amp; Staff Costs
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Available Investment Budget (₹ INR) *
                  </label>
                  <input
                    type="number"
                    value={newForm.available_investment ? newForm.available_investment : ''}
                    placeholder="e.g., 500000 (deposit, counter, machine, furniture)"
                    onChange={(e) => setNewForm({ ...newForm, available_investment: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expected Sales Model *
                  </label>
                  <input
                    type="text"
                    value={newForm.business_model}
                    onChange={(e) => setNewForm({ ...newForm, business_model: e.target.value })}
                    placeholder="e.g., Daily cash counter sales + evening snacks rush"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                  <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
                    {['Counter & Takeaway', 'Dine-in Cafe + Delivery', 'College Kiosk'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setNewForm({ ...newForm, business_model: m })}
                        className="px-1.5 py-0.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700"
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Monthly Net Profit (₹ INR) *
                  </label>
                  <input
                    type="number"
                    value={newForm.expected_monthly_profit ? newForm.expected_monthly_profit : ''}
                    placeholder="e.g., 60000 or 100000"
                    onChange={(e) => setNewForm({ ...newForm, expected_monthly_profit: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Helpers &amp; Workers (Baristas, Cleaning, Service)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={newForm.planned_team_size ?? ''}
                    placeholder="e.g., 2 (master barista + helper)"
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
                    Monthly Shop Rent in Tumakuru (₹ INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newForm.target_monthly_rent ?? ''}
                    placeholder="e.g., 25000 (average Tumakuru rent is ₹20k–₹40k)"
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
                    Opening Timeline
                  </label>
                  <select
                    value={newForm.launch_timeline ?? '1-3 months'}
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
                      placeholder="Category (e.g., Hot Coffee, Chai, Cold Drink, Snack)"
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
                      <option value="auto">Demand Routine: Daily Coffee Habit</option>
                      <option value="daily_habit">Daily Habit (Morning / Evening Drinkers)</option>
                      <option value="essential_repeat">Daily Repeat Customer</option>
                      <option value="discretionary">Specialty / Afternoon Treat</option>
                      <option value="seasonal_impulse">Impulse Snack / Cold Drink</option>
                    </select>
                    <input
                      placeholder="Specialty (e.g., Pure Nandini milk, Chikmagalur beans)"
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
                  1. Current Coffee Shop Format *
                </label>
                <input
                  type="text"
                  value={exForm.business_type}
                  onChange={(e) => setExForm({ ...exForm, business_type: e.target.value })}
                  placeholder="e.g., Filter Coffee Darshini, College Road Cafe, Tea & Coffee Stall"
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
                    value={exForm.monthly_revenue ? exForm.monthly_revenue : ''}
                    placeholder="e.g., 450000"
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
                    value={exForm.monthly_expenses ? exForm.monthly_expenses : ''}
                    placeholder="e.g., 340000 (rent, milk, staff, electricity)"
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
                  placeholder="e.g., Rising milk prices, high shop rent, low afternoon footfall"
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
                  placeholder="e.g., Increase daily cup sales by 20% and reduce milk wastage"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* Competitor Discovery Radius */}
        <div className="pt-2">
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-800">Competitor Discovery Radius</div>
              <div className="text-[11px] text-slate-500">Searches direct cafes and coffee competitors within Tumakuru City Corporation</div>
            </div>
            <select
              value={activeRadius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
            >
              <option value={500}>500 metres</option>
              <option value={1000}>1 kilometre</option>
              <option value={2500}>2.5 kilometres (Standard)</option>
              <option value={3000}>3 kilometres</option>
              <option value={5000}>5 kilometres</option>
            </select>
          </div>
        </div>

        {/* Coffee Shop Recommendations & Field Checks Drawer */}
        {followUpState && (
          <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/70 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-forest-deep">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                💡 Local Coffee Shop Advice &amp; Field Checks
              </div>
              <span className="text-[11px] font-semibold text-emerald-800 bg-white px-2.5 py-0.5 rounded-full border border-emerald-200">
                Tumakuru Benchmarks Applied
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
