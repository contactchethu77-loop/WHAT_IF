import React, { useState } from 'react';
import { apiClient } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { LandingPage } from './components/LandingPage';
import { LayoutHeader, type ActiveView } from './components/LayoutHeader';
import { LogoRevealIntro } from './components/LogoRevealIntro';
import { MarketCompetitorMapPage } from './components/MarketCompetitorMapPage';
import { MinimumInputForm } from './components/MinimumInputForm';
import { MultilingualChatbot } from './components/MultilingualChatbot';
import { ResultsDashboard } from './components/ResultsDashboard';
import { RiskAssessmentPanel } from './components/RiskAssessmentPanel';
import { SupermarketDashboard } from './components/SupermarketDashboard';
import { WhatIfSimulatorPanel } from './components/WhatIfSimulatorPanel';
import type {
  BusinessPOV,
  ExistingBusinessInput,
  FullAnalysisResponse,
  NewBusinessInput,
  SupermarketAnalysisResponse,
  WhatIfLevers,
} from './types/whatif';

const INITIAL_NEW: NewBusinessInput = {
  pov: 'new_business',
  business_idea: 'Tumakuru Filter Coffee & Cafe',
  business_domain: 'Food & Beverage / Coffee Shop & Cafe (Tumakuru)',
  venture_type: 'local_business',
  offering_type: 'both',
  primary_product_or_service: 'Traditional South Indian Filter Coffee, Tea & Morning Snacks',
  target_audience: 'SIT college students, young professionals, morning walkers & commuters',
  operating_channel: 'offline_physical',
  planned_team_size: 2,
  target_monthly_rent: 25000,
  launch_timeline: 'within_2_months',
  location: {
    country: 'India',
    state: 'Karnataka',
    city: 'Tumakuru',
    locality: 'SS Puram / SIT Campus',
    address: 'Main Road',
    pin_code: '572102',
    lat: 13.3392,
    lng: 77.1015,
  },
  available_investment: 600000,
  business_model: 'Counter Walk-In & Takeaway Sales',
  expected_monthly_profit: 65000,
  products: [
    {
      name: 'South Indian Filter Coffee',
      unit_cost: 12,
      selling_price: 25,
      estimated_monthly_units: 3500,
      initial_investment: 200000,
      category: 'Traditional Coffee',
      target_customer_segment: 'Daily morning commuters & local patrons',
      demand_type: 'daily_habit',
      differentiation_note: 'Freshly roasted Chikmagalur Arabica-Robusta blend with pure cow milk',
    },
    {
      name: 'Special Ginger Cardamom Chai',
      unit_cost: 8,
      selling_price: 20,
      estimated_monthly_units: 2400,
      initial_investment: 100000,
      category: 'Beverage',
      target_customer_segment: 'Students & evening commuters',
      demand_type: 'daily_habit',
      differentiation_note: 'Fresh ginger brew with freshly ground spices',
    },
  ],
  follow_up_answers: {},
  uploaded_rows: [],
  radius_m: 2500,
};

const DEMO_NEW: NewBusinessInput = {
  pov: 'new_business',
  business_idea: 'Coffee Shop / Specialty Cafe',
  business_domain: 'Food & Beverage / Coffee Shop & Cafe (Tumakuru)',
  venture_type: 'local_business',
  offering_type: 'both',
  primary_product_or_service: 'Traditional South Indian Filter Coffee, Cold Brews & Espresso Bar',
  target_audience: 'SIT college students, young professionals, morning commuters & evening diners',
  operating_channel: 'omnichannel',
  planned_team_size: 4,
  target_monthly_rent: 45000,
  launch_timeline: 'within_2_months',
  location: {
    country: 'India',
    state: 'Karnataka',
    city: 'Tumakuru',
    locality: 'SS Puram / SIT Campus',
    address: 'SS Puram Main Road',
    pin_code: '572102',
    lat: 13.3392,
    lng: 77.1015,
  },
  available_investment: 1800000,
  business_model: 'Dine-in Cafe + Express Counter + Swiggy/Zomato Delivery',
  expected_monthly_profit: 135000,
  products: [
    {
      name: 'Classic South Indian Filter Coffee',
      unit_cost: 14,
      selling_price: 35,
      estimated_monthly_units: 4200,
      initial_investment: 400000,
      category: 'Traditional Coffee',
      target_customer_segment: 'Daily morning commuters & local patrons',
      demand_type: 'daily_habit',
      differentiation_note: 'Freshly roasted Chikmagalur Arabica-Robusta blend with pure cow milk',
    },
    {
      name: 'Belgian Dark Cold Coffee',
      unit_cost: 39,
      selling_price: 130,
      estimated_monthly_units: 1800,
      initial_investment: 500000,
      category: 'Cold Beverages',
      target_customer_segment: 'SIT college students & youth weekend groups',
      demand_type: 'daily_habit',
      differentiation_note: 'Thick blended artisanal cold coffee with dark chocolate drizzle',
    },
    {
      name: 'Artisan Cappuccino / Latte',
      unit_cost: 32,
      selling_price: 110,
      estimated_monthly_units: 1350,
      initial_investment: 450000,
      category: 'Espresso Bar',
      target_customer_segment: 'Work-from-cafe professionals & evening study groups',
      demand_type: 'discretionary',
      differentiation_note: 'Double shot espresso with silky micro-foam latte art',
    },
  ],
  follow_up_answers: {},
  uploaded_rows: [],
  radius_m: 2500,
};

const INITIAL_EXISTING: ExistingBusinessInput = {
  pov: 'existing_business',
  business_type: '',
  location: {
    country: 'India',
    state: 'Karnataka',
    city: 'Tumakuru',
    locality: '',
    address: '',
    pin_code: '572101',
    lat: 13.3392,
    lng: 77.1015,
  },
  monthly_revenue: 0,
  monthly_expenses: 0,
  main_challenge: '',
  desired_improvement: '',
  products: [],
  follow_up_answers: {},
  uploaded_rows: [],
  radius_m: 3000,
};

const DEMO_EXISTING: ExistingBusinessInput = {
  pov: 'existing_business',
  business_type: 'Specialty Coffee Shop & Cafe',
  location: {
    country: 'India',
    state: 'Karnataka',
    city: 'Tumakuru',
    locality: 'MG Road / Town Hall Circle',
    address: 'Near Tumakuru City Town Hall',
    pin_code: '572101',
    lat: 13.3422,
    lng: 77.1042,
  },
  monthly_revenue: 650000,
  monthly_expenses: 490000,
  main_challenge: 'Dairy and coffee bean cost inflation with peak evening seating bottlenecks',
  desired_improvement: 'Increase monthly net profit margin by 15% and expand afternoon takeaway orders',
  products: [],
  follow_up_answers: {},
  uploaded_rows: [],
  radius_m: 3000,
};

const INITIAL_LEVERS: WhatIfLevers = {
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
};

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    return !sessionStorage.getItem('whatif_intro_completed');
  });
  const [language, setLanguage] = useState<'en' | 'kn' | 'hi'>('en');
  const [view, setView] = useState<ActiveView>('landing');
  const [pov, setPov] = useState<BusinessPOV | null>(null);
  const [lastNewPayload, setLastNewPayload] = useState<NewBusinessInput>(INITIAL_NEW);
  const [lastExPayload, setLastExPayload] = useState<ExistingBusinessInput>(INITIAL_EXISTING);
  const [levers, setLevers] = useState<WhatIfLevers>(INITIAL_LEVERS);
  const [results, setResults] = useState<FullAnalysisResponse | null>(null);
  const [supermarketData, setSupermarketData] = useState<SupermarketAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const runAnalysis = async (params: {
    activePov: BusinessPOV;
    newPayload?: NewBusinessInput;
    exPayload?: ExistingBusinessInput;
    customLevers?: WhatIfLevers;
    stayOnCurrentView?: boolean;
  }) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiClient.runFullAnalysis({
        pov: params.activePov,
        new_business: params.activePov === 'new_business' ? params.newPayload || lastNewPayload : undefined,
        existing_business: params.activePov === 'existing_business' ? params.exPayload || lastExPayload : undefined,
        whatif_levers: params.customLevers || levers,
      });
      setResults(res);
      if (!params.stayOnCurrentView) setView('dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to connect to WHATIF backend');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-sand-warm text-ink flex flex-col font-sans selection:bg-forest selection:text-sand-warm">
      {/* 1. Fullscreen Logo Reveal Intro Video Experience */}
      {showIntro && <LogoRevealIntro onFinish={() => setShowIntro(false)} />}

      {/* 2. Premium Navigation Header */}
      <LayoutHeader
        activeView={view}
        onNavigate={(next) => {
          setErrorMsg('');
          setView(next);
        }}
        pov={pov}
        hasResults={Boolean(results)}
        onReset={() => {
          setView('landing');
          setErrorMsg('');
        }}
        currentLanguage={language}
        onLanguageChange={setLanguage}
      />

      {/* Error alert toast */}
      {errorMsg && (
        <div className="max-w-5xl mx-auto mt-4 px-4 w-full no-print">
          <div className="rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3 text-xs text-rose-900 font-medium shadow-sm">
            {errorMsg}
          </div>
        </div>
      )}

      {/* 3. Main Views */}
      <main className="flex-1">
        {view === 'landing' && (
          <LandingPage
            loading={loading}
            currentLanguage={language}
            onSelectPOV={async (selected) => {
              setErrorMsg('');
              setPov(selected);
              if (selected === 'new_business') {
                setLastNewPayload(INITIAL_NEW);
                setView('inputs');
              } else {
                setLoading(true);
                try {
                  const demo = await apiClient.getSupermarketDemo();
                  setSupermarketData(demo);
                  setView('supermarket');
                } catch (e) {
                  setErrorMsg(e instanceof Error ? e.message : 'Failed to connect to supermarket analysis backend');
                } finally {
                  setLoading(false);
                }
              }
            }}
            onQuickDemo={async (selected) => {
              setErrorMsg('');
              setPov(selected);
              if (selected === 'new_business') {
                setLastNewPayload(DEMO_NEW);
                await runAnalysis({ activePov: 'new_business', newPayload: DEMO_NEW });
              } else {
                setLoading(true);
                try {
                  const demo = await apiClient.getSupermarketDemo();
                  setSupermarketData(demo);
                  setView('supermarket');
                } catch (e) {
                  setErrorMsg(e instanceof Error ? e.message : 'Failed to connect to supermarket demo backend');
                } finally {
                  setLoading(false);
                }
              }
            }}
          />
        )}

        {view === 'inputs' && pov && (
          <MinimumInputForm
            pov={pov}
            initialNew={lastNewPayload}
            initialExisting={lastExPayload}
            onBack={() => {
              setErrorMsg('');
              setView('landing');
            }}
            onError={setErrorMsg}
            loading={loading}
            onSubmitAnalysis={async (payload) => {
              if (payload.new_business) setLastNewPayload(payload.new_business);
              if (payload.existing_business) setLastExPayload(payload.existing_business);
              await runAnalysis({
                activePov: pov,
                newPayload: payload.new_business,
                exPayload: payload.existing_business,
              });
            }}
          />
        )}

        {view === 'dashboard' && results && (
          <ResultsDashboard data={results} onNavigate={setView} />
        )}

        {view === 'map' && results && (
          <MarketCompetitorMapPage
            key={results.analysis_id}
            pov={results.pov}
            businessTitle={results.business_title}
            centerLat={results.lat}
            centerLng={results.lng}
            localityLabel={results.location_label}
            initialRadiusM={results.radius_m}
            initialBusinesses={results.discovered_businesses}
            initialMarketAnalysis={results.market_analysis}
            initialAiInsights={results.location_ai_insights}
          />
        )}

        {view === 'whatif' && results && (
          <WhatIfSimulatorPanel
            levers={levers}
            scenarios={results.scenarios}
            sensitivity={results.sensitivity_drivers}
            loading={loading}
            onRunSimulation={async (nextLevers) => {
              setLevers(nextLevers);
              await runAnalysis({
                activePov: results.pov,
                customLevers: nextLevers,
                stayOnCurrentView: true,
              });
            }}
          />
        )}

        {view === 'risk' && results && <RiskAssessmentPanel risk={results.risk_assessment} />}

        {view === 'supermarket' && supermarketData && (
          <SupermarketDashboard
            data={supermarketData}
            onDataUpdate={setSupermarketData}
            onBack={() => {
              setErrorMsg('');
              setView('landing');
            }}
          />
        )}

        {view === 'admin' && (
          <AdminPanel
            onBack={() => {
              setErrorMsg('');
              setView('landing');
            }}
          />
        )}
      </main>

      {/* 4. Multilingual Floating AI Chatbot (Kannada, English, Hindi) */}
      <MultilingualChatbot
        currentLanguage={language}
        onLanguageChange={setLanguage}
        analysisContext={results}
      />
    </div>
  );
}
