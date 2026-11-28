export type BusinessPOV = 'new_business' | 'existing_business';

export type DataProvenance =
  | 'user_provided'
  | 'verified_external'
  | 'industry_benchmark'
  | 'system_estimate'
  | 'assumption_unavailable';

export type CompetitorClassification =
  | 'proposed_location'
  | 'direct_competitor'
  | 'indirect_competitor'
  | 'related_business'
  | 'supplier_distributor';

export interface LocationInput {
  country: string;
  state: string;
  city: string;
  locality: string;
  address: string;
  pin_code: string;
  lat: number | null;
  lng: number | null;
  label?: string;
}

export type ProductDemandType =
  | 'auto'
  | 'essential_repeat'
  | 'daily_habit'
  | 'discretionary'
  | 'seasonal_impulse'
  | 'b2b_contract';

export type VentureType = 'local_business' | 'startup' | 'hybrid_venture';
export type OperatingChannel = 'offline_physical' | 'online_delivery' | 'omnichannel';

export interface ProductItemInput {
  name: string;
  unit_cost: number | null;
  selling_price: number | null;
  estimated_monthly_units: number | null;
  initial_investment: number | null;
  category?: string;
  target_customer_segment?: string;
  demand_type?: ProductDemandType;
  differentiation_note?: string;
}

export interface NewBusinessInput {
  pov: 'new_business';
  business_idea: string;
  business_domain?: string;
  venture_type?: VentureType;
  offering_type: 'product' | 'service' | 'both';
  primary_product_or_service?: string;
  target_audience?: string;
  operating_channel?: OperatingChannel;
  planned_team_size?: number | null;
  target_monthly_rent?: number | null;
  launch_timeline?: string;
  location: LocationInput;
  available_investment: number;
  business_model: string;
  expected_monthly_profit: number;
  products: ProductItemInput[];
  follow_up_answers: Record<string, unknown>;
  uploaded_rows: Record<string, unknown>[];
  radius_m: number;
}

export interface ExistingBusinessInput {
  pov: 'existing_business';
  business_type: string;
  location: LocationInput;
  monthly_revenue: number;
  monthly_expenses: number;
  main_challenge: string;
  desired_improvement: string;
  products: ProductItemInput[];
  follow_up_answers: Record<string, unknown>;
  uploaded_rows: Record<string, unknown>[];
  radius_m: number;
}

export interface GeocodeCandidate {
  lat: number;
  lng: number;
  formatted_address: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  pin_code: string;
  confidence: string;
  boundingbox?: number[] | null;
  post_office?: string;
}

export interface GeocodeResult {
  lat: number;
  lng: number;
  formatted_address: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  pin_code: string;
  provider: string;
  confidence: string;
  cached: boolean;
  provenance: string;
  warning?: string | null;
  candidates?: GeocodeCandidate[];
  boundingbox?: number[] | null;
  post_office?: string;
}

export interface CategoryMappingResult {
  normalized_key: string;
  business_type: string;
  direct_categories: string[];
  indirect_categories: string[];
  complementary_categories: string[];
  supplier_categories: string[];
  search_keywords: string[];
}

export interface DiscoveredBusiness {
  provider_id: string;
  provider: string;
  name: string;
  category: string;
  classification: CompetitorClassification;
  address: string;
  lat: number;
  lng: number;
  distance_m: number;
  rating: number | null;
  review_count: number | null;
  opening_hours: string | null;
  website: string | null;
  phone: string | null;
  business_status: string | null;
  photos: string[];
  public_price_note: string | null;
  unavailable_fields: string[];
}

export interface NearbyBusinessesResponse {
  center_lat: number;
  center_lng: number;
  radius_m: number;
  business_type: string;
  category_mapping: CategoryMappingResult;
  total_discovered: number;
  page: number;
  page_size: number;
  has_more: boolean;
  provider: string;
  retrieved_at_utc: string;
  cached: boolean;
  query_status?: string;
  openstreetmap_attribution?: string;
  coverage_disclaimer: string;
  businesses: DiscoveredBusiness[];
}

export interface MarketAnalysisResponse {
  business_type: string;
  locality_label: string;
  radius_m: number;
  area_km2: number;
  direct_competitors_count: number;
  indirect_competitors_count: number;
  related_businesses_count: number;
  suppliers_count: number;
  total_discovered: number;
  density_per_km2: number;
  direct_density_per_km2: number;
  nearest_direct_competitor_m: number | null;
  nearest_indirect_competitor_m: number | null;
  saturation_status: 'High Competition' | 'Moderate Competition' | 'Low Observed Density';
  accessibility_score: number;
  complementary_anchor_score: number;
  location_suitability_score: number;
  estimated_monthly_rent_benchmark: number;
  rent_benchmark_note: string;
  distance_distribution: {
    band_label: string;
    min_m: number;
    max_m: number;
    total: number;
    direct: number;
    indirect: number;
    related: number;
  }[];
  category_distribution: {
    category: string;
    count: number;
    share_pct: number;
  }[];
  clusters: {
    cluster_id: number;
    center_lat: number;
    center_lng: number;
    business_count: number;
    direct_count: number;
    indirect_count: number;
    concentration_level: 'High' | 'Moderate' | 'Low';
    dominant_category: string;
  }[];
  high_concentration_zones: string[];
  low_concentration_zones: string[];
  underserved_signals: string[];
  complementary_opportunities: string[];
  differentiation_opportunities: string[];
  data_limitations: string[];
  assumptions: string[];
  retrieved_at_utc: string;
  provider: string;
  openstreetmap_attribution?: string;
  query_status?: string;
}

export interface LocationCompareResponse {
  business_type: string;
  radius_m: number;
  ranking_model_explanation: string;
  ranked_locations: {
    rank: number;
    label: string;
    formatted_address: string;
    lat: number;
    lng: number;
    direct_competitors: number;
    indirect_competitors: number;
    related_businesses: number;
    density_per_km2: number;
    accessibility_score: number;
    complementary_score: number;
    estimated_monthly_rent_benchmark: number;
    target_customer_proximity_score: number;
    suitability_score: number;
    strengths: string[];
    risks: string[];
    data_provider: string;
  }[];
  limitations_and_assumptions: string[];
}

export interface LocationAIInsightsResponse {
  engine_mode: string;
  grounding_notice: string;
  area_competitiveness: string;
  closest_direct_competitors: string[];
  indirect_competitors_summary: string[];
  products_services_observed: string[];
  differentiation_opportunities: string[];
  location_risks: string[];
  business_improvements: string[];
  worth_comparing_other_location: string;
  explicit_assumptions: string[];
}

export interface LocationRiskResponse {
  location_competition_risk_score: number;
  location_share_of_total_risk_pct: number;
  combined_overall_risk_score: number;
  risk_category: string;
  double_counting_guardrail: string;
  indicators: {
    indicator: string;
    raw_value: string;
    normalized_score: number;
    weight_pct: number;
    weighted_contribution: number;
    rationale: string;
  }[];
  recommendations: string[];
}

export interface WhatIfLevers {
  sales_change_pct: number;
  price_change_pct: number;
  raw_material_change_pct: number;
  rent_change_pct: number;
  salary_change_pct: number;
  marketing_change_pct: number;
  demand_change_pct: number;
  supplier_delay_days: number;
  new_product_launch: boolean;
  new_branch_expansion: boolean;
  increased_production_pct: number;
  additional_investment: number;
  customer_retention_change_pct?: number;
  product_wastage_change_pct?: number;
  delivery_commission_pct?: number;
  operating_hours_change?: number;
}

export interface ScenarioFinancials {
  scenario_name: 'Baseline' | 'Best-Case' | 'Expected-Case' | 'Worst-Case' | 'Custom WhatIf';
  monthly_revenue: number;
  monthly_expenses: number;
  monthly_profit: number;
  profit_margin_pct: number;
  break_even_revenue: number;
  break_even_months: number | null;
  roi_annual_pct: number;
  monthly_cash_flow: number;
  risk_score_pct: number;
  risk_category: string;
}

export interface ValidationFollowUpResponse {
  is_valid: boolean;
  validation_warnings: string[];
  resolutions: {
    field_name: string;
    resolution_strategy: string;
    resolved_value: unknown;
    provenance_label: string;
    explanation: string;
  }[];
  follow_up_questions: {
    field_key: string;
    question: string;
    input_type: 'number' | 'text' | 'select';
    options: string[];
    why_needed: string;
    suggested_benchmark?: string | null;
  }[];
  need_user_input: boolean;
}

export interface CompetitorImpactAssessment {
  existing_similar_businesses_count: number;
  direct_within_500m: number;
  direct_within_1500m: number;
  indirect_within_radius: number;
  closest_competitors_named: string[];
  impact_severity: 'Low' | 'Moderate' | 'High' | 'Severe';
  estimated_customer_capture_headwind_pct: number;
  estimated_pricing_pressure_pct: number;
  estimated_marketing_cac_lift_pct: number;
  revenue_without_rivalry_estimate: number;
  revenue_after_rivalry_impact: number;
  break_even_delay_months: number;
  impact_explanation: string[];
  provenance_note: string;
}

export interface ProductDemandResearchItem {
  product_name: string;
  product_category: string;
  target_customer_segment: string;
  demand_score: number;
  demand_outlook: 'Strong Demand' | 'Moderate Demand' | 'Niche / Selective' | 'Constrained / High Competition';
  demand_pattern: string;
  local_product_competitors_count: number;
  local_anchor_fit_score: number;
  price_competitiveness_note: string;
  seasonality_volatility_note: string;
  product_demand_multiplier: number;
  estimated_monthly_units: number;
  estimated_monthly_revenue: number;
  profit_margin_pct: number;
  break_even_units: number;
  key_demand_drivers: string[];
  recommended_strategy: string;
}

export interface MLForecastPoint {
  month_label: string;
  predicted_revenue: number;
  revenue_lower_95: number;
  revenue_upper_95: number;
  predicted_expenses: number;
  predicted_profit: number;
  demand_index: number;
  break_even_probability_pct: number;
}

export interface MLPredictionOutput {
  model_name: string;
  model_version: string;
  is_historical_trained: boolean;
  data_source_label: string;
  training_sample_count: number;
  r2_score: number;
  mae: number;
  rmse: number;
  points: MLForecastPoint[];
  key_drivers: string[];
  ai_interpretation: string;
}

export interface FullAnalysisResponse {
  analysis_id: string;
  pov: BusinessPOV;
  business_title: string;
  location_label: string;
  lat: number;
  lng: number;
  radius_m: number;
  provenance_summary: {
    user_provided_count: number;
    verified_external_count: number;
    industry_benchmark_count: number;
    system_estimate_count: number;
    unavailable_or_assumed_count: number;
    disclosures: string[];
  };
  tracked_metrics: {
    label: string;
    value: unknown;
    unit?: string | null;
    provenance: DataProvenance;
    source: string;
    note?: string | null;
    is_available: boolean;
  }[];
  pov_modules: Record<string, string[]>;
  financial_overview: Record<string, number | null>;
  product_comparison: {
    rank: number;
    name: string;
    investment_required: number;
    estimated_monthly_revenue: number;
    profit_margin_pct: number;
    estimated_monthly_demand_units: number;
    break_even_units: number;
    product_risk_score: number;
    recommendation: string;
  }[];
  competitor_impact?: CompetitorImpactAssessment | null;
  product_demand_research?: ProductDemandResearchItem[];
  forecasts: {
    month_label: string;
    baseline_revenue: number;
    baseline_expenses: number;
    baseline_profit: number;
    expected_profit: number;
    best_profit: number;
    worst_profit: number;
    custom_profit: number;
    cumulative_cash_flow: number;
  }[];
  scenarios: ScenarioFinancials[];
  sensitivity_drivers: {
    lever: string;
    impact_on_monthly_profit: number;
    elasticity_note: string;
  }[];
  market_analysis: MarketAnalysisResponse;
  discovered_businesses: DiscoveredBusiness[];
  location_ai_insights: LocationAIInsightsResponse;
  risk_assessment: {
    business_risk_score_pct: number;
    risk_category: 'Very Low' | 'Low' | 'Moderate' | 'High' | 'Very High';
    location_and_competition_contribution_pct: number;
    core_and_financial_contribution_pct: number;
    disclaimer: string;
    workflow_steps: { step_number: number; step_name: string; summary: string }[];
    factor_breakdown: {
      dimension: string;
      category: string;
      raw_indicator: string;
      normalized_score: number;
      weight_pct: number;
      weighted_points: number;
      mitigation_action: string;
    }[];
    top_risk_contributors: string[];
    risk_reduction_recommendations: string[];
    scenario_risk_scores: Record<string, number>;
  };
  gemini_advisor: {
    engine_mode: string;
    grounding_notice: string;
    business_idea_or_health_recommendations: string[];
    product_launch_or_sku_recommendations: string[];
    location_suitability_explanation: string;
    market_opportunity_explanation: string;
    financial_analysis_explanation: string;
    business_improvement_suggestions: string[];
    risk_explanations: string[];
    risk_reduction_strategies: string[];
    scenario_interpretations: string[];
    business_roadmap: string[];
    final_decision_explanation: string;
  };
  final_decision: {
    verdict: 'PROCEED' | 'PROCEED WITH CAUTION' | 'RECONSIDER' | 'IMPROVE BEFORE LAUNCHING';
    overall_readiness_score: number;
    reasons: string[];
    suggested_actions: string[];
    dimension_scores: { dimension: string; score: number; status: 'Strong' | 'Moderate' | 'Weak'; detail: string }[];
  };
  ml_predictions?: MLPredictionOutput;
  persisted_to_database: boolean;
  persistence_note: string;
  active_dataset_info?: {
    active_version_id: string;
    last_updated: string;
    filename: string;
    customer_survey_count: number;
    competitor_survey_count: number;
    menu_items_count: number;
    monthly_actuals_count: number;
    has_supervised_actuals: boolean;
    ml_model_name: string;
    model_training_status: string;
    prediction_data_source: string;
  };
  customer_demand_analytics?: {
    respondent_count: number;
    overall_interest_score: number;
    preferred_products: Record<string, number>;
    top_product: string;
    spending_stats: { mean: number; median: number; min: number; max: number; std: number };
    visit_frequency: { mean_per_week: number; heavy_users_pct: number };
    time_slots: Record<string, number>;
    channels: Record<string, number>;
    segments: Record<string, number>;
    importance: { ambience: number; wifi_work: number; quick_service: number };
  };
  tumakuru_boundary_verified?: boolean;
  city_corporation_notice?: string;
}

export interface SupermarketProductMetric {
  product_name: string;
  purchase_price: number;
  selling_price: number;
  quantity_sold: number;
  profit_per_unit: number;
  total_product_profit: number;
  profit_margin_pct: number;
  total_revenue: number;
  total_cost: number;
  sales_rank?: number;
  sales_share_pct?: number;
  movement_status?: 'Fast-Moving' | 'Moderate-Moving' | 'Slow-Moving';
}

export interface SupermarketRecommendation {
  category: string;
  icon: string;
  title: string;
  recommendation: string;
}

export interface SupermarketAnalysisResponse {
  success: boolean;
  filename: string;
  error?: string;
  summary: {
    total_products: number;
    total_units_sold: number;
    total_revenue: number;
    total_cost: number;
    total_profit: number;
    overall_profit_margin_pct: number;
    average_profit_per_product: number;
    fast_moving_count: number;
    slow_moving_count: number;
    has_dates: boolean;
    min_date: string | null;
    max_date: string | null;
    filtered_start_date: string | null;
    filtered_end_date: string | null;
  };
  factor_1_profitability: {
    highest_profit_product: SupermarketProductMetric | null;
    lowest_profit_product: SupermarketProductMetric | null;
    product_profit_table: SupermarketProductMetric[];
    chart_data: {
      product_name: string;
      total_profit: number;
      profit_per_unit: number;
      margin_pct: number;
    }[];
  };
  factor_2_sales_performance: {
    best_selling_product: SupermarketProductMetric | null;
    worst_selling_product: SupermarketProductMetric | null;
    product_ranking_table: SupermarketProductMetric[];
    chart_data: {
      product_name: string;
      quantity_sold: number;
      sales_share_pct: number;
      movement_status: string;
    }[];
  };
  recommendations: SupermarketRecommendation[];
}

