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
import type { BusinessPOV } from '../types/whatif';

interface LandingPageProps {
  onSelectPOV: (pov: BusinessPOV) => void;
  onQuickDemo: (pov: BusinessPOV) => void;
  loading?: boolean;
  currentLanguage?: 'en' | 'kn' | 'hi';
}

const I18N_LANDING = {
  en: {
    heroBadge: 'WHATIF · 360° Business Simulator',
    heroTitlePrefix: 'Every Business Decision Starts With ',
    heroTitleHighlight: 'WHAT IF.',
    heroSubtext: 'Analyse opportunities, understand risks, explore scenarios, and make smarter business decisions before you invest.',
    startAnalysis: 'Start Your Analysis',
    exploreFeatures: 'Explore Features',
    microLogins: 'Zero Forced Logins',
    microOsm: 'OpenStreetMap Integration',
    microLevers: '13-Lever What-If Engine',
    dashSimPreview: 'Simulation Dashboard',
    dashLiveModel: 'Live Model',
    dashRev: 'Monthly Revenue',
    dashRevGrowth: '+14.2% Growth Baseline',
    dashMargin: 'Net Profit Margin',
    dashMarginSub: '₹1,05,400 / month',
    dashRisk: 'Central Risk Score',
    dashRiskSub: '28% · Low Risk',
    dashVerdictTitle: '10-Dimension Verdict',
    dashVerdict: 'PROCEED WITH CONFIDENCE',
    dashScore: 'Score: 82/100',
    featHeading: 'Engineered for Decision Certainty',
    featSubtext: 'Four cohesive intelligence layers working continuously behind minimal user inputs.',
    card1Title: 'Market Intelligence',
    card1Desc: 'Live OpenStreetMap discovery maps direct, indirect, and complementary competitor saturation.',
    card2Title: 'Financial Simulation',
    card2Desc: 'Stress-test unit economics and 13 operational levers across 5 scenarios in real-time.',
    card3Title: 'Business Risk Analysis',
    card3Desc: 'Quantified 0–100% weighted risk breakdown covering location, capital, and operations.',
    card4Title: 'AI Business Advisor',
    card4Desc: 'Multilingual Gemini copilot delivering grounded advisory in Kannada, Hindi, and English.',
    workHeading: 'How WHATIF Works',
    workSubtext: 'Five transparent steps from simple input to verified strategic clarity.',
    step1Title: 'Idea Input',
    step1Desc: '6 core inputs or spreadsheet upload to define your venture.',
    step2Title: 'Location Analysis',
    step2Desc: 'Pin coordinates to discover nearby rivals and demand anchors.',
    step3Title: 'Scenario Simulation',
    step3Desc: 'Calculate Best, Worst, and What-If lever sensitivity curves.',
    step4Title: 'Risk Assessment',
    step4Desc: 'Weighted risk percentage across 5 operational dimensions.',
    step5Title: 'Business Verdict',
    step5Desc: 'Actionable 10-point verdict: Proceed, Improve, or Reconsider.',
    modesHeading: 'Select Your Business Mode',
    modesSubtext: 'Whether launching fresh or diagnosing an operating enterprise, select the perspective below.',
    pov1Badge: 'POV 1 · Startup & Launch',
    pov1Title: 'Start a New Business',
    pov1Desc: 'Evaluate a new business idea before investing. Test unit economics, assess competitor saturation within your target radius, and calculate your required runway.',
    pov1B1: 'Minimal 6-question intake with automated assumptions',
    pov1B2: 'Pin location to evaluate competitor proximity headwinds',
    pov1B3: 'Individual demand index and margin health per SKU',
    pov1BtnPrimary: 'Start New Business Evaluation',
    pov1BtnDemo: 'Try Coffee Shop Demo',
    pov2Badge: 'POV 2 · Existing Business',
    pov2Title: 'Analyse Existing Business',
    pov2Desc: 'Understand financial performance and identify improvement opportunities. Diagnose margin leaks, simulate new product lines or branch expansions, and benchmark local demand.',
    pov2B1: 'Monthly revenue & cost structure health check',
    pov2B2: 'Upload spreadsheet files (CSV / Excel) for instant batch ingestion',
    pov2B3: 'Simulate price changes, rent hikes, and supplier delays',
    pov2BtnPrimary: 'Analyse Existing Business',
    pov2BtnDemo: 'Try Supermarket Demo',
    benefit1Title: 'Zero Guesswork',
    benefit1Desc: 'Every data point displays transparent provenance—whether entered by you, computed via formula, or mapped from live OpenStreetMap records.',
    benefit2Title: 'No Financial Degree Needed',
    benefit2Desc: 'We translate break-even points, contribution margins, and payback periods into clear, visual charts and practical verdicts.',
    benefit3Title: 'Multilingual AI Copilot',
    benefit3Desc: 'Ask business questions naturally in Kannada, English, or Hindi, and receive verified answers tailored to your active simulation.',
    finalHeading: 'Ready to Make Smarter Business Decisions?',
    finalSubtext: 'Run a complete 360° business simulation in under two minutes with zero registration or credit card required.',
    finalCta: 'Start Your Simulation Now',
    footerSub: 'A 360° Business Simulator & Decision System',
    footerCopy: '© 2026 WHATIF Platform. Built with OpenStreetMap & Google Gemini AI.',
  },
  kn: {
    heroBadge: 'WHATIF · 360° ವ್ಯಾಪಾರ ಸಿಮ್ಯುಲೇಟರ್',
    heroTitlePrefix: 'ಪ್ರತಿಯೊಂದು ವ್ಯಾಪಾರ ನಿರ್ಧಾರವು ',
    heroTitleHighlight: 'WHAT IF ಇಂದಲೇ ಆರಂಭ.',
    heroSubtext: 'ಹೂಡಿಕೆ ಮಾಡುವ ಮುನ್ನ ಅವಕಾಶಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಿ, ಅಪಾಯಗಳನ್ನು ಗ್ರಹಿಸಿ, ಸನ್ನಿವೇಶಗಳನ್ನು ಪರೀಕ್ಷಿಸಿ ಮತ್ತು ಬುದ್ಧಿವಂತ ನಿರ್ಧಾರಗಳನ್ನು ಕೈಗೊಳ್ಳಿ.',
    startAnalysis: 'ವಿಶ್ಲೇಷಣೆ ಪ್ರಾರಂಭಿಸಿ',
    exploreFeatures: 'ವೈಶಿಷ್ಟ್ಯಗಳನ್ನು ಅನ್ವೇಷಿಸಿ',
    microLogins: 'ಯಾವುದೇ ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ',
    microOsm: 'ಓಪನ್‌ಸ್ಟ್ರೀಟ್‌ಮ್ಯಾಪ್ ಸಂಯೋಜನೆ',
    microLevers: '13-ನಿಯಂತ್ರಣ ವಾಟ್-ಇಫ್ ಎಂಜಿನ್',
    dashSimPreview: 'ಸಿಮ್ಯುಲೇಶನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    dashLiveModel: 'ಲೈವ್ ಮಾದರಿ',
    dashRev: 'ಮಾಸಿಕ ಆದಾಯ',
    dashRevGrowth: '+14.2% ಬೆಳವಣಿಗೆಯ ಅಂದಾಜು',
    dashMargin: 'ನಿವ್ವಳ ಲಾಭದ ಮಾರ್ಜಿನ್',
    dashMarginSub: '₹1,05,400 / ತಿಂಗಳಿಗೆ',
    dashRisk: 'ಕೇಂದ್ರ ಅಪಾಯ ಸ್ಕೋರ್',
    dashRiskSub: '28% · ಕಡಿಮೆ ಅಪಾಯ',
    dashVerdictTitle: '10-ಆಯಾಮಗಳ ತೀರ್ಪು',
    dashVerdict: 'ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಮುಂದುವರಿಯಿರಿ',
    dashScore: 'ಸ್ಕೋರ್: 82/100',
    featHeading: 'ನಿರ್ಧಾರ ಖಚಿತತೆಗಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ',
    featSubtext: 'ಕನಿಷ್ಠ ಇನ್‌ಪುಟ್‌ನೊಂದಿಗೆ ಸತತವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುವ ನಾಲ್ಕು ಬುದ್ಧಿಮತ್ತೆ ಹಂತಗಳು.',
    card1Title: 'ಮಾರುಕಟ್ಟೆ ಬುದ್ಧಿಮತ್ತೆ',
    card1Desc: 'ನೇರ, ಪರೋಕ್ಷ ಮತ್ತು ಪೂರಕ ಸ್ಪರ್ಧಿಗಳ ಓಪನ್‌ಸ್ಟ್ರೀಟ್‌ಮ್ಯಾಪ್ ನಕ್ಷೆ ಹಾಗೂ ಸಾಂದ್ರತೆಯ ವಿಶ್ಲೇಷಣೆ.',
    card2Title: 'ಹಣಕಾಸು ಸಿಮ್ಯುಲೇಶನ್',
    card2Desc: '5 ಸನ್ನಿವೇಶಗಳಲ್ಲಿ 13 ಕಾರ್ಯಾಚರಣೆಯ ನಿಯಂತ್ರಣಗಳನ್ನು ನೈಜ ಸಮಯದಲ್ಲಿ ಪರೀಕ್ಷಿಸಿ.',
    card3Title: 'ವ್ಯಾಪಾರ ಅಪಾಯ ವಿಶ್ಲೇಷಣೆ',
    card3Desc: 'ಸ್ಥಳ, ಬಂಡವಾಳ ಮತ್ತು ಕಾರ್ಯಾಚರಣೆಯನ್ನು ಒಳಗೊಂಡ 0–100% ತೂಕದ ಅಪಾಯ ವಿಶ್ಲೇಷಣೆ.',
    card4Title: 'AI ವ್ಯಾಪಾರ ಸಲಹೆಗಾರ',
    card4Desc: 'ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸೂಕ್ತ ವ್ಯಾಪಾರ ಮಾರ್ಗದರ್ಶನ ನೀಡುವ ಜೆಮಿನಿ AI.',
    workHeading: 'WHATIF ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
    workSubtext: 'ಸರಳ ಇನ್‌ಪುಟ್‌ನಿಂದ ಕಾರ್ಯತಂತ್ರದ ಸ್ಪಷ್ಟತೆಯವರೆಗಿನ 5 ಪಾರದರ್ಶಕ ಹಂತಗಳು.',
    step1Title: 'ಐಡಿಯಾ ಇನ್‌ಪುಟ್',
    step1Desc: 'ನಿಮ್ಮ ಯೋಜನೆಯನ್ನು ವ್ಯಾಖ್ಯಾನಿಸಲು 6 ಇನ್‌ಪುಟ್‌ಗಳು ಅಥವಾ ಸ್ಪ್ರೆಡ್‌ಶೀಟ್ ಅಪ್‌ಲೋಡ್.',
    step2Title: 'ಸ್ಥಳ ವಿಶ್ಲೇಷಣೆ',
    step2Desc: 'ಹತ್ತಿರದ ಸ್ಪರ್ಧಿಗಳು ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಬೇಡಿಕೆಯನ್ನು ಅನ್ವೇಷಿಸಲು ಸ್ಥಳ ನಿಗದಿಪಡಿಸಿ.',
    step3Title: 'ಸನ್ನಿವೇಶ ಸಿಮ್ಯುಲೇಶನ್',
    step3Desc: 'ಅತ್ಯುತ್ತಮ, ಕನಿಷ್ಠ ಮತ್ತು ವಾಟ್-ಇಫ್ ಸನ್ನಿವೇಶಗಳ ಲೆಕ್ಕಾಚಾರ.',
    step4Title: 'ಅಪಾಯ ಮೌಲ್ಯಮಾಪನ',
    step4Desc: '5 ಆಯಾಮಗಳಲ್ಲಿ ಶೇಕಡಾವಾರು ತೂಕದ ಅಪಾಯ ಸೂಚಕ.',
    step5Title: 'ವ್ಯಾಪಾರ ತೀರ್ಪು',
    step5Desc: 'ಮುಂದುವರಿಯಿರಿ, ಸುಧಾರಿಸಿ ಅಥವಾ ಮರುಪರಿಶೀಲಿಸಿ ಎಂಬ ಸ್ಪಷ್ಟ ತೀರ್ಪು.',
    modesHeading: 'ನಿಮ್ಮ ವ್ಯಾಪಾರ ಮಾದರಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    modesSubtext: 'ಹೊಸದಾಗಿ ಪ್ರಾರಂಭಿಸುತ್ತಿರಲಿ ಅಥವಾ ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ವ್ಯಾಪಾರವನ್ನು ವಿಶ್ಲೇಷಿಸುತ್ತಿರಲಿ, ಕೆಳಗಿನ ವಿಧಾನವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    pov1Badge: 'ವಿಧಾನ 1 · ಸ್ಟಾರ್ಟಪ್ & ಪ್ರಾರಂಭ',
    pov1Title: 'ಹೊಸ ವ್ಯಾಪಾರ ಪ್ರಾರಂಭಿಸಿ',
    pov1Desc: 'ಹೂಡಿಕೆ ಮಾಡುವ ಮುನ್ನ ಹೊಸ ವ್ಯಾಪಾರ ಕಲ್ಪನೆಯನ್ನು ಮೌಲ್ಯಮಾಪನ ಮಾಡಿ. ಯುನಿಟ್ ಎಕನಾಮಿಕ್ಸ್, ಸ್ಥಳೀಯ ಸ್ಪರ್ಧೆ ಮತ್ತು ಅಗತ್ಯ ರನ್‌ವೇ ಲೆಕ್ಕ ಹಾಕಿ.',
    pov1B1: 'ಕನಿಷ್ಠ 6-ಪ್ರಶ್ನೆಗಳ ಇನ್‌ಪುಟ್ ಮತ್ತು ಸ್ವಯಂಚಾಲಿತ ಅಂದಾಜುಗಳು',
    pov1B2: 'ಸ್ಪರ್ಧಿಗಳ ಸಾಮೀಪ್ಯ ಪರೀಕ್ಷಿಸಲು ಸ್ಥಳ ನಿಗದಿ',
    pov1B3: 'ಉತ್ಪನ್ನವಾರು ಬೇಡಿಕೆ ಸೂಚ್ಯಂಕ ಮತ್ತು ಲಾಭದಾಯಕತೆ',
    pov1BtnPrimary: 'ಹೊಸ ವ್ಯಾಪಾರ ಮೌಲ್ಯಮಾಪನ ಪ್ರಾರಂಭಿಸಿ',
    pov1BtnDemo: 'ಕಾಫಿ ಶಾಪ್ ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ',
    pov2Badge: 'ವಿಧಾನ 2 · ಚಾಲ್ತಿ ವ್ಯಾಪಾರ',
    pov2Title: 'ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ವ್ಯಾಪಾರ ವಿಶ್ಲೇಷಿಸಿ',
    pov2Desc: 'ಹಣಕಾಸಿನ ಕಾರ್ಯಕ್ಷಮತೆ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ ಮತ್ತು ಸುಧಾರಣೆಯ ಅವಕಾಶಗಳನ್ನು ಗುರುತಿಸಿ. ಲಾಭದ ಸೋರಿಕೆ ಪತ್ತೆಹಚ್ಚಿ, ಹೊಸ ಶಾಖೆ ಅಥವಾ ಉತ್ಪನ್ನಗಳನ್ನು ಪರೀಕ್ಷಿಸಿ.',
    pov2B1: 'ಮಾಸಿಕ ಆದಾಯ ಮತ್ತು ವೆಚ್ಚಗಳ ಆರೋಗ್ಯ ಪರಿಶೀಲನೆ',
    pov2B2: 'CSV / Excel ಸ್ಪ್ರೆಡ್‌ಶೀಟ್ ಫೈಲ್‌ಗಳ ನೇರ ಅಪ್‌ಲೋಡ್',
    pov2B3: 'ಬೆಲೆ ಬದಲಾವಣೆ, ಬಾಡಿಗೆ ಏರಿಕೆ ಮತ್ತು ಪೂರೈಕೆ ವಿಳಂಬಗಳ ಸಿಮ್ಯುಲೇಶನ್',
    pov2BtnPrimary: 'ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ವ್ಯಾಪಾರ ವಿಶ್ಲೇಷಿಸಿ',
    pov2BtnDemo: 'ಸೂಪರ್‌ಮಾರ್ಕೆಟ್ ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ',
    benefit1Title: 'ಊಹೆಗಳಿಗೆ ಜಾಗವಿಲ್ಲ',
    benefit1Desc: 'ಪ್ರತಿಯೊಂದು ಡೇಟಾ ಬಿಂದುವಿನ ಮೂಲ ಸ್ಪಷ್ಟ—ನಿಮ್ಮ ಇನ್‌ಪುಟ್, ಸೂತ್ರಗಳು ಅಥವಾ ನೇರ ಓಪನ್‌ಸ್ಟ್ರೀಟ್‌ಮ್ಯಾಪ್ ಮಾಹಿತಿ.',
    benefit2Title: 'ಹಣಕಾಸು ಪದವಿ ಅಗತ್ಯವಿಲ್ಲ',
    benefit2Desc: 'ಬ್ರೇಕ್-ಈವನ್, ಮಾರ್ಜಿನ್ ಮತ್ತು ಮರುಪಾವತಿ ಅವಧಿಯನ್ನು ಸರಳ ಚಾರ್ಟ್‌ಗಳಲ್ಲಿ ಪ್ರಸ್ತುತಪಡಿಸುತ್ತೇವೆ.',
    benefit3Title: 'ಬಹುಭಾಷಾ AI ಮಾರ್ಗದರ್ಶಿ',
    benefit3Desc: 'ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ನೈಸರ್ಗಿಕವಾಗಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ ತಕ್ಷಣ ಪರಿಹಾರ ಪಡೆಯಿರಿ.',
    finalHeading: 'ಬುದ್ಧಿವಂತ ವ್ಯಾಪಾರ ನಿರ್ಧಾರಗಳನ್ನು ಮಾಡಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
    finalSubtext: 'ಯಾವುದೇ ನೋಂದಣಿ ಅಥವಾ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ ಇಲ್ಲದೆ 2 ನಿಮಿಷಗಳಲ್ಲಿ 360° ಸಿಮ್ಯುಲೇಶನ್ ನಡೆಸಿ.',
    finalCta: 'ಈಗಲೇ ಸಿಮ್ಯುಲೇಶನ್ ಪ್ರಾರಂಭಿಸಿ',
    footerSub: '360° ವ್ಯಾಪಾರ ಸಿಮ್ಯುಲೇಟರ್ ಮತ್ತು ನಿರ್ಧಾರ ವ್ಯವಸ್ಥೆ',
    footerCopy: '© 2026 WHATIF ವೇದಿಕೆ. ಓಪನ್‌ಸ್ಟ್ರೀಟ್‌ಮ್ಯಾಪ್ ಮತ್ತು ಗೂಗಲ್ ಜೆಮಿನಿ AI ಸಹಯೋಗದೊಂದಿಗೆ.',
  },
  hi: {
    heroBadge: 'WHATIF · 360° बिज़नेस सिम्युलेटर',
    heroTitlePrefix: 'हर बिज़नेस निर्णय की शुरुआत ',
    heroTitleHighlight: 'WHAT IF से होती है।',
    heroSubtext: 'निवेश करने से पहले अवसरों का विश्लेषण करें, जोखिमों को समझें, विभिन्न परिदृश्यों की जांच करें और बेहतर निर्णय लें।',
    startAnalysis: 'अपना विश्लेषण शुरू करें',
    exploreFeatures: 'सुविधाएं देखें',
    microLogins: 'बिना किसी लॉगिन के',
    microOsm: 'ओपनस्ट्रीटमैप एकीकरण',
    microLevers: '13-लीवर वॉट-इफ़ इंजन',
    dashSimPreview: 'सिमुलेशन डैशबोर्ड',
    dashLiveModel: 'लाइव मॉडल',
    dashRev: 'मासिक राजस्व',
    dashRevGrowth: '+14.2% विकास आधार रेखा',
    dashMargin: 'शुद्ध लाभ मार्जिन',
    dashMarginSub: '₹1,05,400 / प्रति माह',
    dashRisk: 'केंद्रीय जोखिम स्कोर',
    dashRiskSub: '28% · कम जोखिम',
    dashVerdictTitle: '10-आयामी निर्णय',
    dashVerdict: 'आत्मविश्वास के साथ आगे बढ़ें',
    dashScore: 'स्कोर: 82/100',
    featHeading: 'सटीक निर्णयों के लिए निर्मित',
    featSubtext: 'न्यूनतम इनपुट के पीछे लगातार काम करने वाली चार इंटेलिजेंस परतें।',
    card1Title: 'मार्केट इंटेलिजेंस',
    card1Desc: 'लाइव ओपनस्ट्रीटमैप द्वारा प्रत्यक्ष, अप्रत्यक्ष और पूरक प्रतिस्पर्धियों का विश्लेषण।',
    card2Title: 'वित्तीय सिमुलेशन',
    card2Desc: '5 परिदृश्यों में वास्तविक समय में 13 परिचालन लीवरों का परीक्षण करें।',
    card3Title: 'बिज़नेस जोखिम विश्लेषण',
    card3Desc: 'स्थान, पूंजी और संचालन को कवर करने वाला 0–100% भारित जोखिम स्कोर।',
    card4Title: 'AI बिज़नेस सलाहकार',
    card4Desc: 'कन्नड़, हिंदी और अंग्रेजी में सटीक मार्गदर्शन देने वाला जेमिनी AI कोपायलट।',
    workHeading: 'WHATIF कैसे काम करता है',
    workSubtext: 'सरल इनपुट से लेकर स्पष्ट रणनीतिक निर्णय तक के 5 पारदर्शी चरण।',
    step1Title: 'आइडिया इनपुट',
    step1Desc: 'अपने बिज़नेस को परिभाषित करने के लिए 6 इनपुट या स्प्रेडशीट अपलोड करें।',
    step2Title: 'स्थान विश्लेषण',
    step2Desc: 'निकटतम प्रतिस्पर्धियों और मांग केंद्रों की खोज के लिए स्थान चुनें।',
    step3Title: 'परिदृश्य सिमुलेशन',
    step3Desc: 'सर्वश्रेष्ठ, सबसे खराब और वॉट-इफ़ लीवरों की गणना करें।',
    step4Title: 'जोखिम मूल्यांकन',
    step4Desc: '5 परिचालन आयामों में भारित जोखिम प्रतिशत।',
    step5Title: 'बिज़नेस निर्णय',
    step5Desc: 'आगे बढ़ें, सुधार करें या पुनर्विचार करें—स्पष्ट 10-बिंदु निर्णय।',
    modesHeading: 'अपना बिज़नेस मोड चुनें',
    modesSubtext: 'नया बिज़नेस शुरू करना हो या मौजूदा बिज़नेस का विश्लेषण करना हो, नीचे विकल्प चुनें।',
    pov1Badge: 'मोड 1 · स्टार्टअप और शुरुआत',
    pov1Title: 'नया बिज़नेस शुरू करें',
    pov1Desc: 'निवेश करने से पहले नए बिज़नेस आइडिया का मूल्यांकन करें। यूनिट इकोनॉमिक्स, प्रतिस्पर्धी घनत्व और रनवे का आकलन करें।',
    pov1B1: 'न्यूनतम 6 प्रश्नों का इनपुट और स्वचालित अनुमान',
    pov1B2: 'प्रतिस्पर्धियों की दूरी का विश्लेषण करने के लिए लोकेशन पिन करें',
    pov1B3: 'प्रति उत्पाद मांग सूचकांक और लाभप्रदता',
    pov1BtnPrimary: 'नया बिज़नेस मूल्यांकन शुरू करें',
    pov1BtnDemo: 'कॉफ़ी शॉप डेमो आज़माएं',
    pov2Badge: 'मोड 2 · मौजूदा बिज़नेस',
    pov2Title: 'मौजूदा बिज़नेस का विश्लेषण करें',
    pov2Desc: 'वित्तीय प्रदर्शन को समझें और सुधार के अवसरों की पहचान करें। मार्जिन लीकेज रोकें और नई शाखाओं का सिमुलेशन करें।',
    pov2B1: 'मासिक राजस्व और लागत संरचना की जांच',
    pov2B2: 'त्वरित डेटा विश्लेषण के लिए CSV / Excel स्प्रेडशीट अपलोड करें',
    pov2B3: 'मूल्य परिवर्तन, किराया वृद्धि और आपूर्तिकर्ता देरी का सिमुलेशन',
    pov2BtnPrimary: 'मौजूदा बिज़नेस का विश्लेषण करें',
    pov2BtnDemo: 'सुपरमार्केट डेमो आज़माएं',
    benefit1Title: 'कोई अनुमान नहीं',
    benefit1Desc: 'प्रत्येक डेटा बिंदु का स्रोत पारदर्शी है—चाहे आपका इनपुट हो या ओपनस्ट्रीटमैप का लाइव डेटा।',
    benefit2Title: 'वित्तीय डिग्री की आवश्यकता नहीं',
    benefit2Desc: 'ब्रेक-इवन और पेबैक अवधि को समझने योग्य विज़ुअल चार्ट्स में देखें।',
    benefit3Title: 'बहुभाषी AI कोपायलट',
    benefit3Desc: 'कन्नड़, अंग्रेजी या हिंदी में आसानी से सवाल पूछें और अपनी सिमुलेशन के अनुसार उत्तर पाएं।',
    finalHeading: 'क्या आप बेहतर बिज़नेस निर्णय लेने के लिए तैयार हैं?',
    finalSubtext: 'बिना किसी रजिस्ट्रेशन या क्रेडिट कार्ड के 2 मिनट में संपूर्ण 360° बिज़नेस सिमुलेशन चलाएं।',
    finalCta: 'अभी सिमुलेशन शुरू करें',
    footerSub: '360° बिज़नेस सिम्युलेटर और निर्णय प्रणाली',
    footerCopy: '© 2026 WHATIF प्लेटफ़ॉर्म। ओपनस्ट्रीटमैप और गूगल जेमिनी AI द्वारा संचालित।',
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
