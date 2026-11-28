import json
import re
from typing import Any
import httpx
from pydantic import BaseModel, Field

from app.config import get_settings


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str


class ChatRequest(BaseModel):
    message: str
    language: str = Field(default="auto", description="'en', 'kn', 'hi', or 'auto'")
    history: list[ChatMessage] = Field(default_factory=list)
    context: dict[str, Any] | None = Field(default=None, description="Active WHATIF simulation & analysis state")


class ChatResponse(BaseModel):
    reply: str
    detected_language: str
    model_used: str


def detect_language(text: str, requested: str = "auto") -> str:
    if requested in ("en", "kn", "hi"):
        return requested
    # Kannada Unicode block: \u0C80-\u0CFF
    if re.search(r"[\u0C80-\u0CFF]", text):
        return "kn"
    # Devanagari (Hindi) Unicode block: \u0900-\u097F
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    return "en"


def _build_context_summary(ctx: dict[str, Any] | None) -> str:
    if not ctx:
        return "No specific business simulation is currently loaded. General business mode active."
    
    parts = []
    if "pov" in ctx:
        pov_label = "Start a New Business (POV 1)" if ctx.get("pov") == "new_business" else "Analyse Existing Business (POV 2)"
        parts.append(f"Perspective: {pov_label}")
    if "business_title" in ctx:
        parts.append(f"Business: {ctx['business_title']}")
    if "location_label" in ctx:
        parts.append(f"Location: {ctx['location_label']}")
    
    fin = ctx.get("financial_overview") or {}
    if fin:
        rev = fin.get("monthly_revenue", 0)
        profit = fin.get("monthly_profit", 0)
        margin = fin.get("profit_margin_pct", 0)
        bep = fin.get("break_even_revenue", 0)
        invest = fin.get("startup_investment", 0)
        parts.append(
            f"Financials: Monthly Revenue ₹{rev:,.0f}, Net Profit ₹{profit:,.0f} (Margin {margin}%), "
            f"Break-even ₹{bep:,.0f}, Investment ₹{invest:,.0f}"
        )
    
    risk = ctx.get("risk_assessment") or {}
    if risk:
        parts.append(
            f"Risk Score: {risk.get('business_risk_score_pct', 'N/A')}% ({risk.get('risk_category', 'N/A')})"
        )
    
    dec = ctx.get("final_decision") or {}
    if dec:
        parts.append(f"Final Decision Verdict: {dec.get('verdict', 'N/A')}")
    
    mkt = ctx.get("market_analysis") or {}
    if mkt:
        parts.append(
            f"Competition: {mkt.get('direct_competitors_count', 0)} direct competitors, "
            f"{mkt.get('indirect_competitors_count', 0)} indirect competitors. Saturation: {mkt.get('saturation_status', 'N/A')}"
        )

    scenarios = ctx.get("scenarios") or []
    if scenarios:
        sc_names = [f"{s.get('scenario_name')}: ₹{s.get('monthly_profit', 0):,.0f}" for s in scenarios[:4]]
        parts.append("Scenario Profits: " + ", ".join(sc_names))

    return "\n".join(parts)


FALLBACK_RESPONSES = {
    "en": (
        "Welcome to WHATIF 360° Business Copilot. Based on your current business setup, "
        "your projected revenue is stable, but we recommend monitoring fixed costs (rent and staff) "
        "and direct competitor density closely. Use the What-If Simulator sliders to test price and volume adjustments."
    ),
    "kn": (
        "WHATIF 360° ವ್ಯಾಪಾರ ಸಹಾಯಕಕ್ಕೆ ಸುಸ್ವಾಗತ. ನಿಮ್ಮ ಪ್ರಸ್ತುತ ವ್ಯಾಪಾರ ಮಾದರಿಯ ಪ್ರಕಾರ, "
        "ಸ್ಥಿರ ವೆಚ್ಚಗಳು (ಬಾಡಿಗೆ ಮತ್ತು ವೇತನ) ಹಾಗೂ ಸ್ಥಳೀಯ ಸ್ಪರ್ಧಿಗಳ ಸಾಂದ್ರತೆಯನ್ನು ಗಮನಿಸುವುದು ಅತ್ಯಂತ ಮುಖ್ಯ. "
        "ಬೆಲೆ ಅಥವಾ ಮಾರಾಟ ಪ್ರಮಾಣವನ್ನು ಬದಲಾಯಿಸಿದಾಗ ಲಾಭದ ಮೇಲಾಗುವ ಪರಿಣಾಮವನ್ನು 'What-If Simulator' ಮೂಲಕ ಪರೀಕ್ಷಿಸಬಹುದು."
    ),
    "hi": (
        "WHATIF 360° बिजनेस कोपायलट में आपका स्वागत है। आपके वर्तमान बिजनेस मॉडल के अनुसार, "
        "किराया, वेतन और स्थानीय प्रतिस्पर्धियों पर नज़र रखना बहुत ज़रूरी है। "
        "कीमत या बिक्री बदलने पर मुनाफ़े पर क्या असर पड़ेगा, यह जानने के लिए 'What-If Simulator' का उपयोग करें।"
    ),
}


async def generate_chat_reply(req: ChatRequest) -> ChatResponse:
    settings = get_settings()
    lang = detect_language(req.message, req.language)
    ctx_summary = _build_context_summary(req.context)

    system_instruction = (
        "You are the WHATIF 360° Business Copilot & AI Advisor.\n"
        "You provide expert business consulting, financial analysis, competitor insights, and risk assessments.\n"
        "LANGUAGES SUPPORTED: English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी).\n"
        f"TARGET LANGUAGE: {lang.upper()} (Respond strictly in this language. If 'kn', write natural, fluent Kannada script. If 'hi', write natural, fluent Devanagari Hindi. If 'en', write clear, concise English).\n\n"
        "STRICT GUIDELINES:\n"
        "1. Never invent fake statistics or contradict the current business context below.\n"
        "2. If the user asks 'what if' questions (e.g. price change, rent increase), calculate and explain the financial mechanism clearly.\n"
        "3. Provide practical, high-value, actionable business steps (e.g. margin defense, CAC reduction, supplier negotiation).\n"
        "4. Keep responses concise, well-structured with short bullet points, and free of unnecessary fluff.\n\n"
        f"--- ACTIVE BUSINESS CONTEXT ---\n{ctx_summary}\n------------------------------"
    )

    models_to_try = [
        settings.gemini_model,
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
        "gemini-pro-latest",
    ]

    # Deduplicate while preserving order
    seen = set()
    deduped_models = []
    for m in models_to_try:
        if m and m not in seen:
            seen.add(m)
            deduped_models.append(m)

    if settings.gemini_api_key.strip():
        # Build contents array
        contents = []
        # Prepend system instruction as part of prompt
        for msg in req.history[-6:]:
            role = "user" if msg.role == "user" else "model"
            contents.append({"role": role, "parts": [{"text": msg.content}]})
        
        user_prompt = f"[System Context: {system_instruction}]\n\nUser Question: {req.message}"
        contents.append({"role": "user", "parts": [{"text": user_prompt}]})

        for model_name in deduped_models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
            payload = {
                "contents": contents,
                "generationConfig": {
                    "temperature": 0.35,
                    "maxOutputTokens": 800,
                },
            }
            try:
                async with httpx.AsyncClient(timeout=14.0) as client:
                    resp = await client.post(
                        url,
                        params={"key": settings.gemini_api_key},
                        json=payload,
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        reply_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                        return ChatResponse(
                            reply=reply_text,
                            detected_language=lang,
                            model_used=model_name,
                        )
            except Exception:
                continue

    # Fallback response if API key is not configured or all models timed out
    fallback_text = FALLBACK_RESPONSES.get(lang, FALLBACK_RESPONSES["en"])
    return ChatResponse(
        reply=fallback_text,
        detected_language=lang,
        model_used="deterministic-grounded-fallback",
    )
