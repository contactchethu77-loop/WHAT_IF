import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  ChevronDown,
  Globe,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { FullAnalysisResponse } from '../types/whatif';

interface MultilingualChatbotProps {
  currentLanguage: 'en' | 'kn' | 'hi';
  onLanguageChange: (lang: 'en' | 'kn' | 'hi') => void;
  analysisContext: FullAnalysisResponse | null;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  detectedLanguage?: string;
  timestamp: string;
}

const WELCOME_MESSAGES: Record<'en' | 'kn' | 'hi', string> = {
  en: "Hello! I am your WHATIF 360° AI Copilot. Ask me anything about startup planning, margin optimization, break-even targets, or your current simulation results.",
  kn: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ WHATIF 360° AI ವ್ಯಾಪಾರ ಸಹಾಯಕ. ಹೊಸ ವ್ಯಾಪಾರ ಯೋಜನೆ, ಲಾಭಾಂಶ, ಬ್ರೇಕ್-ಈವನ್ ಅಥವಾ ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸಿಮ್ಯುಲೇಶನ್ ಫಲಿತಾಂಶಗಳ ಕುರಿತು ಯಾವುದೇ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ.",
  hi: "नमस्ते! मैं आपका WHATIF 360° AI बिजनेस कोपायलट हूँ। स्टार्टअप प्लानिंग, मुनाफ़ा, ब्रेक-ईवन या अपने वर्तमान सिमुलेशन के बारे में कोई भी सवाल पूछें।",
};

const SUGGESTED_PROMPTS: Record<'en' | 'kn' | 'hi', string[]> = {
  en: [
    "What is my break-even revenue?",
    "What if I increase price by 15%?",
    "How can I reduce operational risk?",
  ],
  kn: [
    "ನನ್ನ ಬ್ರೇಕ್-ಈವನ್ ಆದಾಯ ಎಷ್ಟು?",
    "ಬೆಲೆ 15% ಹೆಚ್ಚಿಸಿದರೆ ಲಾಭ ಎಷ್ಟು?",
    "ವ್ಯಾಪಾರದ ಅಪಾಯವನ್ನು ಹೇಗೆ ಕಡಿಮೆ ಮಾಡುವುದು?",
  ],
  hi: [
    "मेरा ब्रेक-ईवन राजस्व कितना है?",
    "यदि मैं कीमत 15% बढ़ा दूँ?",
    "बिजनेस का जोखिम कैसे कम करें?",
  ],
};

const PLACEHOLDERS: Record<'en' | 'kn' | 'hi', string> = {
  en: "Type your business question in English, ಕನ್ನಡ, or हिन्दी...",
  kn: "ನಿಮ್ಮ ವ್ಯಾಪಾರ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ (ಕನ್ನಡ / English / हिन्दी)...",
  hi: "अपना बिजनेस प्रश्न यहाँ लिखें (हिन्दी / English / ಕನ್ನಡ)...",
};

export const MultilingualChatbot: React.FC<MultilingualChatbotProps> = ({
  currentLanguage,
  onLanguageChange,
  analysisContext,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: WELCOME_MESSAGES[currentLanguage],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Update welcome message if language changes and only welcome is present
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [
          {
            ...prev[0],
            content: WELCOME_MESSAGES[currentLanguage],
          },
        ];
      }
      return prev;
    });
  }, [currentLanguage]);

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    const userMsg: Message = {
      id: String(Date.now()),
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Pass active simulation context if available
      const contextPayload = analysisContext
        ? {
            pov: analysisContext.pov,
            business_title: analysisContext.business_title,
            location_label: analysisContext.location_label,
            financial_overview: analysisContext.financial_overview,
            risk_assessment: {
              business_risk_score_pct: analysisContext.risk_assessment.business_risk_score_pct,
              risk_category: analysisContext.risk_assessment.risk_category,
            },
            market_analysis: {
              direct_competitors_count: analysisContext.market_analysis.direct_competitors_count,
              indirect_competitors_count: analysisContext.market_analysis.indirect_competitors_count,
              saturation_status: analysisContext.market_analysis.saturation_status,
            },
            final_decision: {
              verdict: analysisContext.final_decision.verdict,
            },
            scenarios: analysisContext.scenarios.map((s) => ({
              scenario_name: s.scenario_name,
              monthly_profit: s.monthly_profit,
            })),
          }
        : undefined;

      const res = await apiClient.sendChatMessage({
        message: query,
        language: currentLanguage,
        history: historyPayload,
        context: contextPayload,
      });

      const assistantMsg: Message = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: res.reply,
        detectedLanguage: res.detected_language,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content:
          currentLanguage === 'kn'
            ? "ಕ್ಷಮಿಸಿ, ಪ್ರತಿಕ್ರಿಯೆ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಇನ್ನೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ."
            : currentLanguage === 'hi'
            ? "क्षमा करें, प्रतिक्रिया प्राप्त करने में त्रुटि हुई। कृपया पुनः प्रयास करें।"
            : "Sorry, I encountered an issue connecting to the advisor. Please try again.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: WELCOME_MESSAGES[currentLanguage],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <>
      {/* FLOATING ACTION BUTTON */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-forest hover:bg-forest-deep text-sand-warm shadow-elevated flex items-center justify-center transition-all duration-300 transform hover:scale-105 border border-forest-border no-print group"
          aria-label="Open Multilingual AI Chatbot"
        >
          <div className="relative">
            <Bot className="w-6 h-6 text-sand" />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-accent-green border-2 border-forest animate-pulse" />
          </div>
        </button>
      )}

      {/* CHATBOT DIALOG PANEL */}
      {isOpen && (
        <div
          className={`fixed z-50 transition-all duration-300 no-print flex flex-col bg-sand-warm rounded-3xl shadow-elevated border border-sand-border overflow-hidden ${
            isExpanded
              ? 'inset-4 sm:inset-10 md:inset-x-24 md:inset-y-12'
              : 'bottom-6 right-4 sm:right-6 w-[94vw] sm:w-[420px] h-[580px] max-h-[85vh]'
          }`}
        >
          {/* Header */}
          <div className="bg-forest-deep text-sand-warm px-4 py-3.5 flex items-center justify-between border-b border-forest-border shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-forest border border-sand/30 flex items-center justify-center text-sand">
                <Bot className="w-5 h-5 text-sand" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm text-sand font-sans">WHATIF Copilot</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-forest text-accent-soft border border-forest-border">
                    Gemini AI
                  </span>
                </div>
                <span className="text-[11px] text-sand/70 block">
                  ಕನ್ನಡ · English · हिन्दी
                </span>
              </div>
            </div>

            {/* Header Controls */}
            <div className="flex items-center gap-1.5">
              {/* Language Switcher */}
              <div className="flex bg-forest rounded-lg p-0.5 border border-forest-border text-[11px]">
                <button
                  onClick={() => onLanguageChange('en')}
                  className={`px-1.5 py-0.5 rounded font-bold transition ${
                    currentLanguage === 'en' ? 'bg-sand text-forest-deep' : 'text-sand/70 hover:text-sand'
                  }`}
                  title="English"
                >
                  EN
                </button>
                <button
                  onClick={() => onLanguageChange('kn')}
                  className={`px-1.5 py-0.5 rounded font-bold transition ${
                    currentLanguage === 'kn' ? 'bg-sand text-forest-deep' : 'text-sand/70 hover:text-sand'
                  }`}
                  title="ಕನ್ನಡ (Kannada)"
                >
                  ಕನ್ನ
                </button>
                <button
                  onClick={() => onLanguageChange('hi')}
                  className={`px-1.5 py-0.5 rounded font-bold transition ${
                    currentLanguage === 'hi' ? 'bg-sand text-forest-deep' : 'text-sand/70 hover:text-sand'
                  }`}
                  title="हिन्दी (Hindi)"
                >
                  हिं
                </button>
              </div>

              {/* Clear History */}
              <button
                onClick={handleClear}
                className="p-1.5 rounded-lg text-sand/70 hover:text-sand hover:bg-forest transition"
                title="Clear Conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Maximize / Minimize */}
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg text-sand/70 hover:text-sand hover:bg-forest transition hidden sm:block"
                title={isExpanded ? 'Restore' : 'Expand'}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close */}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-sand/70 hover:text-sand hover:bg-forest transition"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Active Context Bar if simulation is active */}
          {analysisContext && (
            <div className="bg-sand/60 px-4 py-1.5 text-[11px] text-forest font-semibold border-b border-sand-border flex items-center justify-between shrink-0">
              <span className="truncate">
                Context: {analysisContext.business_title} ({analysisContext.location_label})
              </span>
              <span className="text-accent-green font-bold shrink-0 ml-2">Synced</span>
            </div>
          )}

          {/* Message History Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-sm ${
                    m.role === 'user'
                      ? 'bg-forest text-sand-warm rounded-br-xs'
                      : 'bg-white text-ink border border-sand-border rounded-bl-xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
                <span className="text-[10px] text-ink-muted px-1.5 mt-1 font-medium">{m.timestamp}</span>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-ink-muted text-xs p-2">
                <Loader2 className="w-4 h-4 animate-spin text-forest" />
                <span>Thinking in {currentLanguage === 'kn' ? 'ಕನ್ನಡ' : currentLanguage === 'hi' ? 'हिन्दी' : 'English'}...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Prompt Chips */}
          <div className="px-4 py-2 bg-sand/30 border-t border-sand-border overflow-x-auto flex gap-2 shrink-0 no-scrollbar">
            {SUGGESTED_PROMPTS[currentLanguage].map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSend(prompt)}
                disabled={loading}
                className="px-2.5 py-1 rounded-full bg-white border border-sand-border text-[11px] font-medium text-forest-deep hover:bg-sand/50 whitespace-nowrap transition disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-sand-border flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={PLACEHOLDERS[currentLanguage]}
              disabled={loading}
              className="flex-1 text-xs sm:text-sm bg-sand/30 border border-sand-border rounded-xl px-3.5 py-2.5 text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-1 focus:ring-forest"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || loading}
              className="p-2.5 rounded-xl bg-forest hover:bg-forest-deep text-sand-warm transition disabled:opacity-40"
              title="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
