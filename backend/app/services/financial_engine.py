from typing import Any
import numpy as np
import pandas as pd

from app.schemas.business import (
    CompetitorImpactAssessment,
    ExistingBusinessInput,
    NewBusinessInput,
    ProductComparisonItem,
    ProductDemandResearchItem,
)
from app.schemas.location import DiscoveredBusiness, MarketAnalysisResponse
from app.schemas.provenance import DataProvenance, ProvenanceSummary, TrackedValue
from app.services.benchmarks import get_benchmark_for_business
from app.services.product_demand_engine import (
    assess_location_competitor_impact,
    research_individual_product_demands,
)


def compute_pov1_financials(
    inp: NewBusinessInput,
    mkt: MarketAnalysisResponse,
    discovered: list[DiscoveredBusiness] | None = None,
) -> tuple[
    dict[str, Any],
    list[ProductComparisonItem],
    dict[str, list[str]],
    list[TrackedValue],
    ProvenanceSummary,
    CompetitorImpactAssessment,
    list[ProductDemandResearchItem],
]:
    profile_key, bench = get_benchmark_for_business(
        f"{inp.business_domain} {inp.business_idea}", inp.business_model
    )
    follow = inp.follow_up_answers or {}
    disc_list = discovered or []

    # Rent: explicit field OR follow-up OR map-adjusted sector benchmark
    user_rent = inp.target_monthly_rent if inp.target_monthly_rent is not None else (
        follow.get("target_monthly_rent") or follow.get("monthly_rent")
    )
    if user_rent is not None and str(user_rent).strip() != "":
        monthly_rent = float(user_rent)
        rent_prov = DataProvenance.USER_PROVIDED
        rent_src = "User venture input"
    else:
        monthly_rent = float(mkt.estimated_monthly_rent_benchmark)
        rent_prov = DataProvenance.INDUSTRY_BENCHMARK
        rent_src = mkt.rent_benchmark_note

    # Staff & operational baseline
    staff_count = int(inp.planned_team_size or follow.get("staff_count") or bench["staff_count_norm"])
    monthly_salaries = float(staff_count * bench["monthly_salary_per_staff"])

    # Assess how discovered existing competitors at this location affect us
    impact = assess_location_competitor_impact(inp, mkt, disc_list)

    # Conduct individual per-product demand research (NOT one shared multiplier for all!)
    product_research, df_rows = research_individual_product_demands(inp, mkt, disc_list, impact)

    product_comparisons: list[ProductComparisonItem] = []
    pdf = pd.DataFrame(df_rows)
    pdf["score"] = (pdf["monthly_gross_profit"] / max(1.0, pdf["monthly_gross_profit"].max())) * 60.0 + (
        100.0 - pdf["product_risk_score"]
    ) * 0.4
    pdf = pdf.sort_values("score", ascending=False).reset_index(drop=True)
    for r_idx, row in pdf.iterrows():
        rec = (
            "Launch Priority #1 (Strong Margin & Demand)"
            if r_idx == 0
            else ("Viable Secondary SKU" if row["product_risk_score"] < 55 else "Refine Cost/Pricing Before Launch")
        )
        product_comparisons.append(
            ProductComparisonItem(
                rank=int(r_idx + 1),
                name=str(row["name"]),
                investment_required=float(row["investment_required"]),
                estimated_monthly_revenue=float(row["estimated_monthly_revenue"]),
                profit_margin_pct=float(row["profit_margin_pct"]),
                estimated_monthly_demand_units=int(row["estimated_monthly_demand_units"]),
                break_even_units=int(row["break_even_units"]),
                product_risk_score=float(row["product_risk_score"]),
                recommendation=rec,
            )
        )

    uncontested_revenue = round(float(sum(r["uncontested_revenue"] for r in df_rows)), 2)
    raw_prod_revenue = float(pdf["estimated_monthly_revenue"].sum())
    # Apply remaining macro location capture pressure smoothly alongside per-product research
    macro_capture_factor = max(0.65, 1.0 - impact.estimated_customer_capture_headwind_pct / 160.0)
    monthly_revenue = round(raw_prod_revenue * macro_capture_factor, 2)

    impact.revenue_without_rivalry_estimate = uncontested_revenue
    impact.revenue_after_rivalry_impact = monthly_revenue

    cogs = round(
        float(sum((r["estimated_monthly_revenue"] * (1.0 - r["profit_margin_pct"] / 100.0)) for r in df_rows))
        * macro_capture_factor,
        2,
    )

    # Marketing budget scales upward if local competition forces higher CAC
    cac_mult = 1.0 + impact.estimated_marketing_cac_lift_pct / 100.0
    marketing_spend = round(monthly_revenue * (bench["marketing_pct_of_rev"] / 100.0) * cac_mult, 2)
    fixed_expenses = round(monthly_rent + monthly_salaries + bench["fixed_overhead_base"], 2)
    variable_expenses = round(cogs + marketing_spend, 2)
    total_expenses = round(fixed_expenses + variable_expenses, 2)
    monthly_profit = round(monthly_revenue - total_expenses, 2)
    margin_pct = round((monthly_profit / max(1.0, monthly_revenue)) * 100.0, 1)

    var_ratio = variable_expenses / max(1.0, monthly_revenue)
    contrib_ratio = max(0.08, 1.0 - var_ratio)
    break_even_revenue = round(fixed_expenses / contrib_ratio, 2)
    working_capital = round(inp.available_investment * 0.22, 2)
    capex_planned = round(inp.available_investment * 0.78, 2)
    recovery_months = round(inp.available_investment / monthly_profit, 1) if monthly_profit > 0 else None
    roi_annual_pct = round((monthly_profit * 12.0 / max(1.0, inp.available_investment)) * 100.0, 1)

    financial_overview = {
        "startup_investment": inp.available_investment,
        "capex_allocation": capex_planned,
        "working_capital_reserve": working_capital,
        "benchmark_capex_norm": bench["startup_capex_norm"],
        "monthly_revenue": monthly_revenue,
        "uncontested_monthly_revenue": uncontested_revenue,
        "fixed_expenses": fixed_expenses,
        "variable_expenses": variable_expenses,
        "monthly_rent": monthly_rent,
        "monthly_salaries": monthly_salaries,
        "marketing_budget": marketing_spend,
        "monthly_expenses": total_expenses,
        "monthly_profit": monthly_profit,
        "profit_margin_pct": margin_pct,
        "break_even_revenue": break_even_revenue,
        "roi_annual_pct": roi_annual_pct,
        "investment_recovery_months": recovery_months,
        "monthly_cash_flow": monthly_profit,
        "target_monthly_profit": inp.expected_monthly_profit,
        "target_gap": round(monthly_profit - inp.expected_monthly_profit, 2),
        "gross_margin_benchmark_pct": bench["gross_margin_pct"],
    }

    # All 9 POV 1 Modules (A–I) enriched with domain, startup type, rivalry impact & per-product demand
    pov_modules = {
        "A. Business Idea & Domain Analysis": [
            f"Venture: {inp.business_idea} | Type: {inp.venture_type.replace('_', ' ').title()} | Domain: {inp.business_domain or bench['label']}.",
            f"Offering: {inp.offering_type.title()} via {inp.operating_channel.replace('_', ' ')} ({inp.business_model}).",
            f"Target Audience: {inp.target_audience or 'Broad local/sector buyers'} | Launch Timeline: {inp.launch_timeline}.",
        ],
        "B. Location & Rivalry Impact Analysis": [
            f"Locality: {mkt.locality_label} ({mkt.radius_m} m discovery radius) | Suitability: {mkt.location_suitability_score}/100.",
            f"Existing Competitors: {impact.existing_similar_businesses_count} direct ({impact.direct_within_500m} within 500 m), {impact.indirect_within_radius} indirect.",
            f"Competitive Impact: {impact.impact_severity} (-{impact.estimated_customer_capture_headwind_pct}% capture pressure, +{impact.estimated_marketing_cac_lift_pct}% CAC effort).",
        ],
        "C. Market Analysis": [
            f"Saturation status: {mkt.saturation_status} ({mkt.direct_density_per_km2} direct competitors/km²).",
            *mkt.underserved_signals[:2],
        ],
        "D. Individual Product Demand Research": [
            f"Evaluated {len(product_research)} product/service line(s) independently (per-SKU demand & local rivalry):",
            *[
                f"• {pr.product_name}: Demand {pr.demand_score}/100 ({pr.demand_outlook}), {pr.local_product_competitors_count} overlapping rivals, {pr.estimated_monthly_units} units/mo."
                for pr in product_research[:3]
            ],
        ],
        "E. Multi-Product Comparison": (
            [f"#{p.rank} {p.name}: Margin {p.profit_margin_pct}%, BEP {p.break_even_units} units/mo, Risk {p.product_risk_score}%" for p in product_comparisons[:3]]
        ),
        "F. Financial Analysis": [
            f"Projected Monthly Revenue: ₹{monthly_revenue:,.0f} (vs ₹{uncontested_revenue:,.0f} uncontested) | Expenses: ₹{total_expenses:,.0f} | Net Profit: ₹{monthly_profit:,.0f} ({margin_pct}%).",
            f"Break-even revenue: ₹{break_even_revenue:,.0f}/mo | Annual ROI: {roi_annual_pct}% | Working capital buffer: ₹{working_capital:,.0f}.",
            f"Recovery period: {f'{recovery_months} months' if recovery_months else 'Not profitable at baseline — reduce fixed costs or boost margin'}.",
        ],
        "G. Operational Analysis": [
            f"Planned team: {staff_count} staff (~₹{monthly_salaries:,.0f}/mo payroll benchmark) | Rent: ₹{monthly_rent:,.0f}/mo.",
            f"Suppliers & logistics anchors mapped within radius: {mkt.suppliers_count}.",
            "Verify municipal trade licence, sector permits & lease compliance prior to launch.",
        ],
        "H. Marketing Analysis": [
            f"Rivalry-adjusted marketing budget: ₹{marketing_spend:,.0f}/mo (+{impact.estimated_marketing_cac_lift_pct}% CAC adjustment).",
            f"Channel strategy: {inp.operating_channel.replace('_', ' ').title()} + cross-promotions with {mkt.related_businesses_count} nearby anchors.",
        ],
        "I. Business Forecasting": [
            "12-month Statsmodels/seasonal cash-flow & growth curve generated across Baseline, Best, Expected, Worst & Custom scenarios.",
        ],
    }

    tracked = [
        TrackedValue(label="Available Investment", value=inp.available_investment, unit="INR", provenance=DataProvenance.USER_PROVIDED, source="POV 1 Capital Input"),
        TrackedValue(label="Expected Monthly Profit Target", value=inp.expected_monthly_profit, unit="INR", provenance=DataProvenance.USER_PROVIDED, source="POV 1 Target Input"),
        TrackedValue(label="Nearby Direct Competitors", value=mkt.direct_competitors_count, unit="count", provenance=DataProvenance.VERIFIED_EXTERNAL, source=mkt.provider),
        TrackedValue(label="Monthly Rent Cost", value=monthly_rent, unit="INR/mo", provenance=rent_prov, source=rent_src),
        TrackedValue(label="Gross Margin Assumption", value=bench["gross_margin_pct"], unit="%", provenance=DataProvenance.INDUSTRY_BENCHMARK, source=bench["source"]),
        TrackedValue(label="Rivalry-Adjusted Monthly Revenue", value=monthly_revenue, unit="INR/mo", provenance=DataProvenance.SYSTEM_ESTIMATE, source="Python Financial & Demand Engines"),
        TrackedValue(label="Estimated Location Capture Pressure", value=f"-{impact.estimated_customer_capture_headwind_pct}%", unit="%", provenance=DataProvenance.SYSTEM_ESTIMATE, source="Competitor Proximity Model"),
        TrackedValue(label="Competitor Private Revenues", value=None, unit="INR", provenance=DataProvenance.ASSUMPTION_UNAVAILABLE, source="Public Maps Restriction", is_available=False, note="Never fabricated"),
    ]
    prov_summary = _summarize_provenance(tracked)
    return financial_overview, product_comparisons, pov_modules, tracked, prov_summary, impact, product_research


def compute_pov2_financials(
    inp: ExistingBusinessInput,
    mkt: MarketAnalysisResponse,
) -> tuple[dict[str, Any], list[ProductComparisonItem], dict[str, list[str]], list[TrackedValue], ProvenanceSummary]:
    _, bench = get_benchmark_for_business(inp.business_type, inp.main_challenge)
    follow = inp.follow_up_answers or {}

    monthly_revenue = float(inp.monthly_revenue)
    monthly_expenses = float(inp.monthly_expenses)

    # Parse historical CSV/Excel if provided using Pandas
    hist_note = "User approximate monthly figures"
    product_comparisons: list[ProductComparisonItem] = []
    if inp.uploaded_rows:
        df = pd.DataFrame(inp.uploaded_rows)
        rev_col = next((c for c in df.columns if "rev" in c.lower() or "sales" in c.lower()), None)
        exp_col = next((c for c in df.columns if "exp" in c.lower() or "cost" in c.lower()), None)
        if rev_col is not None:
            parsed_rev = pd.to_numeric(df[rev_col], errors="coerce").dropna()
            if len(parsed_rev) > 0:
                monthly_revenue = round(float(parsed_rev.mean()), 2)
                hist_note = f"Averaged from {len(parsed_rev)} uploaded historical rows"
        if exp_col is not None:
            parsed_exp = pd.to_numeric(df[exp_col], errors="coerce").dropna()
            if len(parsed_exp) > 0:
                monthly_expenses = round(float(parsed_exp.mean()), 2)

        prod_col = next((c for c in df.columns if "prod" in c.lower() or "sku" in c.lower() or "item" in c.lower()), None)
        if prod_col is not None and rev_col is not None:
            grp = df.groupby(prod_col)[rev_col].apply(lambda s: pd.to_numeric(s, errors="coerce").sum()).sort_values(ascending=False).head(6)
            for idx, (pname, prev) in enumerate(grp.items(), start=1):
                p_rev = float(prev)
                margin_est = bench["gross_margin_pct"] - (idx * 2.5)
                product_comparisons.append(
                    ProductComparisonItem(
                        rank=idx,
                        name=str(pname),
                        investment_required=round(p_rev * 0.35, 2),
                        estimated_monthly_revenue=round(p_rev, 2),
                        profit_margin_pct=round(max(8.0, margin_est), 1),
                        estimated_monthly_demand_units=max(10, int(p_rev / max(1.0, bench["avg_ticket"]))),
                        break_even_units=max(5, int((p_rev * 0.25) / max(1.0, bench["avg_ticket"] * 0.4))),
                        product_risk_score=round(25.0 + idx * 5.0, 1),
                        recommendation="Fast-Moving Core SKU" if idx <= 2 else ("Review Margin / Price" if margin_est < 25 else "Promote Bundle"),
                    )
                )

    monthly_profit = round(monthly_revenue - monthly_expenses, 2)
    margin_pct = round((monthly_profit / max(1.0, monthly_revenue)) * 100.0, 1) if monthly_revenue > 0 else -100.0

    # Estimated fixed vs variable split from sector benchmark (clearly labelled)
    fixed_expenses = round(monthly_expenses * 0.42, 2)
    variable_expenses = round(monthly_expenses * 0.58, 2)
    monthly_rent = round(min(fixed_expenses * 0.48, mkt.estimated_monthly_rent_benchmark), 2)
    staff_count = int(follow.get("staff_count") or bench["staff_count_norm"])
    monthly_salaries = round(min(fixed_expenses * 0.52, staff_count * bench["monthly_salary_per_staff"]), 2)
    marketing_spend = round(monthly_revenue * (bench["marketing_pct_of_rev"] / 100.0), 2)

    var_ratio = variable_expenses / max(1.0, monthly_revenue)
    contrib_ratio = max(0.08, 1.0 - min(0.92, var_ratio))
    break_even_revenue = round(fixed_expenses / contrib_ratio, 2)
    working_capital = round(monthly_expenses * 1.5, 2)
    roi_annual_pct = round((monthly_profit * 12.0 / max(1.0, working_capital)) * 100.0, 1)

    financial_overview = {
        "startup_investment": working_capital,
        "capex_allocation": 0.0,
        "working_capital_reserve": working_capital,
        "benchmark_capex_norm": bench["startup_capex_norm"],
        "monthly_revenue": monthly_revenue,
        "fixed_expenses": fixed_expenses,
        "variable_expenses": variable_expenses,
        "monthly_rent": monthly_rent,
        "monthly_salaries": monthly_salaries,
        "marketing_budget": marketing_spend,
        "monthly_expenses": monthly_expenses,
        "monthly_profit": monthly_profit,
        "profit_margin_pct": margin_pct,
        "break_even_revenue": break_even_revenue,
        "roi_annual_pct": roi_annual_pct,
        "investment_recovery_months": None,
        "monthly_cash_flow": monthly_profit,
        "target_monthly_profit": round(monthly_profit * 1.25, 2),
        "target_gap": 0.0,
        "gross_margin_benchmark_pct": bench["gross_margin_pct"],
        "revenue_per_employee": round(monthly_revenue / max(1, staff_count), 2),
        "expense_to_revenue_pct": round((monthly_expenses / max(1.0, monthly_revenue)) * 100.0, 1),
    }

    health_status = "Healthy Surplus" if margin_pct >= 15 else ("Tight Margin — Cost Optimization Needed" if margin_pct >= 0 else "Operating Deficit — Urgent Turnaround Needed")
    pov_modules = {
        "A. Business Health": [
            f"Status: {health_status} | Net Profit: ₹{monthly_profit:,.0f}/mo ({margin_pct}% margin).",
            f"Expense-to-Revenue ratio: {financial_overview['expense_to_revenue_pct']}% ({hist_note}).",
            f"Nearby competitive pressure: {mkt.direct_competitors_count} direct, {mkt.indirect_competitors_count} indirect rivals within {mkt.radius_m} m.",
        ],
        "B. Sales Analysis": [
            f"Monthly revenue run-rate: ₹{monthly_revenue:,.0f} (avg daily ~₹{monthly_revenue/26:,.0f}).",
            f"Estimated avg order value benchmark: ₹{bench['avg_ticket']:.2f} | Target improvement: {inp.desired_improvement}.",
        ],
        "C. Product Analysis": (
            [f"#{p.rank} {p.name}: ₹{p.estimated_monthly_revenue:,.0f} rev, {p.profit_margin_pct}% est. margin — {p.recommendation}" for p in product_comparisons[:3]]
            if product_comparisons
            else ["Upload historical product/SKU CSV or Excel to rank fast-moving vs. slow-moving and low-margin products."]
        ),
        "D. Expense Optimization": [
            f"Estimated Fixed Costs: ₹{fixed_expenses:,.0f}/mo vs. Variable Costs: ₹{variable_expenses:,.0f}/mo (benchmark split).",
            f"Rent benchmark comparison: ₹{mkt.estimated_monthly_rent_benchmark:,.0f}/mo local benchmark; review high overhead items.",
        ],
        "E. Inventory Analysis": [
            "Evaluate slow-moving stock tie-up, reorder cycle discipline, and damaged/expired shrinkage controls.",
            f"Suppliers & distributors mapped nearby: {mkt.suppliers_count} potential backup vendors.",
        ],
        "F. Customer Analysis": [
            f"Main reported challenge: {inp.main_challenge}.",
            f"Local rivalry density ({mkt.direct_competitors_count} direct peers) increases customer switching risk; prioritize repeat loyalty.",
        ],
        "G. Employee & Operational Analysis": [
            f"Staffing headcount: {staff_count} | Revenue per employee: ₹{financial_overview['revenue_per_employee']:,.0f}/mo.",
            "Benchmark shift scheduling against peak footfall hours to reduce idle payroll leakage.",
        ],
        "H. Growth Analysis": [
            f"Focus goal: {inp.desired_improvement}.",
            "Evaluate price optimization (+3–5% on inelastic SKUs), complementary local partnerships & online channel expansion.",
        ],
        "I. Financial Forecasting": [
            "12-month Statsmodels/seasonal projection models Baseline vs. Optimization, Best, Worst & Custom WhatIf outcomes.",
        ],
    }

    tracked = [
        TrackedValue(label="Current Monthly Revenue", value=monthly_revenue, unit="INR/mo", provenance=DataProvenance.USER_PROVIDED, source=hist_note),
        TrackedValue(label="Current Monthly Expenses", value=monthly_expenses, unit="INR/mo", provenance=DataProvenance.USER_PROVIDED, source=hist_note),
        TrackedValue(label="Nearby Direct Competitors", value=mkt.direct_competitors_count, unit="count", provenance=DataProvenance.VERIFIED_EXTERNAL, source=mkt.provider),
        TrackedValue(label="Local Monthly Rent Benchmark", value=mkt.estimated_monthly_rent_benchmark, unit="INR/mo", provenance=DataProvenance.INDUSTRY_BENCHMARK, source=mkt.rent_benchmark_note),
        TrackedValue(label="Net Profit & Expense Split", value=monthly_profit, unit="INR/mo", provenance=DataProvenance.SYSTEM_ESTIMATE, source="Python Financial Engine"),
        TrackedValue(label="Competitor Sales & Market Share", value=None, unit="%", provenance=DataProvenance.ASSUMPTION_UNAVAILABLE, source="Public Maps Restriction", is_available=False, note="Never fabricated"),
    ]
    return financial_overview, product_comparisons, pov_modules, tracked, _summarize_provenance(tracked)


def _summarize_provenance(tracked: list[TrackedValue]) -> ProvenanceSummary:
    return ProvenanceSummary(
        user_provided_count=sum(1 for t in tracked if t.provenance == DataProvenance.USER_PROVIDED),
        verified_external_count=sum(1 for t in tracked if t.provenance == DataProvenance.VERIFIED_EXTERNAL),
        industry_benchmark_count=sum(1 for t in tracked if t.provenance == DataProvenance.INDUSTRY_BENCHMARK),
        system_estimate_count=sum(1 for t in tracked if t.provenance == DataProvenance.SYSTEM_ESTIMATE),
        unavailable_or_assumed_count=sum(1 for t in tracked if t.provenance == DataProvenance.ASSUMPTION_UNAVAILABLE),
        disclosures=[
            "User-provided inputs, verified external map records, labelled industry benchmarks, and system estimates are strictly tagged.",
            "Competitor revenue, profit, actual sales volume, market share, customer counts, and unverified prices are NEVER fabricated.",
        ],
    )


def _to_float(v: Any) -> float | None:
    try:
        if v is None or str(v).strip() == "":
            return None
        return float(v)
    except Exception:
        return None
