from typing import Any
from app.schemas.business import (
    ScenarioFinancials,
    SensitivityDriver,
    WhatIfLevers,
)


def apply_whatif_levers(
    fin: dict[str, Any],
    levers: WhatIfLevers,
    scenario_name: str,
) -> dict[str, Any]:
    """Deterministic recalculation across all 13 WhatIf simulation levers."""
    base_rev = float(fin["monthly_revenue"])
    fixed = float(fin["fixed_expenses"])
    var_total = float(fin["variable_expenses"])
    rent = float(fin["monthly_rent"])
    salaries = float(fin["monthly_salaries"])
    marketing = float(fin["marketing_budget"])
    invest = float(fin["startup_investment"]) + float(levers.additional_investment)

    # Split non-rent/salary fixed vs variable COGS
    other_fixed = max(0.0, fixed - rent - salaries)
    cogs = max(0.0, var_total - marketing)

    # Demand + Sales + Retention + Operating Hours effects
    retention_mult = 1.0 + levers.customer_retention_change_pct * 0.004
    hours_vol_mult = 1.0 + levers.operating_hours_change * 0.032
    volume_mult = (
        (1.0 + levers.sales_change_pct / 100.0)
        * (1.0 + levers.demand_change_pct / 100.0)
        * (1.0 + levers.increased_production_pct / 100.0 * 0.65)
        * max(0.5, retention_mult)
        * max(0.6, hours_vol_mult)
    )
    if levers.new_product_launch:
        # Launch signature specialty cold-brew / artisan beverage line
        volume_mult *= 1.12
        invest += 75000.0
    if levers.new_branch_expansion:
        volume_mult *= 1.65
        rent *= 1.9
        salaries *= 1.85
        other_fixed *= 1.65
        invest += 1200000.0

    # Supplier delay revenue drag (0.35% per delay day)
    delay_drag = max(0.70, 1.0 - levers.supplier_delay_days * 0.0035)
    price_mult = 1.0 + levers.price_change_pct / 100.0

    # Wastage impact on raw material COGS
    wastage_cost_mult = 1.0 + levers.product_wastage_change_pct * 0.0035
    cogs_mult = (1.0 + levers.raw_material_change_pct / 100.0) * max(0.5, wastage_cost_mult)

    # Operating hours on barista payroll
    hours_sal_mult = 1.0 + levers.operating_hours_change * 0.018

    # Delivery commission shift on variable delivery fees
    deliv_comm_mult = 1.0 + levers.delivery_commission_pct * 0.008

    new_rev = round(base_rev * volume_mult * price_mult * delay_drag, 2)
    new_cogs = round(cogs * volume_mult * cogs_mult, 2)
    new_rent = round(rent * (1.0 + levers.rent_change_pct / 100.0), 2)
    new_sal = round(salaries * (1.0 + levers.salary_change_pct / 100.0) * max(0.6, hours_sal_mult), 2)
    new_mkt = round(marketing * (1.0 + levers.marketing_change_pct / 100.0) * max(0.5, deliv_comm_mult), 2)

    new_fixed = round(new_rent + new_sal + other_fixed, 2)
    new_var = round(new_cogs + new_mkt, 2)
    new_exp = round(new_fixed + new_var, 2)
    new_profit = round(new_rev - new_exp, 2)
    margin_pct = round((new_profit / max(1.0, new_rev)) * 100.0, 1)

    var_ratio = new_var / max(1.0, new_rev)
    contrib_ratio = max(0.08, 1.0 - min(0.92, var_ratio))
    bep_rev = round(new_fixed / contrib_ratio, 2)
    bep_months = round(invest / new_profit, 1) if new_profit > 0 and invest > 0 else None
    roi_annual = round((new_profit * 12.0 / max(1.0, invest)) * 100.0, 1)

    return {
        "scenario_name": scenario_name,
        "monthly_revenue": new_rev,
        "monthly_expenses": new_exp,
        "monthly_profit": new_profit,
        "profit_margin_pct": margin_pct,
        "break_even_revenue": bep_rev,
        "break_even_months": bep_months,
        "roi_annual_pct": roi_annual,
        "monthly_cash_flow": new_profit,
    }


def build_five_scenarios(
    fin: dict[str, Any],
    custom_levers: WhatIfLevers,
    risk_evaluator,
) -> tuple[list[ScenarioFinancials], list[SensitivityDriver]]:
    """Generate Baseline, Best-Case, Expected-Case, Worst-Case & Custom WhatIf + Sensitivity."""
    presets: list[tuple[str, WhatIfLevers]] = [
        ("Baseline", WhatIfLevers()),
        (
            "Best-Case",
            WhatIfLevers(
                sales_change_pct=18.0,
                price_change_pct=4.0,
                raw_material_change_pct=-4.0,
                demand_change_pct=10.0,
            ),
        ),
        (
            "Expected-Case",
            WhatIfLevers(
                sales_change_pct=5.0,
                raw_material_change_pct=2.0,
                rent_change_pct=3.0,
            ),
        ),
        (
            "Worst-Case",
            WhatIfLevers(
                sales_change_pct=-22.0,
                raw_material_change_pct=12.0,
                rent_change_pct=10.0,
                salary_change_pct=6.0,
                demand_change_pct=-12.0,
                supplier_delay_days=12,
            ),
        ),
        ("Custom WhatIf", custom_levers),
    ]

    scenarios: list[ScenarioFinancials] = []
    for name, lv in presets:
        calc = apply_whatif_levers(fin, lv, name)
        risk_score, risk_cat = risk_evaluator(calc)
        scenarios.append(
            ScenarioFinancials(
                scenario_name=name,  # type: ignore[arg-type]
                monthly_revenue=calc["monthly_revenue"],
                monthly_expenses=calc["monthly_expenses"],
                monthly_profit=calc["monthly_profit"],
                profit_margin_pct=calc["profit_margin_pct"],
                break_even_revenue=calc["break_even_revenue"],
                break_even_months=calc["break_even_months"],
                roi_annual_pct=calc["roi_annual_pct"],
                monthly_cash_flow=calc["monthly_cash_flow"],
                risk_score_pct=risk_score,
                risk_category=risk_cat,
            )
        )

    # [13] Sensitivity Analysis Engine: +10% perturbation per major driver
    base_profit = scenarios[0].monthly_profit
    probes = [
        ("Coffee Selling Price (+10%)", WhatIfLevers(price_change_pct=10.0)),
        ("Coffee Beans & Milk COGS (+10%)", WhatIfLevers(raw_material_change_pct=10.0)),
        ("Customer Demand (+10%)", WhatIfLevers(demand_change_pct=10.0)),
        ("Store Commercial Rent (+10%)", WhatIfLevers(rent_change_pct=10.0)),
        ("Barista Staff Salaries (+10%)", WhatIfLevers(salary_change_pct=10.0)),
        ("Customer Retention (+10%)", WhatIfLevers(customer_retention_change_pct=10.0)),
        ("Product Wastage & Spoilage (+10%)", WhatIfLevers(product_wastage_change_pct=10.0)),
    ]
    sensitivity: list[SensitivityDriver] = []
    for label, lv in probes:
        res = apply_whatif_levers(fin, lv, "Probe")
        delta = round(res["monthly_profit"] - base_profit, 2)
        sensitivity.append(
            SensitivityDriver(
                lever=label,
                impact_on_monthly_profit=delta,
                elasticity_note=f"Monthly profit shifts by {'+' if delta >= 0 else ''}₹{delta:,.0f}/mo",
            )
        )
    sensitivity.sort(key=lambda s: abs(s.impact_on_monthly_profit), reverse=True)
    return scenarios, sensitivity
