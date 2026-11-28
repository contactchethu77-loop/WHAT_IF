import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  Globe,
  Layers,
  LineChart,
  Loader2,
  MapPin,
  PieChart,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { BusinessPOV } from '../types/whatif';

interface LandingPageProps {
  onSelectPOV: (pov: BusinessPOV) => void;
  onQuickDemo: (pov: BusinessPOV) => void;
  loading?: boolean;
  currentLanguage?: 'en' | 'kn' | 'hi';
}

const I18N_LANDING = {
  en: {
    heroBadge: 'WHATIF · Tumakuru Coffee Shop Business Simulator',
    heroTitlePrefix: 'Start Your ',
    heroTitleHighlight: 'Coffee Shop Business.',
    heroSubtext: 'Evaluate your coffee shop idea, understand customer demand, analyse nearby coffee shops, estimate investment and predict business performance before investing.',
    startAnalysis: 'Start Coffee Shop Analysis',
    exploreFeatures: 'Explore Features',
    microLogins: 'Zero Forced Logins',
    microOsm: 'Tumakuru City Boundary & OSM',
    microLevers: '12-Lever Coffee What-If Engine',
    dashSimPreview: 'Tumakuru Coffee Simulator',
    dashLiveModel: 'Active Dataset: DS-BASELINE-001',
    dashRev: 'Monthly Revenue',
    dashRevGrowth: '+14.2% Growth Baseline',
    dashMargin: 'Net Profit Margin',
    dashMarginSub: '₹1,05,400 / month',
    dashRisk: 'Coffee Venture Risk Score',
    dashRiskSub: '28% · Low Risk',
    dashVerdictTitle: '10-Dimension Verdict',
    dashVerdict: 'PROCEED WITH CONFIDENCE',
    dashScore: 'Score: 82/100',
    featHeading: 'Engineered for Tumakuru Coffee Entrepreneurs',
    featSubtext: 'Four cohesive intelligence layers working continuously behind minimal coffee shop inputs.',
    card1Title: 'Local Coffee Market Intelligence',
    card1Desc: 'Authoritative Tumakuru City Corporation boundary and live OSM cafe competitor discovery.',
    card2Title: 'Coffee Unit Economics & Simulation',
    card2Desc: 'Simulate cup prices, bean & dairy inflation, barista wages, and wastage across 5 scenarios.',
    card3Title: 'Location & Risk Assessment',
    card3Desc: 'Quantified 0–100% weighted risk breakdown covering Tumakuru pin codes, rent, and runway.',
    card4Title: 'Multilingual Coffee Advisor',
    card4Desc: 'Multilingual Gemini copilot delivering grounded advisory in Kannada, English, and Hindi.',
    workHeading: 'How WHATIF Evaluates Your Coffee Shop',
    workSubtext: 'Five transparent steps from field survey inputs to verified strategic clarity in Tumakuru.',
    step1Title: 'Survey & Idea Input',
    step1Desc: 'Upload field survey Excel workbook or enter initial Tumakuru cafe parameters.',
    step2Title: 'Tumakuru City Boundary & Competitors',
    step2Desc: 'Validates Tumakuru corporation boundary (Wards 1–35) and pinpoints rival cafes.',
    step3Title: 'Scenario Simulation',
    step3Desc: 'Calculate Best, Worst, and 12-lever coffee sensitivity curves.',
    step4Title: 'Risk Assessment',
    step4Desc: 'Weighted risk percentage across capital, footfall, dairy costs, and location.',
    step5Title: 'Coffee Feasibility Verdict',
    step5Desc: 'Actionable 10-point verdict: Proceed, Improve, or Reconsider before investing.',
    modesHeading: 'Tumakuru Coffee Shop Feasibility Simulator',
    modesSubtext: 'Exclusively focused on evaluating a new coffee shop / cafe within Tumakuru City Corporation.',
    pov1Badge: 'Focused Feasibility · Tumakuru City',
    pov1Title: 'Start Your Coffee Shop Business',
    pov1Desc: 'Evaluate your coffee shop idea, understand customer demand, analyse nearby coffee shops, estimate investment and predict business performance before investing.',
    pov1B1: 'Field survey Excel template with customer preferences & menu economics',
    pov1B2: 'Strict Tumakuru City Corporation boundary enforcement (PINs 572101–572107)',
    pov1B3: 'Automated ML demand forecasting with statistical 95% confidence intervals',
    pov1BtnPrimary: 'Start Coffee Shop Evaluation',
    pov1BtnDemo: 'Try Tumakuru Coffee Demo',
    pov2Badge: 'Operational Cafe · Tumakuru City',
    pov2Title: 'Analyse Operating Coffee Shop',
    pov2Desc: 'Diagnostic for existing Tumakuru cafes. Upload historical monthly actuals, diagnose dairy/bean cost leaks, and simulate footfall swings.',
    pov2B1: 'Monthly actuals P&L and unit margin diagnosis',
    pov2B2: 'Excel survey upload for instant dataset retraining',
    pov2B3: 'Simulate milk/bean price spikes, rent hikes & delivery commissions',
    pov2BtnPrimary: 'Analyse Operating Cafe',
    pov2BtnDemo: 'Try Existing Cafe Demo',
    benefit1Title: 'Tumakuru-Grounded Intelligence',
    benefit1Desc: 'Every calculation is verified against the official Tumakuru City Corporation boundary and local cafe survey data.',
    benefit2Title: 'No Financial Degree Needed',
    benefit2Desc: 'We translate cup break-even, contribution margins, and payback periods into clear, visual charts and practical verdicts.',
    benefit3Title: 'Multilingual AI Copilot',
    benefit3Desc: 'Ask business questions naturally in Kannada, English, or Hindi, tailored to Tumakuru local coffee dynamics.',
    finalHeading: 'Ready to Launch Your Tumakuru Coffee Shop?',
    finalSubtext: 'Run a complete 360° coffee business simulation in under two minutes with zero registration or credit card required.',
    finalCta: 'Start Coffee Simulation Now',
    footerSub: 'Tumakuru City Coffee Shop Feasibility Simulator & Decision System',
    footerCopy: '© 2026 WHATIF Platform. Built with OpenStreetMap & Google Gemini AI for Tumakuru City.',
  },
  kn: {
    heroBadge: 'WHATIF · ತುಮಕೂರು ಕಾಫಿ ಶಾಪ್ ಬಿಸಿನೆಸ್ ಸಿಮ್ಯುಲೇಟರ್',
    heroTitlePrefix: '',
    heroTitleHighlight: 'ನಿಮ್ಮ ಕಾಫಿ ಶಾಪ್ ವ್ಯವಹಾರವನ್ನು ಪ್ರಾರಂಭಿಸಿ',
    heroSubtext: 'ಹೂಡಿಕೆ ಮಾಡುವ ಮುನ್ನ ನಿಮ್ಮ ಕಾಫಿ ಶಾಪ್ ಕಲ್ಪನೆಯನ್ನು ಮೌಲ್ಯಮಾಪನ ಮಾಡಿ, ಗ್ರಾಹಕರ ಬೇಡಿಕೆಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ, ಹತ್ತಿರದ ಕಾಫಿ ಶಾಪ್‌ಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಿ, ಹೂಡಿಕೆಯನ್ನು ಅಂದಾಜು ಮಾಡಿ ಮತ್ತು ವ್ಯವಹಾರದ ಕಾರ್ಯಕ್ಷಮತೆಯನ್ನು ಊಹಿಸಿ.',
    startAnalysis: 'ಕಾಫಿ ಶಾಪ್ ವಿಶ್ಲೇಷಣೆ ಪ್ರಾರಂಭಿಸಿ',
    exploreFeatures: 'ವೈಶಿಷ್ಟ್ಯಗಳನ್ನು ಅನ್ವೇಷಿಸಿ',
    microLogins: 'ಯಾವುದೇ ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ',
    microOsm: 'ತುಮಕೂರು ನಗರ ಗಡಿ ಮತ್ತು OSM',
    microLevers: '12-ನಿಯಂತ್ರಣ ಕಾಫಿ ವಾಟ್-ಇಫ್ ಎಂಜಿನ್',
    dashSimPreview: 'ತುಮಕೂರು ಕಾಫಿ ಸಿಮ್ಯುಲೇಶನ್',
    dashLiveModel: 'ಲೈವ್ ಡೇಟಾಸೆಟ್: DS-BASELINE-001',
    dashRev: 'ಮಾಸಿಕ ಆದಾಯ',
    dashRevGrowth: '+14.2% ಬೆಳವಣಿಗೆಯ ಅಂದಾಜು',
    dashMargin: 'ನಿವ್ವಳ ಲಾಭದ ಮಾರ್ಜಿನ್',
    dashMarginSub: '₹1,05,400 / ತಿಂಗಳಿಗೆ',
    dashRisk: 'ಕಾಫಿ ಅಪಾಯ ಸ್ಕೋರ್',
    dashRiskSub: '28% · ಕಡಿಮೆ ಅಪಾಯ',
    dashVerdictTitle: '10-ಆಯಾಮಗಳ ತೀರ್ಪು',
    dashVerdict: 'ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಮುಂದುವರಿಯಿರಿ',
    dashScore: 'ಸ್ಕೋರ್: 82/100',
    featHeading: 'ತುಮಕೂರಿನ ಕಾಫಿ ಉದ್ಯಮಿಗಳಿಗಾಗಿ ವಿಶೇಷ ವಿನ್ಯಾಸ',
    featSubtext: 'ಕನಿಷ್ಠ ಇನ್‌ಪುಟ್‌ನೊಂದಿಗೆ ಸತತವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುವ ನಾಲ್ಕು ಬುದ್ಧಿಮತ್ತೆ ಹಂತಗಳು.',
    card1Title: 'ಸ್ಥಳೀಯ ಕಾಫಿ ಮಾರುಕಟ್ಟೆ ಬುದ್ಧಿಮತ್ತೆ',
    card1Desc: 'ತುಮಕೂರು ನಗರ ಪಾಲಿಕೆ ಗಡಿ ಮತ್ತು ನೇರ ಕೆಫೆ ಸ್ಪರ್ಧಿಗಳ ಓಪನ್‌ಸ್ಟ್ರೀಟ್‌ಮ್ಯಾಪ್ ನಕ್ಷೆ.',
    card2Title: 'ಕಾಫಿ ಯುನಿಟ್ ಎಕನಾಮಿಕ್ಸ್',
    card2Desc: 'ಕಪ್ ಬೆಲೆ, ಹಾಲು ಮತ್ತು ಕಾಫಿ ಬೀಜಗಳ ದರ ಏರಿಕೆಯನ್ನು 5 ಸನ್ನಿವೇಶಗಳಲ್ಲಿ ನೈಜ ಸಮಯದಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ.',
    card3Title: 'ಸ್ಥಳ ಮತ್ತು ಅಪಾಯ ವಿಶ್ಲೇಷಣೆ',
    card3Desc: 'ತುಮಕೂರು ಪಿನ್ ಕೋಡ್, ಬಾಡಿಗೆ ಮತ್ತು ಬಂಡವಾಳವನ್ನು ಒಳಗೊಂಡ ತೂಕದ ಅಪಾಯ ವಿಶ್ಲೇಷಣೆ.',
    card4Title: 'ಬಹುಭಾಷಾ ಕಾಫಿ ಸಲಹೆಗಾರ',
    card4Desc: 'ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸೂಕ್ತ ಕಾಫಿ ವ್ಯವಹಾರ ಮಾರ್ಗದರ್ಶನ ನೀಡುವ ಜೆಮಿನಿ AI.',
    workHeading: 'WHATIF ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
    workSubtext: 'ಫೀಲ್ಡ್ ಸಮೀಕ್ಷೆಯಿಂದ ತುಮಕೂರಿನಲ್ಲಿ ಕಾರ್ಯತಂತ್ರದ ಸ್ಪಷ್ಟತೆಯವರೆಗಿನ 5 ಹಂತಗಳು.',
    step1Title: 'ಸಮೀಕ್ಷೆ ಮತ್ತು ಕಲ್ಪನೆ ಇನ್‌ಪುಟ್',
    step1Desc: 'ಎಕ್ಸೆಲ್ ಸಮೀಕ್ಷೆ ವರ್ಕ್‌ಬುಕ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಆರಂಭಿಕ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.',
    step2Title: 'ತುಮಕೂರು ನಗರ ಗಡಿ ಪರಿಶೀಲನೆ',
    step2Desc: 'ತುಮಕೂರು ನಗರ ಪಾಲಿಕೆ ಗಡಿ (ವಾರ್ಡ್ 1-35) ಖಚಿತಪಡಿಸಿ ಸ್ಪರ್ಧಿಗಳನ್ನು ಗುರುತಿಸಿ.',
    step3Title: 'ಸನ್ನಿವೇಶ ಸಿಮ್ಯುಲೇಶನ್',
    step3Desc: 'ಅತ್ಯುತ್ತಮ, ಕನಿಷ್ಠ ಮತ್ತು 12 ಕಾಫಿ ಲೀವರ್‌ಗಳ ಸಿಮ್ಯುಲೇಶನ್.',
    step4Title: 'ಅಪಾಯ ಮೌಲ್ಯಮಾಪನ',
    step4Desc: 'ಹಾಲು ವೆಚ್ಚ, ಸ್ಥಳ ಮತ್ತು ಫುಟ್‌ಫಾಲ್ ಆಧಾರಿತ ತೂಕದ ಅಪಾಯ ಸೂಚಕ.',
    step5Title: 'ಕಾಫಿ ಕಾರ್ಯಸಾಧ್ಯತಾ ತೀರ್ಪು',
    step5Desc: 'ಹೂಡಿಕೆಗೆ ಮುನ್ನ ಮುಂದುವರಿಯಿರಿ ಅಥವಾ ಮರುಪರಿಶೀಲಿಸಿ ಎಂಬ ಸ್ಪಷ್ಟ ತೀರ್ಪು.',
    modesHeading: 'ತುಮಕೂರು ಕಾಫಿ ಶಾಪ್ ಕಾರ್ಯಸಾಧ್ಯತಾ ಸಿಮ್ಯುಲೇಟರ್',
    modesSubtext: 'ತುಮಕೂರು ನಗರ ಪಾಲಿಕೆ ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ಹೊಸ ಕಾಫಿ ಶಾಪ್ / ಕೆಫೆ ಪ್ರಾರಂಭಿಸಲು ಮಾತ್ರ ಸೀಮಿತವಾಗಿದೆ.',
    pov1Badge: 'ವಿಶೇಷ ಕಾರ್ಯಸಾಧ್ಯತೆ · ತುಮಕೂರು ನಗರ',
    pov1Title: 'ನಿಮ್ಮ ಕಾಫಿ ಶಾಪ್ ವ್ಯವಹಾರವನ್ನು ಪ್ರಾರಂಭಿಸಿ',
    pov1Desc: 'ಹೂಡಿಕೆ ಮಾಡುವ ಮುನ್ನ ನಿಮ್ಮ ಕಾಫಿ ಶಾಪ್ ಕಲ್ಪನೆಯನ್ನು ಮೌಲ್ಯಮಾಪನ ಮಾಡಿ, ಗ್ರಾಹಕರ ಬೇಡಿಕೆಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ, ಹತ್ತಿರದ ಕಾಫಿ ಶಾಪ್‌ಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಿ, ಹೂಡಿಕೆಯನ್ನು ಅಂದಾಜು ಮಾಡಿ ಮತ್ತು ವ್ಯವಹಾರದ ಕಾರ್ಯಕ್ಷಮತೆಯನ್ನು ಊಹಿಸಿ.',
    pov1B1: 'ಗ್ರಾಹಕರ ಆದ್ಯತೆಗಳು ಮತ್ತು ಮೆನು ಎಕನಾಮಿಕ್ಸ್ ಹೊಂದಿರುವ ಎಕ್ಸೆಲ್ ಟೆಂಪ್ಲೇಟ್',
    pov1B2: 'ತುಮಕೂರು ನಗರ ಪಾಲಿಕೆ ಗಡಿ ಪರಿಶೀಲನೆ (ಪಿನ್ 572101-572107)',
    pov1B3: '95% ವಿಶ್ವಾಸಾರ್ಹತೆಯೊಂದಿಗೆ ಸ್ವಯಂಚಾಲಿತ ML ಬೇಡಿಕೆ ಮುನ್ಸೂಚನೆ',
    pov1BtnPrimary: 'ಕಾಫಿ ಶಾಪ್ ಮೌಲ್ಯಮಾಪನ ಪ್ರಾರಂಭಿಸಿ',
    pov1BtnDemo: 'ತುಮಕೂರು ಕಾಫಿ ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ',
    pov2Badge: 'ಕಾರ್ಯಾಚರಣೆಯಲ್ಲಿರುವ ಕೆಫೆ',
    pov2Title: 'ಚಾಲ್ತಿ ಕಾಫಿ ಶಾಪ್ ವಿಶ್ಲೇಷಿಸಿ',
    pov2Desc: 'ಹಾಲು ಮತ್ತು ಬೀಜಗಳ ವೆಚ್ಚದ ಸೋರಿಕೆ ಪತ್ತೆಹಚ್ಚಿ, ಮಾಸಿಕ ಲೆಕ್ಕಪತ್ರ ವಿಶ್ಲೇಷಿಸಿ.',
    pov2B1: 'ಮಾಸಿಕ ಆದಾಯ ಮತ್ತು ಯುನಿಟ್ ಮಾರ್ಜಿನ್ ತಪಾಸಣೆ',
    pov2B2: 'ತ್ವರಿತ ಎಕ್ಸೆಲ್ ಸಮೀಕ್ಷೆ ಅಪ್‌ಲೋಡ್ ಮತ್ತು ML ರಿಟ್ರೇನಿಂಗ್',
    pov2B3: 'ಬೆಲೆ ಏರಿಕೆ ಮತ್ತು ಡೆಲಿವರಿ ಕಮಿಷನ್ ಸಿಮ್ಯುಲೇಶನ್',
    pov2BtnPrimary: 'ಚಾಲ್ತಿ ಕೆಫೆ ವಿಶ್ಲೇಷಿಸಿ',
    pov2BtnDemo: 'ಕಾಫಿ ಶಾಪ್ ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ',
    benefit1Title: 'ತುಮಕೂರಿನ ಆಧಾರಿತ ಮಾಹಿತಿ',
    benefit1Desc: 'ಪ್ರತಿಯೊಂದು ಲೆಕ್ಕಾಚಾರವು ಅಧಿಕೃತ ತುಮಕೂರು ನಗರ ಪಾಲಿಕೆ ಗಡಿ ಮತ್ತು ಸ್ಥಳೀಯ ಕಾಫಿ ಸಮೀಕ್ಷೆಯನ್ನು ಆಧರಿಸಿದೆ.',
    benefit2Title: 'ಹಣಕಾಸು ಪದವಿ ಅಗತ್ಯವಿಲ್ಲ',
    benefit2Desc: 'ಕಪ್ ಬ್ರೇಕ್-ಈವನ್ ಮತ್ತು ಮಾರ್ಜಿನ್ ಅನ್ನು ಸರಳ ಚಾರ್ಟ್‌ಗಳಲ್ಲಿ ಪ್ರಸ್ತುತಪಡಿಸುತ್ತೇವೆ.',
    benefit3Title: 'ಬಹುಭಾಷಾ AI ಮಾರ್ಗದರ್ಶಿ',
    benefit3Desc: 'ಕನ್ನಡದಲ್ಲಿ ನೈಸರ್ಗಿಕವಾಗಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ ತುಮಕೂರಿಗೆ ತಕ್ಕ ಪರಿಹಾರ ಪಡೆಯಿರಿ.',
    finalHeading: 'ತುಮಕೂರಿನಲ್ಲಿ ನಿಮ್ಮ ಕಾಫಿ ಶಾಪ್ ಪ್ರಾರಂಭಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
    finalSubtext: 'ಯಾವುದೇ ನೋಂದಣಿ ಇಲ್ಲದೆ 2 ನಿಮಿಷಗಳಲ್ಲಿ 360° ಕಾಫಿ ಸಿಮ್ಯುಲೇಶನ್ ನಡೆಸಿ.',
    finalCta: 'ಈಗಲೇ ಕಾಫಿ ಸಿಮ್ಯುಲೇಶನ್ ಪ್ರಾರಂಭಿಸಿ',
    footerSub: 'ತುಮಕೂರು ನಗರ ಕಾಫಿ ಶಾಪ್ ಕಾರ್ಯಸಾಧ್ಯತಾ ಸಿಮ್ಯುಲೇಟರ್',
    footerCopy: '© 2026 WHATIF ವೇದಿಕೆ. ತುಮಕೂರು ನಗರಕ್ಕಾಗಿ ಓಪನ್‌ಸ್ಟ್ರೀಟ್‌ಮ್ಯಾಪ್ ಮತ್ತು ಜೆಮಿನಿ AI ಸಹಯೋಗದೊಂದಿಗೆ.',
  },
  hi: {
    heroBadge: 'WHATIF · तुमकुरु कॉफ़ी शॉप बिज़नेस सिम्युलेटर',
    heroTitlePrefix: 'शुरू करें अपना ',
    heroTitleHighlight: 'कॉफ़ी शॉप बिज़नेस।',
    heroSubtext: 'निवेश करने से पहले अपने कॉफ़ी शॉप आइडिया का मूल्यांकन करें, ग्राहकों की मांग को समझें, आस-पास की कॉफ़ी दुकानों का विश्लेषण करें, निवेश का अनुमान लगाएं और बिज़नेस प्रदर्शन की भविष्यवाणी करें।',
    startAnalysis: 'कॉफ़ी शॉप विश्लेषण शुरू करें',
    exploreFeatures: 'सुविधाएं देखें',
    microLogins: 'बिना किसी लॉगिन के',
    microOsm: 'तुमकुरु सिटी बाउंड्री व OSM',
    microLevers: '12-लीवर कॉफ़ी वॉट-इफ़ इंजन',
    dashSimPreview: 'तुमकुरु कॉफ़ी सिम्युलेटर',
    dashLiveModel: 'सक्रिय डेटासेट: DS-BASELINE-001',
    dashRev: 'मासिक राजस्व',
    dashRevGrowth: '+14.2% विकास आधार रेखा',
    dashMargin: 'शुद्ध लाभ मार्जिन',
    dashMarginSub: '₹1,05,400 / प्रति माह',
    dashRisk: 'कॉफ़ी जोखिम स्कोर',
    dashRiskSub: '28% · कम जोखिम',
    dashVerdictTitle: '10-आयामी निर्णय',
    dashVerdict: 'आत्मविश्वास के साथ आगे बढ़ें',
    dashScore: 'स्कोर: 82/100',
    featHeading: 'तुमकुरु के कॉफ़ी उद्यमियों के लिए निर्मित',
    featSubtext: 'न्यूनतम इनपुट के पीछे काम करने वाली चार इंटेलिजेंस परतें।',
    card1Title: 'स्थानीय कॉफ़ी मार्केट इंटेलिजेंस',
    card1Desc: 'आधिकारिक तुमकुरु सिटी कॉर्पोरेशन सीमा और लाइव कैफ़े प्रतिस्पर्धियों की खोज।',
    card2Title: 'कॉफ़ी यूनिट इकोनॉमिक्स व सिमुलेशन',
    card2Desc: 'कप की कीमत, दूध व बीन्स की लागत और 12 लीवरों का 5 परिदृश्यों में परीक्षण।',
    card3Title: 'स्थान व जोखिम विश्लेषण',
    card3Desc: 'तुमकुरु पिन कोड, किराया व पूंजी को कवर करने वाला 0–100% भारित जोखिम स्कोर।',
    card4Title: 'बहुभाषी कॉफ़ी सलाहकार',
    card4Desc: 'कन्नड़, हिंदी और अंग्रेजी में तुमकुरु के लिए विशेष मार्गदर्शन देने वाला जेमिनी AI।',
    workHeading: 'WHATIF आपके कॉफ़ी बिज़नेस का मूल्यांकन कैसे करता है',
    workSubtext: 'फ़ील्ड सर्वे से लेकर तुमकुरु में रणनीतिक स्पष्टता तक के 5 पारदर्शी चरण।',
    step1Title: 'सर्वेक्षण व आइडिया इनपुट',
    step1Desc: 'एक्सेल सर्वे वर्कबुक अपलोड करें या प्रारंभिक विवरण दर्ज करें।',
    step2Title: 'तुमकुरु नगर निगम सीमा सत्यापन',
    step2Desc: 'वार्ड 1-35 सीमा की पुष्टि करें और निकटतम प्रतिस्पर्धियों को पहचानें।',
    step3Title: 'परिदृश्य सिमुलेशन',
    step3Desc: 'सर्वश्रेष्ठ, सबसे खराब और 12 कॉफ़ी लीवरों की गणना करें।',
    step4Title: 'जोखिम मूल्यांकन',
    step4Desc: 'दूध लागत, स्थान और फ़ुटफ़ॉल आधारित भारित जोखिम प्रतिशत।',
    step5Title: 'कॉफ़ी व्यवहार्यता निर्णय',
    step5Desc: 'निवेश से पहले आगे बढ़ें, सुधार करें या पुनर्विचार करें—स्पष्ट निर्णय।',
    modesHeading: 'तुमकुरु कॉफ़ी शॉप व्यवहार्यता सिम्युलेटर',
    modesSubtext: 'केवल तुमकुरु सिटी कॉर्पोरेशन सीमा के भीतर नए कॉफ़ी शॉप मूल्यांकन पर केंद्रित।',
    pov1Badge: 'विशेष व्यवहार्यता · तुमकुरु सिटी',
    pov1Title: 'Start Your Coffee Shop Business',
    pov1Desc: 'Evaluate your coffee shop idea, understand customer demand, analyse nearby coffee shops, estimate investment and predict business performance before investing.',
    pov1B1: 'ग्राहक प्राथमिकताओं व मेनू इकोनॉमिक्स वाला एक्सेल टेम्पलेट',
    pov1B2: 'तुमकुरु नगर निगम सीमा सत्यापन (पिन 572101-572107)',
    pov1B3: '95% सांख्यिकीय विश्वास अंतराल के साथ ML मांग भविष्यवाणी',
    pov1BtnPrimary: 'कॉफ़ी शॉप मूल्यांकन शुरू करें',
    pov1BtnDemo: 'तुमकुरु कॉफ़ी डेमो आज़माएं',
    pov2Badge: 'परिचालन कैफ़े · तुमकुरु सिटी',
    pov2Title: 'मौजूदा कॉफ़ी शॉप का विश्लेषण करें',
    pov2Desc: 'दूध व बीन्स की लागत लीकेज रोकें, मासिक लाभ-हानि का विश्लेषण करें।',
    pov2B1: 'मासिक राजस्व और यूनिट मार्जिन विश्लेषण',
    pov2B2: 'त्वरित एक्सेल सर्वे अपलोड और ML री-ट्रेनिंग',
    pov2B3: 'मूल्य परिवर्तन व डिलीवरी कमीशन का सिमुलेशन',
    pov2BtnPrimary: 'मौजूदा कैफ़े का विश्लेषण करें',
    pov2BtnDemo: 'कॉफ़ी शॉप डेमो आज़माएं',
    benefit1Title: 'तुमकुरु पर आधारित सत्य डेटा',
    benefit1Desc: 'हर गणना आधिकारिक तुमकुरु नगर निगम सीमा और वास्तविक कैफ़े सर्वे पर आधारित है।',
    benefit2Title: 'वित्तीय डिग्री की आवश्यकता नहीं',
    benefit2Desc: 'कप ब्रेक-इवन और लाभप्रदता को सरल विज़ुअल चार्ट्स में देखें।',
    benefit3Title: 'बहुभाषी AI कोपायलट',
    benefit3Desc: 'कन्नड़, हिंदी या अंग्रेजी में सवाल पूछें और सटीक उत्तर पाएं।',
    finalHeading: 'तुमकुरु में कॉफ़ी शॉप शुरू करने के लिए तैयार हैं?',
    finalSubtext: 'बिना किसी रजिस्ट्रेशन के 2 मिनट में 360° कॉफ़ी सिमुलेशन चलाएं।',
    finalCta: 'अभी कॉफ़ी सिमुलेशन शुरू करें',
    footerSub: 'तुमकुरु सिटी कॉफ़ी शॉप व्यवहार्यता सिम्युलेटर और निर्णय प्रणाली',
    footerCopy: '© 2026 WHATIF प्लेटफ़ॉर्म। तुमकुरु शहर के लिए ओपनस्ट्रीटमैप और जेमिनी AI द्वारा संचालित।',
  },
};

export function LandingPage({
  onSelectPOV,
  onQuickDemo,
  loading = false,
  currentLanguage = 'en',
}: LandingPageProps) {
  const t = I18N_LANDING[currentLanguage] || I18N_LANDING.en;

  return (
    <div className="bg-sand-warm text-ink space-y-24 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-12 md:pt-20 pb-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
          {/* Left Text & CTAs */}
          <div className="max-w-2xl space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sand border border-sand-border text-forest text-xs font-bold tracking-wide uppercase shadow-sm">
              <Compass className="w-4 h-4 text-forest" />
              {t.heroBadge}
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-forest-deep leading-[1.12]">
              {t.heroTitlePrefix}
              <span className="text-forest">
                {t.heroTitleHighlight}
              </span>
            </h1>

            <p className="text-ink-muted text-base sm:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {t.heroSubtext}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <a
                href="#modes"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-forest hover:bg-forest-deep text-sand-warm text-sm font-bold shadow-card transition-all transform hover:-translate-y-0.5"
              >
                {t.startAnalysis} <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#features"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-sand/60 hover:bg-sand border border-sand-border text-forest-deep text-sm font-semibold transition"
              >
                {t.exploreFeatures}
              </a>
            </div>

            {/* Micro Highlights */}
            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-ink-muted font-medium">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-forest" /> {t.microLogins}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-forest" /> {t.microOsm}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-forest" /> {t.microLevers}
              </span>
            </div>
          </div>

          {/* Right: Interactive Product Preview Card */}
          <div className="w-full lg:w-[480px] bg-forest-deep rounded-3xl p-6 sm:p-7 text-sand-warm shadow-elevated border border-forest-border relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-forest rounded-full blur-3xl opacity-40 pointer-events-none" />

            <div className="flex items-center justify-between pb-5 border-b border-forest-border/80">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-rose-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                <span className="text-xs font-bold text-sand/80 ml-2 tracking-wide uppercase">
                  {t.dashSimPreview}
                </span>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-forest text-accent-soft border border-forest-border">
                {t.dashLiveModel}
              </span>
            </div>

            {/* Quick Metrics Grid Preview */}
            <div className="grid grid-cols-2 gap-3.5 my-5">
              <div className="p-3.5 rounded-2xl bg-forest/80 border border-forest-border">
                <span className="text-[11px] text-sand/60 block font-medium">{t.dashRev}</span>
                <span className="text-xl font-extrabold text-sand">₹4,25,000</span>
                <span className="text-[10px] text-accent-soft block mt-1">{t.dashRevGrowth}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-forest/80 border border-forest-border">
                <span className="text-[11px] text-sand/60 block font-medium">{t.dashMargin}</span>
                <span className="text-xl font-extrabold text-accent-soft">24.8%</span>
                <span className="text-[10px] text-sand/60 block mt-1">{t.dashMarginSub}</span>
              </div>
            </div>

            {/* Risk Gauge Bar Preview */}
            <div className="p-3.5 rounded-2xl bg-forest/80 border border-forest-border space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-sand/80 font-medium">{t.dashRisk}</span>
                <span className="font-bold text-sand px-2 py-0.5 rounded bg-forest text-[11px]">
                  {t.dashRiskSub}
                </span>
              </div>
              <div className="w-full bg-forest-deep rounded-full h-2.5 overflow-hidden border border-forest-border">
                <div className="bg-accent-green h-2.5 rounded-full w-[28%]" />
              </div>
            </div>

            {/* Verdict Callout */}
            <div className="mt-4 p-3.5 rounded-2xl bg-sand text-forest-deep flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-forest">
                  {t.dashVerdictTitle}
                </span>
                <span className="text-sm font-extrabold block">{t.dashVerdict}</span>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-forest text-sand">
                {t.dashScore}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KEY FEATURE PREVIEW (4 Cards) */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <h2 className="text-3xl font-extrabold text-forest-deep">{t.featHeading}</h2>
          <p className="text-ink-muted text-sm sm:text-base">
            {t.featSubtext}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1 */}
          <div className="group rounded-2xl bg-white border border-sand-border p-6 shadow-subtle hover:shadow-card hover:border-forest/40 transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-sand/70 text-forest flex items-center justify-center mb-5 group-hover:bg-forest group-hover:text-sand transition-colors">
              <MapPin className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-forest-deep mb-2">{t.card1Title}</h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.card1Desc}
            </p>
          </div>

          {/* Card 2 */}
          <div className="group rounded-2xl bg-white border border-sand-border p-6 shadow-subtle hover:shadow-card hover:border-forest/40 transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-sand/70 text-forest flex items-center justify-center mb-5 group-hover:bg-forest group-hover:text-sand transition-colors">
              <SlidersHorizontal className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-forest-deep mb-2">{t.card2Title}</h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.card2Desc}
            </p>
          </div>

          {/* Card 3 */}
          <div className="group rounded-2xl bg-white border border-sand-border p-6 shadow-subtle hover:shadow-card hover:border-forest/40 transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-sand/70 text-forest flex items-center justify-center mb-5 group-hover:bg-forest group-hover:text-sand transition-colors">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-forest-deep mb-2">{t.card3Title}</h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.card3Desc}
            </p>
          </div>

          {/* Card 4 */}
          <div className="group rounded-2xl bg-white border border-sand-border p-6 shadow-subtle hover:shadow-card hover:border-forest/40 transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-12 h-12 rounded-xl bg-sand/70 text-forest flex items-center justify-center mb-5 group-hover:bg-forest group-hover:text-sand transition-colors">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-forest-deep mb-2">{t.card4Title}</h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.card4Desc}
            </p>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS (5-Step Visual Workflow) */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-sand/40 border border-sand-border p-8 sm:p-12">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
            <h2 className="text-3xl font-extrabold text-forest-deep">{t.workHeading}</h2>
            <p className="text-ink-muted text-sm">
              {t.workSubtext}
            </p>
          </div>

          {/* Process steps */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 relative">
            {/* Step 1 */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-forest text-sand flex items-center justify-center font-bold text-sm shadow-subtle">
                01
              </div>
              <h4 className="text-sm font-bold text-forest-deep">{t.step1Title}</h4>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {t.step1Desc}
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-forest text-sand flex items-center justify-center font-bold text-sm shadow-subtle">
                02
              </div>
              <h4 className="text-sm font-bold text-forest-deep">{t.step2Title}</h4>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {t.step2Desc}
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-forest text-sand flex items-center justify-center font-bold text-sm shadow-subtle">
                03
              </div>
              <h4 className="text-sm font-bold text-forest-deep">{t.step3Title}</h4>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {t.step3Desc}
              </p>
            </div>

            {/* Step 4 */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-forest text-sand flex items-center justify-center font-bold text-sm shadow-subtle">
                04
              </div>
              <h4 className="text-sm font-bold text-forest-deep">{t.step4Title}</h4>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {t.step4Desc}
              </p>
            </div>

            {/* Step 5 */}
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-accent-green text-forest-deep flex items-center justify-center font-extrabold text-sm shadow-subtle">
                05
              </div>
              <h4 className="text-sm font-bold text-forest-deep">{t.step5Title}</h4>
              <p className="text-[11px] text-ink-muted leading-relaxed">
                {t.step5Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BUSINESS MODES (POV 1 vs POV 2 Cards) */}
      <section id="modes" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-3xl font-extrabold text-forest-deep">{t.modesHeading}</h2>
          <p className="text-ink-muted text-sm">
            {t.modesSubtext}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 pt-4">
          {/* Card 1: Start a New Business */}
          <div className="rounded-3xl bg-white border-2 border-forest/30 hover:border-forest p-8 shadow-card flex flex-col justify-between space-y-6 transition-all duration-300">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3.5 py-1 rounded-full bg-forest text-sand-warm text-xs font-bold uppercase tracking-wider">
                  {t.pov1Badge}
                </span>
                <Rocket className="w-6 h-6 text-forest" />
              </div>

              <div>
                <h3 className="text-2xl font-extrabold text-forest-deep">{t.pov1Title}</h3>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                  {t.pov1Desc}
                </p>
              </div>

              <div className="space-y-2 text-xs text-ink/80 bg-sand/40 p-4 rounded-2xl border border-sand-border">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                  <span>{t.pov1B1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                  <span>{t.pov1B2}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                  <span>{t.pov1B3}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => onSelectPOV('new_business')}
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-forest hover:bg-forest-deep text-sand-warm text-sm font-bold transition shadow-sm disabled:opacity-60"
              >
                {t.pov1BtnPrimary} <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onQuickDemo('new_business')}
                disabled={loading}
                className="px-4 py-3 rounded-xl border border-forest/40 text-forest hover:bg-sand/50 text-xs font-bold transition inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {t.pov1BtnDemo}
              </button>
            </div>
            <div className="flex items-center justify-center pt-1">
              <a
                href={apiClient.getSurveyTemplateDownloadUrl()}
                download="WHATIF_Tumakuru_CoffeeShop_Field_Survey_Template.xlsx"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:text-forest-deep underline"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                Download Coffee Field Survey Template (.xlsx)
              </a>
            </div>
          </div>

          {/* Card 2: Analyse Existing Business */}
          <div className="rounded-3xl bg-white border-2 border-sand-dark/60 hover:border-forest p-8 shadow-card flex flex-col justify-between space-y-6 transition-all duration-300">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-3.5 py-1 rounded-full bg-sand text-forest-deep text-xs font-bold uppercase tracking-wider">
                  {t.pov2Badge}
                </span>
                <Building2 className="w-6 h-6 text-forest-deep" />
              </div>

              <div>
                <h3 className="text-2xl font-extrabold text-forest-deep">{t.pov2Title}</h3>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                  {t.pov2Desc}
                </p>
              </div>

              <div className="space-y-2 text-xs text-ink/80 bg-sand/40 p-4 rounded-2xl border border-sand-border">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                  <span>{t.pov2B1}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                  <span>{t.pov2B2}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                  <span>{t.pov2B3}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => onSelectPOV('existing_business')}
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-forest hover:bg-forest-deep text-sand-warm text-sm font-bold transition shadow-sm disabled:opacity-60"
              >
                {t.pov2BtnPrimary} <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onQuickDemo('existing_business')}
                disabled={loading}
                className="px-4 py-3 rounded-xl border border-forest/40 text-forest hover:bg-sand/50 text-xs font-bold transition inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {t.pov2BtnDemo}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BENEFITS SUMMARY */}
      <section id="about" className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid md:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="p-6 rounded-2xl bg-white border border-sand-border shadow-subtle">
            <span className="text-xl font-bold text-forest mb-2 block">{t.benefit1Title}</span>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.benefit1Desc}
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-sand-border shadow-subtle">
            <span className="text-xl font-bold text-forest mb-2 block">{t.benefit2Title}</span>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.benefit2Desc}
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-sand-border shadow-subtle">
            <span className="text-xl font-bold text-forest mb-2 block">{t.benefit3Title}</span>
            <p className="text-xs text-ink-muted leading-relaxed">
              {t.benefit3Desc}
            </p>
          </div>
        </div>
      </section>

      {/* 6. FINAL CTA SECTION */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-forest text-sand-warm p-10 sm:p-14 text-center space-y-6 shadow-elevated relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-forest-light via-forest to-forest-deep opacity-60 pointer-events-none" />
          <div className="relative z-10 max-w-2xl mx-auto space-y-4">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-sand">
              {t.finalHeading}
            </h2>
            <p className="text-sand/80 text-sm sm:text-base">
              {t.finalSubtext}
            </p>
            <div className="pt-4 flex justify-center">
              <a
                href="#modes"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-xl bg-sand hover:bg-sand-dark text-forest-deep text-sm font-bold shadow-card transition-all transform hover:-translate-y-0.5"
              >
                {t.finalCta} <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 7. PROFESSIONAL FOOTER */}
      <footer className="border-t border-sand-border pt-12 text-ink-muted text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-forest text-sand flex items-center justify-center font-bold text-xs">
              WI
            </div>
            <div>
              <span className="font-extrabold text-sm text-forest-deep block">WHATIF</span>
              <span className="text-[11px] text-ink-muted">{t.footerSub}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-ink/80 font-medium">
            <a href="#features" className="hover:text-forest transition">Features</a>
            <a href="#how-it-works" className="hover:text-forest transition">Workflow</a>
            <a href="#modes" className="hover:text-forest transition">Perspectives</a>
            <a href="#about" className="hover:text-forest transition">About</a>
          </div>

          <p className="text-[11px] text-ink-muted text-center md:text-right">
            {t.footerCopy}
          </p>
        </div>
      </footer>
    </div>
  );
}
