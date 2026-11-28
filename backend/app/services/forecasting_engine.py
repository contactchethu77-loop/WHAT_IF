from typing import Any
import numpy as np
import pandas as pd
from statsmodels.tsa.holtwinters import SimpleExpSmoothing

from app.schemas.business import ForecastPoint, ScenarioFinancials
from app.services.benchmarks import get_benchmark_for_business


MONTH_NAMES = ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12"]


def generate_12_month_forecast(
    business_type: str,
    financial_overview: dict[str, Any],
    scenarios: list[ScenarioFinancials],
    pov: str,
) -> list[ForecastPoint]:
    _, bench = get_benchmark_for_business(business_type)
    seasonality = np.array(bench["seasonality"], dtype=float)

    base_rev = float(financial_overview["monthly_revenue"])
    base_exp = float(financial_overview["monthly_expenses"])
    startup_cap = float(financial_overview["startup_investment"]) if pov == "new_business" else 0.0

    # Smooth baseline trajectory using Statsmodels SimpleExpSmoothing over ramp-up series
    ramp = np.array([0.72, 0.79, 0.86, 0.92, 0.97, 1.0, 1.02, 1.04, 1.06, 1.08, 1.10, 1.12]) if pov == "new_business" else np.linspace(1.0, 1.09, 12)
    raw_series = pd.Series(base_rev * ramp * seasonality)
    try:
        fitted = SimpleExpSmoothing(raw_series, initialization_method="estimated").fit(smoothing_level=0.55, optimized=False)
        rev_curve = fitted.fittedvalues.to_numpy()
    except Exception:
        rev_curve = raw_series.to_numpy()

    by_name = {s.scenario_name: s for s in scenarios}
    best_ratio = (by_name["Best-Case"].monthly_profit / max(1.0, abs(by_name["Baseline"].monthly_profit))) if by_name["Baseline"].monthly_profit != 0 else 1.25
    exp_ratio = (by_name["Expected-Case"].monthly_profit / max(1.0, abs(by_name["Baseline"].monthly_profit))) if by_name["Baseline"].monthly_profit != 0 else 1.05
    worst_ratio = (by_name["Worst-Case"].monthly_profit / max(1.0, abs(by_name["Baseline"].monthly_profit))) if by_name["Baseline"].monthly_profit != 0 else 0.55

    points: list[ForecastPoint] = []
    cum_cf = -startup_cap
    for i in range(12):
        r_i = round(float(rev_curve[i]), 2)
        e_i = round(float(base_exp * (0.96 + 0.008 * i) * (0.98 + 0.02 * seasonality[i])), 2)
        p_i = round(r_i - e_i, 2)
        cum_cf = round(cum_cf + p_i, 2)

        best_p = round(by_name["Best-Case"].monthly_profit * seasonality[i] * ramp[i], 2)
        exp_p = round(by_name["Expected-Case"].monthly_profit * seasonality[i] * ramp[i], 2)
        worst_p = round(by_name["Worst-Case"].monthly_profit * seasonality[i], 2)
        cust_p = round(by_name["Custom WhatIf"].monthly_profit * seasonality[i] * ramp[i], 2)

        points.append(
            ForecastPoint(
                month_label=MONTH_NAMES[i],
                baseline_revenue=r_i,
                baseline_expenses=e_i,
                baseline_profit=p_i,
                expected_profit=exp_p,
                best_profit=best_p,
                worst_profit=worst_p,
                custom_profit=cust_p,
                cumulative_cash_flow=cum_cf,
            )
        )
    return points
