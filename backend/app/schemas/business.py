from typing import Any, Literal
from pydantic import BaseModel, Field
from app.schemas.location import LocationInput, MarketAnalysisResponse, LocationAIInsightsResponse
from app.schemas.provenance import ProvenanceSummary, TrackedValue


class ProductItemInput(BaseModel):
    name: str
    unit_cost: float | None = Field(default=None, ge=0)
    selling_price: float | None = Field(default=None, ge=0)
    estimated_monthly_units: int | None = Field(default=None, ge=0)
    initial_investment: float | None = Field(default=None, ge=0)
    category: str = ""
    target_customer_segment: str = ""
    demand_type: Literal[
        "auto", "essential_repeat", "daily_habit", "discretionary", "seasonal_impulse", "b2b_contract"
    ] = "auto"
    differentiation_note: str = ""


class HistoricalRowInput(BaseModel):
    month: str = ""
    revenue: float | None = None
    expenses: float | None = None
    product_name: str | None = None
    units_sold: float | None = None
    inventory_units: float | None = None
    branch: str | None = None


class NewBusinessInput(BaseModel):
    pov: Literal["new_business"] = "new_business"
    business_idea: str = Field(..., min_length=2)
    business_domain: str = ""
    venture_type: Literal["local_business", "startup", "hybrid_venture"] = "local_business"
    offering_type: Literal["product", "service", "both"] = "both"
    primary_product_or_service: str = ""
    target_audience: str = ""
    operating_channel: Literal["offline_physical", "online_delivery", "omnichannel"] = "omnichannel"
    planned_team_size: int | None = Field(default=None, ge=1, le=500)
    target_monthly_rent: float | None = Field(default=None, ge=0)
    launch_timeline: str = "3-6 months"
    location: LocationInput
    available_investment: float = Field(..., gt=0)
    business_model: str = Field(..., min_length=2)
    expected_monthly_profit: float = Field(..., ge=0)
    products: list[ProductItemInput] = Field(default_factory=list)
    follow_up_answers: dict[str, Any] = Field(default_factory=dict)
    uploaded_rows: list[dict[str, Any]] = Field(default_factory=list)
    radius_m: int = Field(default=3000, ge=250, le=15000)


class ExistingBusinessInput(BaseModel):
    pov: Literal["existing_business"] = "existing_business"
    business_type: str = Field(..., min_length=2)
    location: LocationInput
    monthly_revenue: float = Field(..., ge=0)
    monthly_expenses: float = Field(..., ge=0)
    main_challenge: str = Field(..., min_length=2)
    desired_improvement: str = Field(..., min_length=2)
    products: list[ProductItemInput] = Field(default_factory=list)
    follow_up_answers: dict[str, Any] = Field(default_factory=dict)
    uploaded_rows: list[dict[str, Any]] = Field(default_factory=list)
    radius_m: int = Field(default=3000, ge=250, le=25000)


class MissingDataResolution(BaseModel):
    field_name: str
    resolution_strategy: Literal[
        "retrieved_external",
        "calculated_from_inputs",
        "industry_benchmark",
        "ask_user_followup",
        "marked_unavailable",
    ]
    resolved_value: Any = None
    provenance_label: str
    explanation: str


class FollowUpQuestion(BaseModel):
    field_key: str
    question: str
    input_type: Literal["number", "text", "select"] = "number"
    options: list[str] = Field(default_factory=list)
    why_needed: str
    suggested_benchmark: str | None = None


class ValidationFollowUpRequest(BaseModel):
    pov: Literal["new_business", "existing_business"]
    payload: dict[str, Any]


class ValidationFollowUpResponse(BaseModel):
    is_valid: bool
    validation_warnings: list[str] = Field(default_factory=list)
    resolutions: list[MissingDataResolution] = Field(default_factory=list)
    follow_up_questions: list[FollowUpQuestion] = Field(default_factory=list)
    need_user_input: bool = False


class WhatIfLevers(BaseModel):
    sales_change_pct: float = Field(default=0.0, ge=-80, le=200)
    price_change_pct: float = Field(default=0.0, ge=-60, le=150)
    raw_material_change_pct: float = Field(default=0.0, ge=-60, le=200)
    rent_change_pct: float = Field(default=0.0, ge=-50, le=200)
    salary_change_pct: float = Field(default=0.0, ge=-50, le=150)
    marketing_change_pct: float = Field(default=0.0, ge=-80, le=300)
    demand_change_pct: float = Field(default=0.0, ge=-75, le=200)
    supplier_delay_days: int = Field(default=0, ge=0, le=90)
    new_product_launch: bool = False
    new_branch_expansion: bool = False
    increased_production_pct: float = Field(default=0.0, ge=0, le=150)
    additional_investment: float = Field(default=0.0, ge=0)
    # Coffee shop specific simulation levers
    customer_retention_change_pct: float = Field(default=0.0, ge=-50, le=100)
    product_wastage_change_pct: float = Field(default=0.0, ge=-80, le=150)
    delivery_commission_pct: float = Field(default=0.0, ge=-20, le=30)
    operating_hours_change: int = Field(default=0, ge=-8, le=10)


class ScenarioFinancials(BaseModel):
    scenario_name: Literal["Baseline", "Best-Case", "Expected-Case", "Worst-Case", "Custom WhatIf"]
    monthly_revenue: float
    monthly_expenses: float
    monthly_profit: float
    profit_margin_pct: float
    break_even_revenue: float
    break_even_months: float | None = None
    roi_annual_pct: float
    monthly_cash_flow: float
    risk_score_pct: float
    risk_category: str


class SensitivityDriver(BaseModel):
    lever: str
    impact_on_monthly_profit: float
    elasticity_note: str


class ForecastPoint(BaseModel):
    month_label: str
    baseline_revenue: float
    baseline_expenses: float
    baseline_profit: float
    expected_profit: float
    best_profit: float
    worst_profit: float
    custom_profit: float
    cumulative_cash_flow: float


class ProductComparisonItem(BaseModel):
    rank: int
    name: str
    investment_required: float
    estimated_monthly_revenue: float
    profit_margin_pct: float
    estimated_monthly_demand_units: int
    break_even_units: int
    product_risk_score: float
    recommendation: str


class CompetitorImpactAssessment(BaseModel):
    existing_similar_businesses_count: int
    direct_within_500m: int
    direct_within_1500m: int
    indirect_within_radius: int
    closest_competitors_named: list[str]
    impact_severity: Literal["Low", "Moderate", "High", "Severe"]
    estimated_customer_capture_headwind_pct: float
    estimated_pricing_pressure_pct: float
    estimated_marketing_cac_lift_pct: float
    revenue_without_rivalry_estimate: float
    revenue_after_rivalry_impact: float
    break_even_delay_months: float
    impact_explanation: list[str]
    provenance_note: str


class ProductDemandResearchItem(BaseModel):
    product_name: str
    product_category: str
    target_customer_segment: str
    demand_score: float
    demand_outlook: Literal[
        "Strong Demand",
        "Moderate Demand",
        "Niche / Selective",
        "Constrained / High Competition",
    ]
    demand_pattern: str
    local_product_competitors_count: int
    local_anchor_fit_score: float
    price_competitiveness_note: str
    seasonality_volatility_note: str
    product_demand_multiplier: float
    estimated_monthly_units: int
    estimated_monthly_revenue: float
    profit_margin_pct: float
    break_even_units: int
    key_demand_drivers: list[str]
    recommended_strategy: str


class RiskFactorScore(BaseModel):
    dimension: str
    category: Literal["pov_core", "map_location_competition", "financial_operational"]
    raw_indicator: str
    normalized_score: float
    weight_pct: float
    weighted_points: float
    mitigation_action: str


class RiskWorkflowStep(BaseModel):
    step_number: int
    step_name: str
    summary: str


class RiskAssessmentSummary(BaseModel):
    business_risk_score_pct: float
    risk_category: Literal["Very Low", "Low", "Moderate", "High", "Very High"]
    location_and_competition_contribution_pct: float
    core_and_financial_contribution_pct: float
    disclaimer: str
    workflow_steps: list[RiskWorkflowStep]
    factor_breakdown: list[RiskFactorScore]
    top_risk_contributors: list[str]
    risk_reduction_recommendations: list[str]
    scenario_risk_scores: dict[str, float]


class BusinessAdvisorOutput(BaseModel):
    engine_mode: str
    grounding_notice: str
    business_idea_or_health_recommendations: list[str]
    product_launch_or_sku_recommendations: list[str]
    location_suitability_explanation: str
    market_opportunity_explanation: str
    financial_analysis_explanation: str
    business_improvement_suggestions: list[str]
    risk_explanations: list[str]
    risk_reduction_strategies: list[str]
    scenario_interpretations: list[str]
    business_roadmap: list[str]
    final_decision_explanation: str


class DecisionDimensionScore(BaseModel):
    dimension: str
    score: float
    status: Literal["Strong", "Moderate", "Weak"]
    detail: str


class MLForecastPoint(BaseModel):
    month_label: str
    predicted_revenue: float
    revenue_lower_95: float
    revenue_upper_95: float
    predicted_expenses: float
    predicted_profit: float
    demand_index: float
    break_even_probability_pct: float


class MLPredictionOutput(BaseModel):
    model_name: str
    model_version: str
    is_historical_trained: bool
    data_source_label: str
    training_sample_count: int
    r2_score: float
    mae: float
    rmse: float
    points: list[MLForecastPoint]
    key_drivers: list[str]
    ai_interpretation: str


class MLForecastEndpointRequest(BaseModel):
    business_type: str
    monthly_revenue: float
    monthly_expenses: float
    break_even_revenue: float | None = None
    pov: str = "new_business"
    uploaded_rows: list[dict[str, Any]] = Field(default_factory=list)


class FinalDecisionOutput(BaseModel):
    verdict: Literal["PROCEED", "PROCEED WITH CAUTION", "RECONSIDER", "IMPROVE BEFORE LAUNCHING"]
    overall_readiness_score: float
    reasons: list[str]
    suggested_actions: list[str]
    dimension_scores: list[DecisionDimensionScore]


class FullAnalysisRequest(BaseModel):
    pov: Literal["new_business", "existing_business"]
    new_business: NewBusinessInput | None = None
    existing_business: ExistingBusinessInput | None = None
    whatif_levers: WhatIfLevers = Field(default_factory=WhatIfLevers)
    persist_to_db: bool = False


class FullAnalysisResponse(BaseModel):
    analysis_id: str
    pov: Literal["new_business", "existing_business"]
    business_title: str
    location_label: str
    lat: float
    lng: float
    radius_m: int
    provenance_summary: ProvenanceSummary
    tracked_metrics: list[TrackedValue]
    pov_modules: dict[str, list[str]]
    financial_overview: dict[str, Any]
    product_comparison: list[ProductComparisonItem]
    competitor_impact: CompetitorImpactAssessment | None = None
    product_demand_research: list[ProductDemandResearchItem] = Field(default_factory=list)
    forecasts: list[ForecastPoint]
    scenarios: list[ScenarioFinancials]
    sensitivity_drivers: list[SensitivityDriver]
    market_analysis: MarketAnalysisResponse
    discovered_businesses: list[dict[str, Any]]
    location_ai_insights: LocationAIInsightsResponse
    risk_assessment: RiskAssessmentSummary
    gemini_advisor: BusinessAdvisorOutput
    final_decision: FinalDecisionOutput
    ml_predictions: MLPredictionOutput | None = None
    persisted_to_database: bool
    persistence_note: str
    active_dataset_info: dict[str, Any] | None = None
    customer_demand_analytics: dict[str, Any] | None = None
    tumakuru_boundary_verified: bool = True
    city_corporation_notice: str = "Verified Tumakuru City Municipal Corporation Urban Boundary (Wards 1–35)"
