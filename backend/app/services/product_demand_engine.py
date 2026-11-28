"""Quantifies location competitor impact and conducts per-product demand research for New Business (POV 1)."""

import numpy as np

from app.schemas.business import (
    CompetitorImpactAssessment,
    NewBusinessInput,
    ProductDemandResearchItem,
    ProductItemInput,
)
from app.schemas.location import CompetitorClassification, DiscoveredBusiness, MarketAnalysisResponse
from app.services.benchmarks import get_benchmark_for_business
from app.services.category_mapper import extract_search_tokens, get_category_cfg, resolve_business_profile_key


def assess_location_competitor_impact(
    inp: NewBusinessInput,
    mkt: MarketAnalysisResponse,
    discovered: list[DiscoveredBusiness],
) -> CompetitorImpactAssessment:
    """Calculates how discovered local competitors at the chosen location affect customer capture, pricing, and CAC."""
    direct = [b for b in discovered if b.classification == CompetitorClassification.DIRECT]
    indirect = [b for b in discovered if b.classification == CompetitorClassification.INDIRECT]

    d500 = [b for b in direct if b.distance_m <= 500]
    d1500 = [b for b in direct if b.distance_m <= 1500]

    # Distance-weighted rivalry pressure (close walk-in rivals hit harder than distant ones)
    weighted_rivals = (
        len(d500) * 1.0
        + max(0, len(d1500) - len(d500)) * 0.55
        + max(0, len(direct) - len(d1500)) * 0.25
        + len(indirect) * 0.18
    )

    # Local physical stores feel stronger footfall cannibalization than scalable online/tech startups
    channel_factor = (
        1.15
        if inp.operating_channel == "offline_physical"
        else (0.55 if inp.operating_channel == "online_delivery" else 0.85)
    )
    if inp.venture_type == "startup":
        channel_factor *= 0.65

    effective_pressure = weighted_rivals * channel_factor

    capture_headwind = round(float(np.clip(effective_pressure * 4.4, 0.0, 42.0)), 1)
    pricing_pressure = round(float(np.clip(effective_pressure * 1.15, 0.0, 14.0)), 1)
    cac_lift = round(float(np.clip(effective_pressure * 6.5, 0.0, 65.0)), 1)

    if effective_pressure >= 7.5 or len(d500) >= 5:
        severity = "Severe"
    elif effective_pressure >= 4.0 or len(d1500) >= 4:
        severity = "High"
    elif effective_pressure >= 1.5 or len(direct) >= 1:
        severity = "Moderate"
    else:
        severity = "Low"

    closest = [
        f"{b.name} ({b.category}) — {int(round(b.distance_m))} m ({b.classification.value.replace('_', ' ')})"
        for b in sorted(direct + indirect, key=lambda x: x.distance_m)[:5]
    ]

    explanations: list[str] = []
    if len(direct) == 0:
        explanations.append(
            f"0 direct '{inp.business_idea}' competitors were found in OpenStreetMap within {mkt.radius_m} m; "
            "low direct cannibalization, though local demand still needs validation."
        )
    else:
        explanations.append(
            f"Found {len(direct)} direct competitor(s) within {mkt.radius_m} m "
            f"({len(d500)} within 500 m immediate walk-in radius, {len(d1500)} within 1.5 km)."
        )
        explanations.append(
            f"Estimated customer capture headwind is -{capture_headwind}% (weighted by distance & {inp.operating_channel.replace('_', ' ')} channel), "
            f"with +{cac_lift}% customer acquisition effort and -{pricing_pressure}% pricing/promo margin pressure."
        )

    if inp.venture_type == "startup":
        explanations.append(
            "Startup venture profile reduces pure walk-in dependency compared to standalone physical retail, shifting focus toward broader differentiation & online acquisition."
        )
    elif len(indirect) >= 3:
        explanations.append(
            f"{len(indirect)} indirect substitute businesses also compete for local spend, requiring distinct product positioning."
        )

    return CompetitorImpactAssessment(
        existing_similar_businesses_count=len(direct),
        direct_within_500m=len(d500),
        direct_within_1500m=len(d1500),
        indirect_within_radius=len(indirect),
        closest_competitors_named=closest or ["No mapped direct/indirect competitors discovered in this radius."],
        impact_severity=severity,  # type: ignore[arg-type]
        estimated_customer_capture_headwind_pct=capture_headwind,
        estimated_pricing_pressure_pct=pricing_pressure,
        estimated_marketing_cac_lift_pct=cac_lift,
        revenue_without_rivalry_estimate=0.0,  # Populated once financial engine computes uncontested baseline
        revenue_after_rivalry_impact=0.0,
        break_even_delay_months=round(capture_headwind * 0.14, 1),
        impact_explanation=explanations,
        provenance_note=(
            "System Estimate: Headwind percentages are transparently modelled from discovered OpenStreetMap rival counts, "
            "proximity bands, and operating channel — never claiming private competitor sales figures."
        ),
    )


def _infer_demand_pattern(prod: ProductItemInput, profile_key: str) -> tuple[str, str, float]:
    """Determines demand behavior, seasonality, and base demand resilience per individual product."""
    if prod.demand_type != "auto":
        mapping = {
            "essential_repeat": ("Essential Repeat Demand", "Low seasonal swing; steady year-round replenishment demand.", 1.08),
            "daily_habit": ("High-Frequency Daily Habit", "Mild seasonal fluctuation; strong morning/weekday commuter cadence.", 1.12),
            "discretionary": ("Discretionary / Lifestyle", "Sensitive to local purchasing power & weekend traffic.", 0.94),
            "seasonal_impulse": ("Seasonal / Impulse Driven", "Significant seasonal peaks (holidays/weather); requires promo agility.", 0.92),
            "b2b_contract": ("B2B / Institutional Contract", "Lower walk-in dependency; driven by nearby commercial/industrial density.", 1.02),
        }
        return mapping[prod.demand_type]

    text = f"{prod.name} {prod.category}".lower()
    if any(w in text for w in ["cold", "ice", "juice", "smoothie", "gift", "festive", "ethnic", "winter", "coat"]):
        return ("Seasonal / Impulse Driven", "Higher seasonal variance; weather/holiday peaks shift monthly units by ±15–25%.", 0.93)
    if any(w in text for w in ["medicine", "pharma", "grocery", "milk", "bread", "rice", "staple", "water", "repair", "saas", "subscription"]):
        return ("Essential Repeat Demand", "Stable year-round repeat usage with low price elasticity.", 1.10)
    if any(w in text for w in ["coffee", "espresso", "latte", "tea", "chai", "breakfast", "snack", "lunch", "tiffin", "bakery"]):
        return ("High-Frequency Daily Habit", "Driven by repeat commuter/student traffic and morning/evening peaks.", 1.11)
    if any(w in text for w in ["b2b", "wholesale", "bulk", "enterprise", "industrial", "packaging", "api", "software"]):
        return ("B2B / Commercial Demand", "Depends on commercial cluster density and contract retention rather than footfall.", 1.03)
    if profile_key in {"pharmacy", "supermarket", "bakery", "coffee_shop"}:
        return ("Habitual / Repeat Local Demand", "Regular neighborhood repeat frequency with moderate seasonal variation.", 1.05)
    return ("Discretionary / Selective Demand", "Depends on visible differentiation, pricing fit, and targeted marketing.", 0.95)


def _count_product_specific_rivals(
    prod: ProductItemInput,
    prod_profile_key: str,
    discovered: list[DiscoveredBusiness],
) -> tuple[int, int]:
    """Counts ONLY discovered OSM businesses overlapping with THIS specific product + complementary anchors."""
    cfg = get_category_cfg(prod_profile_key)
    tokens = extract_search_tokens(prod.name, prod.category)
    direct_pairs = {(k, v) for k, v in cfg["osm_direct"]}
    related_pairs = {(k, v) for k, v in cfg["osm_related"]}

    rivals = 0
    anchors = 0
    for b in discovered:
        cat_l = b.category.lower()
        name_l = b.name.lower()
        # Match by product name tokens OR product category's OSM direct types
        token_hit = any(t in cat_l or t in name_l for t in tokens)
        direct_cat_hit = any(v != "*" and v.replace("_", " ") in cat_l for _, v in direct_pairs)
        if token_hit or direct_cat_hit:
            rivals += 1
        elif b.classification == CompetitorClassification.RELATED or any(
            v != "*" and v.replace("_", " ") in cat_l for _, v in related_pairs
        ):
            anchors += 1
    return rivals, anchors


def research_individual_product_demands(
    inp: NewBusinessInput,
    mkt: MarketAnalysisResponse,
    discovered: list[DiscoveredBusiness],
    impact: CompetitorImpactAssessment,
) -> tuple[list[ProductDemandResearchItem], list[dict]]:
    """Researches demand independently for EACH product/service — never applying one identical factor to all."""
    _, domain_bench = get_benchmark_for_business(
        f"{inp.business_domain} {inp.business_idea}", inp.business_model
    )

    items_to_eval = list(inp.products)
    if not items_to_eval and inp.uploaded_rows:
        for row in inp.uploaded_rows[:12]:
            name = str(row.get("product_name") or row.get("name") or row.get("Product") or "").strip()
            if name:
                items_to_eval.append(
                    ProductItemInput(
                        name=name,
                        unit_cost=_safe_float(row.get("unit_cost") or row.get("cost")),
                        selling_price=_safe_float(row.get("selling_price") or row.get("price")),
                        estimated_monthly_units=_safe_int(row.get("estimated_monthly_units") or row.get("units")),
                        initial_investment=_safe_float(row.get("initial_investment") or row.get("investment")),
                        category=str(row.get("category") or ""),
                    )
                )

    if not items_to_eval:
        primary_name = inp.primary_product_or_service.strip() or inp.business_idea.strip()
        if inp.offering_type == "both":
            items_to_eval = [
                ProductItemInput(
                    name=f"{primary_name} — Core Product Offering",
                    category=inp.business_domain or inp.business_idea,
                    target_customer_segment=inp.target_audience or "Local Walk-In & Repeat Buyers",
                ),
                ProductItemInput(
                    name=f"{primary_name} — Value-Add Service / Subscription",
                    category=inp.business_domain or inp.business_idea,
                    target_customer_segment=inp.target_audience or "Digital / Convenience Seekers",
                    demand_type="essential_repeat",
                ),
            ]
        else:
            items_to_eval = [
                ProductItemInput(
                    name=primary_name,
                    category=inp.business_domain or inp.business_idea,
                    target_customer_segment=inp.target_audience or "Target Market Segment",
                )
            ]

    researched: list[ProductDemandResearchItem] = []
    financial_rows: list[dict] = []

    follow = inp.follow_up_answers or {}
    staff_count = int(inp.planned_team_size or follow.get("staff_count") or domain_bench["staff_count_norm"])
    monthly_rent = float(
        inp.target_monthly_rent
        if inp.target_monthly_rent is not None
        else (follow.get("target_monthly_rent") or mkt.estimated_monthly_rent_benchmark)
    )
    fixed_total = monthly_rent + staff_count * domain_bench["monthly_salary_per_staff"] + domain_bench["fixed_overhead_base"]

    for prod in items_to_eval:
        prod_key = resolve_business_profile_key(
            f"{prod.name} {prod.category}", f"{inp.business_domain} {inp.business_idea}"
        )
        _, prod_bench = get_benchmark_for_business(prod.name, prod.category or inp.business_idea)

        pattern_label, season_note, pattern_mult = _infer_demand_pattern(prod, prod_key)
        prod_rivals, prod_anchors = _count_product_specific_rivals(prod, prod_key, discovered)

        # Product-specific anchor alignment
        seg_label = prod.target_customer_segment.strip() or inp.target_audience.strip() or "General Local Market"
        seg_l = seg_label.lower()
        seg_bonus = 0.0
        if any(w in seg_l for w in ["student", "youth", "office", "professional", "commuter"]) and prod_anchors >= 2:
            seg_bonus += 8.0
        elif any(w in seg_l for w in ["b2b", "enterprise", "business"]) and inp.venture_type == "startup":
            seg_bonus += 6.0

        anchor_fit = round(float(np.clip(44.0 + prod_anchors * 5.2 + mkt.accessibility_score * 0.28 + seg_bonus, 25.0, 96.0)), 1)

        # Price competitiveness evaluation specific to this product
        price = float(prod.selling_price or follow.get("avg_selling_price") or prod_bench["avg_ticket"])
        cost = float(
            prod.unit_cost
            if prod.unit_cost is not None
            else price * (1.0 - prod_bench["gross_margin_pct"] / 100.0)
        )
        price_ratio = price / max(0.5, float(prod_bench["avg_ticket"]))
        if price_ratio > 1.35:
            price_note = f"Premium priced (₹{price:,.0f} vs ~₹{prod_bench['avg_ticket']:,.0f} category norm) — relies on strong differentiation."
            price_elasticity_mult = 0.90
        elif price_ratio < 0.78:
            price_note = f"Value priced (₹{price:,.0f} vs ~₹{prod_bench['avg_ticket']:,.0f} norm) — supports faster volume adoption."
            price_elasticity_mult = 1.08
        else:
            price_note = f"Competitive market pricing (₹{price:,.0f} aligned with ~₹{prod_bench['avg_ticket']:,.0f} sector norm)."
            price_elasticity_mult = 1.00

        # Product-specific local rivalry drag (NOT uniform across all products!)
        rivalry_rate = (
            0.012 if (inp.operating_channel == "online_delivery" or inp.venture_type == "startup") else 0.025
        )
        min_drag = 0.80 if (inp.operating_channel == "online_delivery" or inp.venture_type == "startup") else 0.65
        rivalry_drag = float(np.clip(1.0 - prod_rivals * rivalry_rate, min_drag, 1.0))

        uncontested_mult = round(
            float(np.clip(pattern_mult * price_elasticity_mult * (0.88 + anchor_fit / 450.0), 0.65, 1.32)),
            3,
        )
        prod_multiplier = round(
            float(np.clip(uncontested_mult * rivalry_drag, 0.58, 1.32)),
            3,
        )

        demand_score = round(
            float(np.clip(52.0 * pattern_mult + anchor_fit * 0.34 - prod_rivals * 2.4 + (8.0 if price_ratio <= 1.15 else -5.0), 18.0, 95.0)),
            1,
        )
        if demand_score >= 74:
            outlook = "Strong Demand"
        elif demand_score >= 56:
            outlook = "Moderate Demand"
        elif prod_rivals >= 6:
            outlook = "Constrained / High Competition"
        else:
            outlook = "Niche / Selective"

        base_units = int(
            prod.estimated_monthly_units
            or max(50, int(prod_bench["daily_customers_base"] * 24 / max(1, len(items_to_eval))))
        )
        uncontested_units = max(15, int(round(base_units * uncontested_mult)))
        adj_units = max(15, min(uncontested_units, int(round(base_units * prod_multiplier))))
        # Effective price reflects mild location competitive pricing pressure if local rivals are high
        eff_price = round(price * (1.0 - impact.estimated_pricing_pressure_pct / 250.0), 2)
        rev = round(eff_price * adj_units, 2)
        margin_unit = max(0.01, eff_price - cost)
        margin_pct = round((margin_unit / max(0.01, eff_price)) * 100.0, 1)
        inv_req = float(prod.initial_investment or round(inp.available_investment / max(1, len(items_to_eval)), 2))
        fixed_share = fixed_total / max(1, len(items_to_eval))
        bep_units = int(np.ceil(fixed_share / margin_unit))
        prod_risk = round(
            float(np.clip(54.0 - margin_pct * 0.42 + prod_rivals * 2.1 + (14.0 if adj_units < bep_units else -8.0), 12.0, 92.0)),
            1,
        )

        drivers = [
            f"Demand profile: {pattern_label} (demand multiplier {prod_multiplier:.2f}x).",
            f"Product-specific local rivalry: {prod_rivals} overlapping mapped business(es) vs {prod_anchors} complementary anchors.",
            price_note,
        ]
        if adj_units >= bep_units * 1.25:
            strat = f"Scale '{prod.name}' as flagship SKU — projected demand ({adj_units} units) comfortably exceeds break-even ({bep_units} units)."
        elif adj_units >= bep_units:
            strat = f"Viable core item — pair '{prod.name}' with bundle offers to widen buffer above {bep_units} break-even units."
        else:
            strat = f"Caution: projected demand ({adj_units} units) is below {bep_units} break-even units; lower unit cost or reposition price."

        researched.append(
            ProductDemandResearchItem(
                product_name=prod.name,
                product_category=prod.category or prod_bench["label"],
                target_customer_segment=seg_label,
                demand_score=demand_score,
                demand_outlook=outlook,  # type: ignore[arg-type]
                demand_pattern=pattern_label,
                local_product_competitors_count=prod_rivals,
                local_anchor_fit_score=anchor_fit,
                price_competitiveness_note=price_note,
                seasonality_volatility_note=season_note,
                product_demand_multiplier=prod_multiplier,
                estimated_monthly_units=adj_units,
                estimated_monthly_revenue=rev,
                profit_margin_pct=margin_pct,
                break_even_units=bep_units,
                key_demand_drivers=drivers,
                recommended_strategy=strat,
            )
        )

        financial_rows.append({
            "name": prod.name,
            "investment_required": inv_req,
            "estimated_monthly_revenue": rev,
            "profit_margin_pct": margin_pct,
            "estimated_monthly_demand_units": adj_units,
            "break_even_units": bep_units,
            "product_risk_score": prod_risk,
            "monthly_gross_profit": round(margin_unit * adj_units, 2),
            "uncontested_revenue": round(price * uncontested_units, 2),
            "strategy": strat,
        })

    return researched, financial_rows


def _safe_float(v) -> float | None:
    try:
        return float(v) if v is not None and str(v).strip() != "" else None
    except Exception:
        return None


def _safe_int(v) -> int | None:
    try:
        return int(float(v)) if v is not None and str(v).strip() != "" else None
    except Exception:
        return None
