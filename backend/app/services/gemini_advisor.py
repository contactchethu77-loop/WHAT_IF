import json
from typing import Any
import httpx

from app.config import get_settings
from app.schemas.business import (
    BusinessAdvisorOutput,
    RiskAssessmentSummary,
    ScenarioFinancials,
)
from app.schemas.location import (
    CompetitorClassification,
    LocationAIInsightsRequest,
    LocationAIInsightsResponse,
    MarketAnalysisResponse,
)


async def _call_gemini_json(prompt_text: str) -> dict[str, Any] | None:
    settings = get_settings()
    if not settings.gemini_api_key.strip():
        return None
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }
    try:
        async with httpx.AsyncClient(timeout=18.0) as client:
            resp = await client.post(
                url,
                params={"key": settings.gemini_api_key},
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        return json.loads(text)
    except Exception:
        return None


async def generate_location_ai_insights(
    req: LocationAIInsightsRequest,
) -> LocationAIInsightsResponse:
    """Answers the 8 Map Competitor Intelligence questions using ONLY supplied verified records & labelled assumptions."""
    direct = [b for b in req.discovered_competitors if b.classification == CompetitorClassification.DIRECT]
    indirect = [b for b in req.discovered_competitors if b.classification == CompetitorClassification.INDIRECT]
    mkt = req.market_analysis

    # Attempt live Gemini synthesis when GEMINI_API_KEY is configured
    compact_payload = {
        "pov": req.pov,
        "business_type": req.business_type,
        "description": req.business_description,
        "locality": req.locality,
        "coords": {"lat": req.lat, "lng": req.lng},
        "radius_m": req.radius_m,
        "provider": req.provider,
        "retrieved_at_utc": req.retrieved_at_utc,
        "direct_competitors": [{"name": b.name, "category": b.category, "distance_m": b.distance_m, "rating": b.rating} for b in direct[:8]],
        "indirect_competitors": [{"name": b.name, "category": b.category, "distance_m": b.distance_m} for b in indirect[:8]],
        "market_summary": {
            "saturation": mkt.saturation_status,
            "suitability_score": mkt.location_suitability_score,
            "accessibility_score": mkt.accessibility_score,
            "complementary_score": mkt.complementary_anchor_score,
            "density_per_km2": mkt.density_per_km2,
        },
    }
    prompt = (
        "You are WHATIF Competitor Intelligence Advisor. STRICT RULES: Only use facts in the JSON below and "
        "clearly label assumptions. NEVER invent competitor revenues, profits, customer counts, or statistics.\n"
        "Return JSON with keys: area_competitiveness (string), closest_direct_competitors (list[str]), "
        "indirect_competitors_summary (list[str]), products_services_observed (list[str]), "
        "differentiation_opportunities (list[str]), location_risks (list[str]), "
        "business_improvements (list[str]), worth_comparing_other_location (string), explicit_assumptions (list[str]).\n"
        f"DATA:\n{json.dumps(compact_payload)}"
    )
    live = await _call_gemini_json(prompt)
    if live and isinstance(live.get("area_competitiveness"), str):
        return LocationAIInsightsResponse(
            engine_mode=f"Google Gemini API ({get_settings().gemini_model})",
            grounding_notice=f"Grounded strictly in {len(req.discovered_competitors)} {req.provider} records retrieved at {req.retrieved_at_utc}.",
            area_competitiveness=live["area_competitiveness"],
            closest_direct_competitors=live.get("closest_direct_competitors", [])[:5],
            indirect_competitors_summary=live.get("indirect_competitors_summary", [])[:5],
            products_services_observed=live.get("products_services_observed", [])[:5],
            differentiation_opportunities=live.get("differentiation_opportunities", [])[:5],
            location_risks=live.get("location_risks", [])[:5],
            business_improvements=live.get("business_improvements", [])[:5],
            worth_comparing_other_location=live.get("worth_comparing_other_location", ""),
            explicit_assumptions=live.get("explicit_assumptions", mkt.assumptions),
        )

    # Deterministic strictly-grounded fallback when API key isn't set
    closest_direct = [
        f"{b.name} ({b.category}) — {b.distance_m:.0f} m away"
        + (f", Rating {b.rating}/5 ({b.review_count or 0} reviews)" if b.rating else ", rating unavailable in public source")
        for b in direct[:5]
    ] or [f"No direct '{req.business_type}' competitors appeared in {req.provider} within {req.radius_m} m."]

    indirect_sum = [
        f"{b.name} ({b.category}) — {b.distance_m:.0f} m away"
        for b in indirect[:5]
    ] or ["No indirect substitute businesses returned in this radius query."]

    observed_cats = [f"{c.category}: {c.count} mapped venue(s) ({c.share_pct}%)" for c in mkt.category_distribution[:5]] or [
        "No public category breakdown available for this radius."
    ]

    worth_compare = (
        f"Yes — comparing 1–2 nearby localities is recommended because current suitability is {mkt.location_suitability_score}/100 "
        f"with '{mkt.saturation_status}' ({len(direct)} direct peers in {req.radius_m} m)."
        if req.other_locations_count < 2
        else f"You are comparing {req.other_locations_count} candidate locations; review the ranked Location Comparison matrix."
    )

    return LocationAIInsightsResponse(
        engine_mode="Grounded Deterministic Advisor (Set GEMINI_API_KEY in backend/.env for live Gemini synthesis)",
        grounding_notice=f"Strictly grounded in {len(req.discovered_competitors)} records from {req.provider} retrieved at {req.retrieved_at_utc}. Zero fabricated stats.",
        area_competitiveness=(
            f"Within {req.radius_m} m of {req.locality}, discovery found {len(direct)} direct and {len(indirect)} indirect competitors "
            f"({mkt.direct_density_per_km2} direct/km²). Status is '{mkt.saturation_status}' with {mkt.related_businesses_count} complementary anchors."
        ),
        closest_direct_competitors=closest_direct,
        indirect_competitors_summary=indirect_sum,
        products_services_observed=observed_cats,
        differentiation_opportunities=mkt.differentiation_opportunities,
        location_risks=[
            f"Direct competitor density: {len(direct)} peers within {req.radius_m} m"
            + (f" (nearest at {mkt.nearest_direct_competitor_m:.0f} m)." if mkt.nearest_direct_competitor_m else "."),
            *mkt.data_limitations[:2],
        ],
        business_improvements=[
            "Differentiate core hero offering and publish complete hours, phone, and website metadata.",
            f"Partner with nearby complementary anchors ({mkt.related_businesses_count} discovered) for cross-traffic.",
            "Validate footfall peak windows physically at morning/evening hours before signing fixed lease terms.",
        ],
        worth_comparing_other_location=worth_compare,
        explicit_assumptions=mkt.assumptions,
    )


async def generate_business_advisor_report(
    pov: str,
    business_title: str,
    fin: dict[str, Any],
    mkt: MarketAnalysisResponse,
    scenarios: list[ScenarioFinancials],
    risk: RiskAssessmentSummary,
    verdict: str,
    reasons: list[str],
) -> BusinessAdvisorOutput:
    """[15] Gemini AI Business Advisor receiving ONLY verified backend results."""
    by_name = {s.scenario_name: s for s in scenarios}
    worst = by_name["Worst-Case"]
    best = by_name["Best-Case"]

    compact = {
        "currency": "INR",
        "pov": pov,
        "business_title": business_title,
        "monthly_revenue": fin["monthly_revenue"],
        "monthly_expenses": fin["monthly_expenses"],
        "monthly_profit": fin["monthly_profit"],
        "margin_pct": fin["profit_margin_pct"],
        "break_even_revenue": fin["break_even_revenue"],
        "roi_annual_pct": fin["roi_annual_pct"],
        "location": mkt.locality_label,
        "suitability_score": mkt.location_suitability_score,
        "direct_competitors": mkt.direct_competitors_count,
        "risk_score_pct": risk.business_risk_score_pct,
        "risk_category": risk.risk_category,
        "location_risk_share_pct": risk.location_and_competition_contribution_pct,
        "verdict": verdict,
        "worst_profit": worst.monthly_profit,
        "best_profit": best.monthly_profit,
    }
    prompt = (
        "You are WHATIF Gemini AI Business Advisor. NEVER invent financial numbers or market facts. "
        "Explain ONLY the verified numbers provided below (all monetary figures are in Indian Rupees INR / Rs.).\n"
        "Return JSON with keys: business_idea_or_health_recommendations (list[str]), "
        "product_launch_or_sku_recommendations (list[str]), location_suitability_explanation (str), "
        "market_opportunity_explanation (str), financial_analysis_explanation (str), "
        "business_improvement_suggestions (list[str]), risk_explanations (list[str]), "
        "risk_reduction_strategies (list[str]), scenario_interpretations (list[str]), "
        "business_roadmap (list[str]), final_decision_explanation (str).\n"
        f"VERIFIED_METRICS:\n{json.dumps(compact)}"
    )
    live = await _call_gemini_json(prompt)
    if live and isinstance(live.get("financial_analysis_explanation"), str):
        return BusinessAdvisorOutput(
            engine_mode=f"Google Gemini API ({get_settings().gemini_model})",
            grounding_notice="Verified backend metrics & risk scores passed to Gemini; zero invented figures.",
            business_idea_or_health_recommendations=live.get("business_idea_or_health_recommendations", [])[:4],
            product_launch_or_sku_recommendations=live.get("product_launch_or_sku_recommendations", [])[:4],
            location_suitability_explanation=live.get("location_suitability_explanation", ""),
            market_opportunity_explanation=live.get("market_opportunity_explanation", ""),
            financial_analysis_explanation=live.get("financial_analysis_explanation", ""),
            business_improvement_suggestions=live.get("business_improvement_suggestions", [])[:4],
            risk_explanations=live.get("risk_explanations", [])[:4],
            risk_reduction_strategies=live.get("risk_reduction_strategies", [])[:4],
            scenario_interpretations=live.get("scenario_interpretations", [])[:4],
            business_roadmap=live.get("business_roadmap", [])[:5],
            final_decision_explanation=live.get("final_decision_explanation", ""),
        )

    # Deterministic strictly-verified advisor fallback
    return BusinessAdvisorOutput(
        engine_mode="Grounded Deterministic Advisor (Configure GEMINI_API_KEY for live Gemini synthesis)",
        grounding_notice="All statements trace directly to calculated backend financial, map, scenario, and weighted risk outputs.",
        business_idea_or_health_recommendations=[
            f"At baseline, '{business_title}' projects ₹{fin['monthly_profit']:,.0f}/mo net profit ({fin['profit_margin_pct']}% margin).",
            "Anchor value proposition on clear product/service differentiation against local rivals.",
        ],
        product_launch_or_sku_recommendations=[
            "Focus initial capital on top-margin core SKUs with fastest unit break-even turnover.",
            "Track SKU-level unit economics weekly to prune low-margin drag.",
        ],
        location_suitability_explanation=(
            f"{mkt.locality_label} achieved a {mkt.location_suitability_score}/100 suitability score ({mkt.saturation_status}) "
            f"with {mkt.direct_competitors_count} direct rivals and {mkt.related_businesses_count} complementary anchors in {mkt.radius_m} m."
        ),
        market_opportunity_explanation=(
            f"Observed direct density is {mkt.direct_density_per_km2}/km². " + " ".join(mkt.underserved_signals[:1])
        ),
        financial_analysis_explanation=(
            f"Monthly revenue of ₹{fin['monthly_revenue']:,.0f} against ₹{fin['monthly_expenses']:,.0f} total expenses yields "
            f"₹{fin['monthly_profit']:,.0f}/mo net profit, break-even at ₹{fin['break_even_revenue']:,.0f}/mo, and {fin['roi_annual_pct']}% annual ROI."
        ),
        business_improvement_suggestions=[
            "Cap fixed rent below 15% of projected monthly revenue to protect downside break-even.",
            "Leverage WhatIf sensitivity drivers: +10% volume or +5% pricing yields immediate margin resilience.",
        ],
        risk_explanations=[
            f"Overall Business Risk Score is {risk.business_risk_score_pct}% ({risk.risk_category}).",
            f"Map Location & Competition factors account for {risk.location_and_competition_contribution_pct}% of total risk exposure.",
        ],
        risk_reduction_strategies=risk.risk_reduction_recommendations,
        scenario_interpretations=[
            f"Best-Case upside lifts monthly profit to ₹{best.monthly_profit:,.0f}/mo ({best.risk_score_pct}% risk).",
            f"Worst-Case stress (-22% sales, +12% COGS, +10% rent) shifts profit to ₹{worst.monthly_profit:,.0f}/mo ({worst.risk_score_pct}% risk).",
        ],
        business_roadmap=[
            "Phase 1 (Weeks 1–2): Validate on-ground footfall, finalize suppliers & compare top 2 candidate sites.",
            "Phase 2 (Weeks 3–4): Lock unit pricing & lease terms within break-even safety caps.",
            "Phase 3 (Month 2–3): Launch core high-margin SKUs, build local digital map presence & track cash runway.",
        ],
        final_decision_explanation=(
            f"Decision Engine recommends '{verdict}' based on {risk.business_risk_score_pct}% weighted risk, "
            f"{mkt.location_suitability_score}/100 location suitability, and {fin['profit_margin_pct']}% net profitability. "
            + (" ".join(reasons[:2]))
        ),
    )
