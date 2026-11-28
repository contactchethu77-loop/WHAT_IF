import React, { useState } from 'react';
import { apiClient } from './api/client';
import { LandingPage } from './components/LandingPage';
import { LayoutHeader, type ActiveView } from './components/LayoutHeader';
import { LogoRevealIntro } from './components/LogoRevealIntro';
import { MarketCompetitorMapPage } from './components/MarketCompetitorMapPage';
import { MinimumInputForm } from './components/MinimumInputForm';
import { MultilingualChatbot } from './components/MultilingualChatbot';
import { ResultsDashboard } from './components/ResultsDashboard';
import { RiskAssessmentPanel } from './components/RiskAssessmentPanel';
import { WhatIfSimulatorPanel } from './components/WhatIfSimulatorPanel';
import type {
  BusinessPOV,
  ExistingBusinessInput,
  FullAnalysisResponse,
  NewBusinessInput,
  WhatIfLevers,
} from './types/whatif';

const INITIAL_NEW: NewBusinessInput = {
  pov: 'new_business',
  business_idea: 'Specialty Coffee Shop',
  business_domain: 'Food & Beverage / Specialty Café',
  venture_type: 'local_business',
  offering_type: 'both',
  primary_product_or_service: 'Specialty Espresso, Craft Beverages & Bottled Cold Brew',
  target_audience: 'Young professionals, students & remote workers',
  operating_channel: 'omnichannel',
  planned_team_size: 4,
  target_monthly_rent: 65000,
  launch_timeline: '3-6 months',
  location: {
    country: 'India',
    state: 'Karnataka',
    city: 'Bengaluru',
    locality: 'Koramangala',
    address: '80 Feet Road',
    pin_code: '560034',
    lat: 12.9352,
    lng: 77.6245,
  },
  available_investment: 2200000,
  business_model: 'Dine-in Café + Grab-and-Go + Delivery',
  expected_monthly_profit: 180000,
  products: [
    {
      name: 'Specialty Espresso & Latte',
      unit_cost: 85,
      selling_price: 260,
      estimated_monthly_units: 1650,
      initial_investment: 1400000,
      category: 'Fresh Barista Beverage',
      target_customer_segment: 'Daily office commuters & cafe visitors',
      demand_type: 'daily_habit',
      differentiation_note: 'Single-origin roasts with <3 min grab-and-go prep',
    },
    {
      name: 'Artisan Cold Brew Bottle',
      unit_cost: 110,
      selling_price: 320,
      estimated_monthly_units: 720,
      initial_investment: 550000,
      category: 'Packaged Beverage',
      target_customer_segment: 'Fitness crowd, WFH tech workers & evening retail buyers',
      demand_type: 'discretionary',
      differentiation_note: '72-hour steep, 7-day fridge shelf life for delivery',
    },
  ],
  follow_up_answers: {},
  uploaded_rows: [],
  radius_m: 3000,
};

const INITIAL_EXISTING: ExistingBusinessInput = {
  pov: 'existing_business',
  business_type: 'Supermarket',
  location: {
    country: 'India',
    state: 'Karnataka',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    address: '100 Feet Road',
    pin_code: '560038',
    lat: 12.9784,
    lng: 77.6408,
  },
  monthly_revenue: 1650000,
  monthly_expenses: 1320000,
  main_challenge: 'Margin pressure from quick-commerce and rising lease cost',
  desired_improvement: 'Increase monthly net profit by 12% and optimize slow-moving SKUs',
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
            onSelectPOV={(selected) => {
              setErrorMsg('');
              setPov(selected);
              setView('inputs');
            }}
            onQuickDemo={async (selected) => {
              setErrorMsg('');
              setPov(selected);
              if (selected === 'new_business') {
                setLastNewPayload(INITIAL_NEW);
                await runAnalysis({ activePov: 'new_business', newPayload: INITIAL_NEW });
              } else {
                setLastExPayload(INITIAL_EXISTING);
                await runAnalysis({ activePov: 'existing_business', exPayload: INITIAL_EXISTING });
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
