from typing import Any, Literal
import numpy as np

from app.schemas.business import (
    RiskAssessmentSummary,
    RiskFactorScore,
    RiskWorkflowStep,
)
from app.schemas.location import (
    LocationRiskIndicator,
    LocationRiskRequest,
    LocationRiskResponse,
    MarketAnalysisResponse,
)


def categorize_risk(score: float) -> Literal["Very Low", "Low", "Moderate", "High", "Very High"]:
    if score <= 20.0:
        return "Very Low"
    if score <= 40.0:
        return "Low"
    if score <= 60.0:
        return "Moderate"
    if score <= 80.0:
        return "High"
    return "Very High"


def evaluate_location_risk_only(req: LocationRiskRequest) -> LocationRiskResponse:
    """Computes deduplicated Map & Competition Risk Indicators and exact share of total risk."""
    mkt = req.market_analysis

    # 1. Direct competitor concentration (normalized 0..100)
    direct_score = float(np.clip(mkt.direct_density_per_km2 * 38.0 + mkt.direct_competitors_count * 3.5, 8.0, 95.0))
    # 2. Indirect competitor concentration
    indirect_score = float(np.clip(mkt.indirect_competitors_count * 4.5, 5.0, 85.0))
    # 3. Distance to nearest direct competitor
    if mkt.nearest_direct_competitor_m is None:
        dist_score = 18.0
        dist_raw = "No direct peer within radius"
    else:
        dist_score = float(np.clip(90.0 - (mkt.nearest_direct_competitor_m / 30.0), 12.0, 92.0))
        dist_raw = f"{mkt.nearest_direct_competitor_m:.0f} m to nearest direct rival"

    # 4. Accessibility & suitability inversion (higher suitability/accessibility -> lower risk)
    access_risk = float(np.clip(100.0 - mkt.accessibility_score, 8.0, 88.0))
    suit_risk = float(np.clip(100.0 - mkt.location_suitability_score, 10.0, 90.0))
    demand_gap_risk = float(np.clip(82.0 - mkt.complementary_anchor_score * 0.68, 12.0, 85.0))

    # Weights for the map/location cluster (sum to 100 within cluster, then scaled to 32% of overall risk to avoid double-counting)
    cluster_items = [
        ("Direct Competitor Concentration", f"{mkt.direct_competitors_count} direct ({mkt.direct_density_per_km2}/km²)", direct_score, 0.28, "High rivalry compresses pricing power and requires sharp brand differentiation."),
        ("Indirect Competitor Pressure", f"{mkt.indirect_competitors_count} indirect rivals", indirect_score, 0.14, "Substitute offerings compete for the same local customer wallet."),
        ("Distance to Nearest Competitors", dist_raw, dist_score, 0.16, "Very close proximity (<250m) intensifies direct walk-in comparison."),
        ("Location Accessibility Risk", f"{mkt.accessibility_score}/100 accessibility proxy", access_risk, 0.14, "Lower mapped commercial/transit density can restrict organic walk-in flow."),
        ("Available Demand / Complementary Anchors", f"{mkt.complementary_anchor_score}/100 anchor score", demand_gap_risk, 0.14, "Insufficient complementary anchors increase standalone customer acquisition cost."),
        ("Location Suitability & Category Rivalry", f"{mkt.location_suitability_score}/100 suitability", suit_risk, 0.14, "Composite site balance between rivalry, anchors, and accessibility."),
    ]

    loc_cluster_score = round(sum(sc * w for _, _, sc, w, _ in cluster_items), 1)

    # Combine with financial, operational & product without double-counting location/market
    # Weights across overall system: Location & Competition = 32%, Financial = 34%, Operational = 18%, Product = 16%
    loc_weight = 0.32
    fin_weight = 0.34
    ops_weight = 0.18
    prod_weight = 0.16

    loc_points = round(loc_cluster_score * loc_weight, 2)
    other_points = round(
        req.financial_stress_score * fin_weight
        + req.operational_stress_score * ops_weight
        + req.product_stress_score * prod_weight,
        2,
    )
    combined = round(float(np.clip(loc_points + other_points, 2.0, 98.0)), 1)
    loc_share_pct = round((loc_points / max(1.0, combined)) * 100.0, 1)

    indicators = [
        LocationRiskIndicator(
            indicator=name,
            raw_value=raw,
            normalized_score=round(sc, 1),
            weight_pct=round(w * loc_weight * 100.0, 1),
            weighted_contribution=round(sc * w * loc_weight, 2),
            rationale=rat,
        )
        for name, raw, sc, w, rat in cluster_items
    ]

    recs = []
    if direct_score >= 60:
        recs.append("High direct competition detected: differentiate menu/SKU mix, hours, or loyalty pricing rather than competing purely on price.")
    if access_risk >= 50:
        recs.append("Verify street-level visibility, parking, and delivery-app coverage to offset lower mapped accessibility.")
    if demand_gap_risk >= 55:
        recs.append("Validate residential/office footfall independently; low mapped anchors increase marketing dependency.")
    if not recs:
        recs.append("Location risk indicators are balanced; maintain lease cap discipline and monitor new rival openings.")

    return LocationRiskResponse(
        location_competition_risk_score=loc_cluster_score,
        location_share_of_total_risk_pct=loc_share_pct,
        combined_overall_risk_score=combined,
        risk_category=categorize_risk(combined),
        double_counting_guardrail=(
            "Strict Non-Double-Counting Policy: Map-derived location & competition indicators occupy a dedicated 32% weighted partition; "
            "financial margin, capital, operational, and product risks are scored separately across the remaining 68%."
        ),
        indicators=indicators,
        recommendations=recs,
    )


def evaluate_full_risk(
    pov: str,
    fin: dict[str, Any],
    mkt: MarketAnalysisResponse,
    product_risk_avg: float,
    scenario_calc: dict[str, Any] | None = None,
) -> RiskAssessmentSummary:
    """[14] Centralized Transparent Weighted Risk Assessment Engine (9-Step Pipeline)."""
    calc = scenario_calc or fin
    rev = float(calc["monthly_revenue"])
    profit = float(calc["monthly_profit"])
    margin = float(calc["profit_margin_pct"])
    bep_rev = float(calc["break_even_revenue"])
    invest = float(fin["startup_investment"])
    rent = float(fin["monthly_rent"])

    # Compute deterministic sub-scores (0..100) without double counting
    fin_margin_risk = float(np.clip(75.0 - margin * 2.2, 8.0, 96.0))
    bep_gap_ratio = (bep_rev / max(1.0, rev)) if rev > 0 else 2.0
    cashflow_risk = float(np.clip((bep_gap_ratio - 0.55) * 65.0 + (20.0 if profit < 0 else 0.0), 8.0, 96.0))
    rent_burden_pct = (rent / max(1.0, rev)) * 100.0
    expense_risk = float(np.clip(rent_burden_pct * 3.1, 10.0, 90.0))

    # Map & Competition partition (32% total weight — non-overlapping!)
    loc_req = LocationRiskRequest(
        pov=pov,  # type: ignore[arg-type]
        market_analysis=mkt,
        financial_stress_score=round((fin_margin_risk + cashflow_risk) / 2.0, 1),
        operational_stress_score=round(expense_risk, 1),
        product_stress_score=round(product_risk_avg, 1),
    )
    loc_risk_res = evaluate_location_risk_only(loc_req)

    factors: list[RiskFactorScore] = []

    if pov == "new_business":
        cap_ratio = invest / max(1.0, float(fin["benchmark_capex_norm"]))
        invest_risk = float(np.clip(82.0 - cap_ratio * 34.0, 12.0, 90.0))
        demand_risk = float(np.clip(78.0 - mkt.complementary_anchor_score * 0.55, 14.0, 88.0))
        op_risk = float(np.clip(38.0 + (12.0 if mkt.suppliers_count == 0 else -6.0), 16.0, 82.0))
        supp_risk = float(np.clip(58.0 - mkt.suppliers_count * 6.0, 15.0, 85.0))

        # Weights sum to 100% (Map/Location/Competition = 32%, Financial/Investment/Demand/Product/Ops/Supplier = 68%)
        raw_specs = [
            ("Location & Accessibility Risk (Map)", "map_location_competition", f"Suitability {mkt.location_suitability_score}/100", float(np.clip(100 - mkt.location_suitability_score, 10, 90)), 14.0, "Re-evaluate footfall or compare secondary candidate sites."),
            ("Competition & Rivalry Density (Map)", "map_location_competition", f"{mkt.direct_competitors_count} direct, {mkt.indirect_competitors_count} indirect", float(np.clip(mkt.direct_density_per_km2 * 35 + mkt.direct_competitors_count * 3.5, 10, 95)), 18.0, "Sharpen differentiation & target underserved price/time segments."),
            ("Customer Demand & Market Risk", "pov_core", f"Anchor score {mkt.complementary_anchor_score}/100", demand_risk, 12.0, "Validate local footfall via small pilot before long lease lock-in."),
            ("Investment & Capital Adequacy Risk", "pov_core", f"₹{invest:,.0f} vs ₹{fin['benchmark_capex_norm']:,.0f} norm", invest_risk, 12.0, "Preserve 20%+ working capital buffer; phase non-essential CapEx."),
            ("Financial & Break-Even Risk", "financial_operational", f"Margin {margin:.1f}%, BEP ₹{bep_rev:,.0f}", round((fin_margin_risk + cashflow_risk) / 2.0, 1), 18.0, "Negotiate lower rent or raise unit contribution margin."),
            ("Product Viability Risk", "pov_core", f"Avg SKU risk {product_risk_avg:.1f}%", product_risk_avg, 10.0, "Prioritize highest-margin core SKUs at launch."),
            ("Operational & Compliance Risk", "financial_operational", f"Fixed costs ₹{fin['fixed_expenses']:,.0f}/mo", op_risk, 8.0, "Cross-train launch staff and finalize permits early."),
            ("Supplier & Sourcing Risk", "financial_operational", f"{mkt.suppliers_count} mapped local suppliers", supp_risk, 8.0, "Establish dual-source backup vendors prior to launch."),
        ]
    else:
        debt_proxy = float(np.clip(52.0 if profit < 0 else (34.0 if margin < 10 else 18.0), 10.0, 88.0))
        retention_risk = float(np.clip(28.0 + mkt.direct_competitors_count * 3.8, 14.0, 90.0))
        emp_risk = float(np.clip(35.0 if fin.get("revenue_per_employee", 150000) < 125000 else 22.0, 12.0, 85.0))
        inv_risk = float(np.clip(38.0 + (10.0 if margin < 8 else -4.0), 15.0, 82.0))
        supp_risk = float(np.clip(54.0 - mkt.suppliers_count * 5.0, 15.0, 82.0))

        raw_specs = [
            ("Local Competition & Rivalry Threat (Map)", "map_location_competition", f"{mkt.direct_competitors_count} direct peers nearby", float(np.clip(mkt.direct_density_per_km2 * 34 + mkt.direct_competitors_count * 3.5, 10, 95)), 18.0, "Monitor nearby competitor promos and reinforce repeat-customer loyalty."),
            ("Location Positioning & Expansion Risk (Map)", "map_location_competition", f"Suitability {mkt.location_suitability_score}/100", float(np.clip(100 - mkt.location_suitability_score, 10, 88)), 14.0, "Test omnichannel delivery before committing to branch expansion."),
            ("Revenue & Cash Flow Stability Risk", "financial_operational", f"Net profit ₹{profit:,.0f}/mo", cashflow_risk, 16.0, "Tighten receivables and maintain 60-day cash runway."),
            ("Expense & Margin Compression Risk", "financial_operational", f"Margin {margin:.1f}%, Rent {rent_burden_pct:.1f}%", round((fin_margin_risk + expense_risk) / 2.0, 1), 16.0, "Audit top variable overheads and renegotiate supplier pricing."),
            ("Debt & Liquidity Stress Risk", "pov_core", f"Expense ratio {fin.get('expense_to_revenue_pct', 80):.1f}%", debt_proxy, 8.0, "Avoid high-interest short-term credit until margins exceed 12%."),
            ("Product & Inventory Turnover Risk", "pov_core", f"Avg SKU risk {product_risk_avg:.1f}%", round((product_risk_avg + inv_risk) / 2.0, 1), 10.0, "Markdown slow-moving inventory and expand top-margin SKUs."),
            ("Customer Retention Risk", "pov_core", f"Direct rivalry count: {mkt.direct_competitors_count}", retention_risk, 8.0, "Launch repeat-purchase membership or VIP retention incentives."),
            ("Employee Productivity & Supplier Risk", "financial_operational", f"Rev/staff ₹{fin.get('revenue_per_employee', 0):,.0f}", round((emp_risk + supp_risk) / 2.0, 1), 10.0, "Align staff rosters to peak hours and diversify supplier contracts."),
        ]

    for dim, cat, raw, norm, w_pct, mit in raw_specs:
        w_pts = round(norm * (w_pct / 100.0), 2)
        factors.append(
            RiskFactorScore(
                dimension=dim,
                category=cat,  # type: ignore[arg-type]
                raw_indicator=raw,
                normalized_score=round(norm, 1),
                weight_pct=w_pct,
                weighted_points=w_pts,
                mitigation_action=mit,
            )
        )

    total_score = round(float(np.clip(sum(f.weighted_points for f in factors), 3.0, 98.0)), 1)
    loc_pts = round(sum(f.weighted_points for f in factors if f.category == "map_location_competition"), 2)
    other_pts = round(total_score - loc_pts, 2)
    loc_share = round((loc_pts / max(1.0, total_score)) * 100.0, 1)
    other_share = round(100.0 - loc_share, 1)

    sorted_factors = sorted(factors, key=lambda x: x.weighted_points, reverse=True)
    top_contribs = [
        f"{f.dimension}: {f.weighted_points:.1f} pts ({f.raw_indicator})"
        for f in sorted_factors[:4]
    ]
    mitigations = [f.mitigation_action for f in sorted_factors[:4]]

    workflow_steps = [
        RiskWorkflowStep(step_number=1, step_name="Business Analysis Results", summary=f"Ingested {pov.replace('_', ' ')} financials & {mkt.total_discovered} mapped POIs."),
        RiskWorkflowStep(step_number=2, step_name="Risk Indicator Extraction", summary=f"Extracted {len(factors)} deduplicated financial, operational & map indicators."),
        RiskWorkflowStep(step_number=3, step_name="Individual Factor Scoring", summary="Scored each factor deterministically against verified metrics & sector norms."),
        RiskWorkflowStep(step_number=4, step_name="Data Normalization", summary="Normalized all sub-indicators strictly onto a 0–100 exposure scale."),
        RiskWorkflowStep(step_number=5, step_name="Weighted Risk Calculation", summary=f"Applied 32% Map/Location/Competition + 68% Core/Financial weights (no double counting)."),
        RiskWorkflowStep(step_number=6, step_name="Overall Business Risk %", summary=f"Computed Business Risk Score = {total_score}%."),
        RiskWorkflowStep(step_number=7, step_name="Risk Category", summary=f"Classified as '{categorize_risk(total_score)}'."),
        RiskWorkflowStep(step_number=8, step_name="Risk Contributors", summary=f"Top driver: {sorted_factors[0].dimension} ({sorted_factors[0].weighted_points:.1f} pts)."),
        RiskWorkflowStep(step_number=9, step_name="Risk Reduction Recommendations", summary=f"Generated {len(mitigations)} prioritized risk-reduction actions."),
    ]

    return RiskAssessmentSummary(
        business_risk_score_pct=total_score,
        risk_category=categorize_risk(total_score),
        location_and_competition_contribution_pct=loc_share,
        core_and_financial_contribution_pct=other_share,
        disclaimer=(
            "Estimated business risk exposure score computed via a transparent weighted mathematical model — "
            "NOT a guaranteed probability of business failure and NEVER randomly generated by AI."
        ),
        workflow_steps=workflow_steps,
        factor_breakdown=factors,
        top_risk_contributors=top_contribs,
        risk_reduction_recommendations=mitigations,
        scenario_risk_scores={"Baseline": total_score},
    )
