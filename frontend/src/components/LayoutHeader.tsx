import React from 'react';
import { Compass, Database, Globe, LayoutDashboard, MapPin, ShieldAlert, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { BusinessPOV } from '../types/whatif';

export type ActiveView = 'landing' | 'inputs' | 'dashboard' | 'map' | 'whatif' | 'risk' | 'ml' | 'admin' | 'supermarket';

interface LayoutHeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  pov: BusinessPOV | null;
  hasResults: boolean;
  onReset: () => void;
  currentLanguage: 'en' | 'kn' | 'hi';
  onLanguageChange: (lang: 'en' | 'kn' | 'hi') => void;
}

const HEADER_I18N = {
  en: {
    home: 'Home',
    explore: 'Explore',
    howItWorks: 'How It Works',
    analysis: 'Business Analysis',
    about: 'About',
    getStarted: 'Get Started',
    simulator: '360° SaaS',
    subtitle: 'Simulate. Analyse. Predict. Decide.',
    overview: 'Overview',
    marketMap: 'Market Map',
    whatif: 'What-If Simulator',
    risk: 'Risk Engine',
    pov1: 'POV 1 · Startup',
    pov2: 'POV 2 · Supermarket',
  },
  kn: {
    home: 'ಮುಖಪುಟ',
    explore: 'ಪರಿಶೋಧನೆ',
    howItWorks: 'ಇದು ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
    analysis: 'ವ್ಯವಹಾರ ವಿಶ್ಲೇಷಣೆ',
    about: 'ನಮ್ಮ ಬಗ್ಗೆ',
    getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
    simulator: '360° SaaS',
    subtitle: 'ಸಿಮ್ಯುಲೇಟ್. ವಿಶ್ಲೇಷಿಸಿ. ಮುನ್ಸೂಚಿಸಿ. ನಿರ್ಧರಿಸಿ.',
    overview: 'ಅವಲೋಕನ',
    marketMap: 'ಮಾರುಕಟ್ಟೆ ನಕ್ಷೆ',
    whatif: 'What-If ಸಿಮ್ಯುಲೇಟರ್',
    risk: 'ಅಪಾಯ ಎಂಜಿನ್',
    pov1: 'POV 1 · ಹೊಸ ವ್ಯಾಪಾರ',
    pov2: 'POV 2 · ಸೂಪರ್ಮಾರ್ಕೆಟ್',
  },
  hi: {
    home: 'होम',
    explore: 'एक्सप्लोर',
    howItWorks: 'यह कैसे काम करता है',
    analysis: 'बिजनेस एनालिसिस',
    about: 'परिचय',
    getStarted: 'शुरू करें',
    simulator: '360° SaaS',
    subtitle: 'सिमुलेट करें. विश्लेषण करें. भविष्यवाणी करें. निर्णय लें.',
    overview: 'अवलोकन',
    marketMap: 'मार्केट मैप',
    whatif: 'What-If सिमुलेटर',
    risk: 'जोखिम इंजन',
    pov1: 'POV 1 · स्टार्टअप',
    pov2: 'POV 2 · सुपरमार्केट',
  },
};

export function LayoutHeader({
  activeView,
  onNavigate,
  pov,
  hasResults,
  onReset,
  currentLanguage,
  onLanguageChange,
}: LayoutHeaderProps) {
  const isDashboardMode = activeView !== 'landing';
  const t = HEADER_I18N[currentLanguage] || HEADER_I18N.en;

  return (
    <header className="sticky top-0 z-40 bg-forest-deep text-sand-warm border-b border-forest-border shadow-md no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        {/* Left: Brand Logo */}
        <button
          onClick={onReset}
          className="flex items-center gap-3 text-left group transition-transform hover:scale-[1.01]"
          title="Return to Home"
        >
          <div className="w-10 h-10 rounded-xl bg-forest border border-sand/30 flex items-center justify-center text-sand group-hover:bg-forest-light transition shadow-subtle">
            <Compass className="w-5 h-5 text-sand" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-tight text-lg text-sand font-sans">WHATIF</span>
              <span className="text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full bg-forest text-sand-dark border border-forest-border uppercase">
                {t.simulator}
              </span>
            </div>
            <p className="text-[11px] text-sand/70 hidden sm:block font-medium">
              {t.subtitle}
            </p>
          </div>
        </button>

        {/* Center: Navigation Links */}
        {!isDashboardMode ? (
          <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-sand/80">
            <button
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-sand transition-colors"
            >
              {t.home}
            </button>
            <a href="#features" className="hover:text-sand transition-colors">
              {t.explore}
            </a>
            <a href="#how-it-works" className="hover:text-sand transition-colors">
              {t.howItWorks}
            </a>
            <a href="#modes" className="hover:text-sand transition-colors">
              {t.analysis}
            </a>
            <a href="#about" className="hover:text-sand transition-colors">
              {t.about}
            </a>
          </nav>
        ) : (
          /* When in analysis mode, show the active dashboard module tabs */
          <nav className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              onClick={() => onNavigate('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                activeView === 'dashboard'
                  ? 'bg-sand text-forest-deep shadow'
                  : 'text-sand/70 hover:bg-forest hover:text-sand'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              {t.overview}
            </button>
            <button
              onClick={() => onNavigate('map')}
              disabled={!hasResults}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition disabled:opacity-40 ${
                activeView === 'map'
                  ? 'bg-sand text-forest-deep shadow'
                  : 'text-sand/70 hover:bg-forest hover:text-sand'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {t.marketMap}
            </button>
            <button
              onClick={() => onNavigate('whatif')}
              disabled={!hasResults}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition disabled:opacity-40 ${
                activeView === 'whatif'
                  ? 'bg-sand text-forest-deep shadow'
                  : 'text-sand/70 hover:bg-forest hover:text-sand'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t.whatif}
            </button>
            <button
              onClick={() => onNavigate('risk')}
              disabled={!hasResults}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition disabled:opacity-40 ${
                activeView === 'risk'
                  ? 'bg-sand text-forest-deep shadow'
                  : 'text-sand/70 hover:bg-forest hover:text-sand'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {t.risk}
            </button>
          </nav>
        )}

        {/* Right: Language Selector + Get Started / POV Badge */}
        <div className="flex items-center gap-3">
          {/* Survey & Dataset Manager */}
          <button
            onClick={() => onNavigate('admin')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
              activeView === 'admin'
                ? 'bg-sand text-forest-deep border-sand shadow-sm'
                : 'bg-forest/80 text-sand/80 hover:text-sand border-forest-border hover:bg-forest'
            }`}
            title="Tumakuru Coffee Shop Field Survey & Dataset Manager"
          >
            <Database className="w-3 h-3 text-accent-green" />
            <span>Field Data</span>
          </button>
          {/* Multilingual Selector (EN / KN / HI) */}
          <div className="flex items-center bg-forest border border-forest-border rounded-xl p-0.5 text-xs">
            <div className="px-1.5 text-sand/60 hidden sm:block">
              <Globe className="w-3.5 h-3.5" />
            </div>
            <button
              onClick={() => onLanguageChange('en')}
              className={`px-2 py-1 rounded-lg font-semibold transition ${
                currentLanguage === 'en'
                  ? 'bg-sand text-forest-deep shadow-sm'
                  : 'text-sand/70 hover:text-sand'
              }`}
              title="English"
            >
              EN
            </button>
            <button
              onClick={() => onLanguageChange('kn')}
              className={`px-2 py-1 rounded-lg font-semibold transition ${
                currentLanguage === 'kn'
                  ? 'bg-sand text-forest-deep shadow-sm'
                  : 'text-sand/70 hover:text-sand'
              }`}
              title="ಕನ್ನಡ (Kannada)"
            >
              ಕನ್ನ
            </button>
            <button
              onClick={() => onLanguageChange('hi')}
              className={`px-2 py-1 rounded-lg font-semibold transition ${
                currentLanguage === 'hi'
                  ? 'bg-sand text-forest-deep shadow-sm'
                  : 'text-sand/70 hover:text-sand'
              }`}
              title="हिन्दी (Hindi)"
            >
              हिं
            </button>
          </div>

          {/* Active POV Badge or Get Started Button */}
          {pov && isDashboardMode ? (
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full border hidden md:inline-block ${
                pov === 'new_business'
                  ? 'bg-accent-green/20 text-accent-soft border-accent-green/40'
                  : 'bg-sand/15 text-sand border-sand/30'
              }`}
            >
              {pov === 'new_business' ? t.pov1 : t.pov2}
            </span>
          ) : (
            <a
              href="#modes"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-sand hover:bg-sand-dark text-forest-deep text-xs sm:text-sm font-bold shadow-subtle transition-all transform hover:-translate-y-0.5"
            >
              <Sparkles className="w-4 h-4 text-forest-deep" />
              {t.getStarted}
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
