from typing import Any
from app.schemas.business import (
    DecisionDimensionScore,
    FinalDecisionOutput,
    RiskAssessmentSummary,
    ScenarioFinancials,
)
from app.schemas.location import MarketAnalysisResponse


def evaluate_final_decision(
    pov: str,
    fin: dict[str, Any],
    mkt: MarketAnalysisResponse,
    scenarios: list[ScenarioFinancials],
    risk: RiskAssessmentSummary,
    product_risk_avg: float,
) -> FinalDecisionOutput:
    """Evaluates all 10 business dimensions to emit PROCEED / PROCEED WITH CAUTION / RECONSIDER / IMPROVE BEFORE LAUNCHING."""
    margin = float(fin["profit_margin_pct"])
    roi = float(fin["roi_annual_pct"])
    rev = float(fin["monthly_revenue"])
    bep = float(fin["break_even_revenue"])
    worst = next(s for s in scenarios if s.scenario_name == "Worst-Case")

    market_feas = min(95.0, max(25.0, mkt.complementary_anchor_score * 0.7 + (25.0 if mkt.direct_competitors_count <= 5 else 10.0)))
    loc_suit = float(mkt.location_suitability_score)
    prod_viab = max(20.0, 100.0 - product_risk_avg)
    fin_feas = min(96.0, max(12.0, 45.0 + margin * 1.8 + (12.0 if rev > bep else -18.0)))
    ops_feas = 74.0 if mkt.suppliers_count >= 1 else 58.0
    cust_demand = min(92.0, max(25.0, mkt.complementary_anchor_score * 0.85))
    comp_score = max(20.0, 88.0 - mkt.direct_competitors_count * 5.2)
    profitability_score = min(95.0, max(10.0, 40.0 + margin * 2.1 + min(25.0, roi * 0.25)))
    scenario_resilience = min(94.0, max(15.0, 68.0 if worst.monthly_profit > 0 else (48.0 if worst.monthly_profit > -rev * 0.12 else 24.0)))
    risk_health = max(5.0, 100.0 - risk.business_risk_score_pct)

    raw_dims = [
        ("Market Feasibility", market_feas, f"Anchor score {mkt.complementary_anchor_score}/100"),
        ("Location Suitability", loc_suit, f"{mkt.location_suitability_score}/100 ({mkt.saturation_status})"),
        ("Product Viability", prod_viab, f"Derived unit margin & SKU risk balance"),
        ("Financial Feasibility", fin_feas, f"Revenue ₹{rev:,.0f} vs BEP ₹{bep:,.0f}"),
        ("Operational Feasibility", ops_feas, f"{mkt.suppliers_count} mapped supply anchors"),
        ("Customer Demand", cust_demand, f"Local complementary demand proxy"),
        ("Competition Balance", comp_score, f"{mkt.direct_competitors_count} direct, {mkt.indirect_competitors_count} indirect rivals"),
        ("Profitability", profitability_score, f"Net margin {margin:.1f}%, ROI {roi:.1f}%"),
        ("Scenario Outcomes", scenario_resilience, f"Worst-case profit ₹{worst.monthly_profit:,.0f}/mo"),
        ("Risk Resilience", risk_health, f"Risk score {risk.business_risk_score_pct}% ({risk.risk_category})"),
    ]

    dim_scores: list[DecisionDimensionScore] = []
    for name, sc, det in raw_dims:
        st = "Strong" if sc >= 70 else ("Moderate" if sc >= 48 else "Weak")
        dim_scores.append(DecisionDimensionScore(dimension=name, score=round(sc, 1), status=st, detail=det))

    overall = round(sum(d.score for d in dim_scores) / len(dim_scores), 1)
    risk_pct = risk.business_risk_score_pct

    if risk_pct <= 36.0 and margin >= 12.0 and rev > bep and loc_suit >= 62.0:
        verdict = "PROCEED"
    elif risk_pct <= 58.0 and margin >= 4.0 and overall >= 54.0:
        verdict = "PROCEED WITH CAUTION"
    elif risk_pct > 75.0 or (margin < -5.0 and worst.monthly_profit < -rev * 0.25):
        verdict = "RECONSIDER"
    else:
        verdict = "IMPROVE BEFORE LAUNCHING" if pov == "new_business" else "PROCEED WITH CAUTION"

    reasons = [
        f"Overall readiness score is {overall}/100 with a weighted Business Risk Score of {risk_pct}% ({risk.risk_category}).",
        f"Baseline financial projection shows {margin:.1f}% net margin (₹{fin['monthly_profit']:,.0f}/mo) against break-even of ₹{bep:,.0f}/mo.",
        f"Map analysis identified {mkt.direct_competitors_count} direct rivals in {mkt.radius_m} m (Suitability {loc_suit}/100).",
    ]
    actions = [
        f"Address top risk contributor: {risk.top_risk_contributors[0]}" if risk.top_risk_contributors else "Maintain cash buffer discipline.",
        "Run custom WhatIf stress test (+10% rent / -15% sales) to verify cash-flow survival margin.",
        "Compare at least one alternate locality on the Competitor Map Analysis dashboard before final commitment.",
    ]

    return FinalDecisionOutput(
        verdict=verdict,  # type: ignore[arg-type]
        overall_readiness_score=overall,
        reasons=reasons,
        suggested_actions=actions,
        dimension_scores=dim_scores,
    )
