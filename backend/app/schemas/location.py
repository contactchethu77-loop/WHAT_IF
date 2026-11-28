from enum import Enum
from typing import Literal
from pydantic import BaseModel, Field, field_validator


class CompetitorClassification(str, Enum):
    PROPOSED = "proposed_location"
    DIRECT = "direct_competitor"
    INDIRECT = "indirect_competitor"
    RELATED = "related_business"
    SUPPLIER = "supplier_distributor"


class LocationInput(BaseModel):
    country: str = Field(..., min_length=2, max_length=100)
    state: str = Field("", max_length=100)
    city: str = Field(..., min_length=1, max_length=100)
    locality: str = Field("", max_length=150)
    address: str = Field("", max_length=250)
    pin_code: str = Field("", max_length=24)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    label: str | None = None


class GeocodeRequest(BaseModel):
    country: str = ""
    state: str = ""
    city: str = ""
    locality: str = ""
    address: str = ""
    pin_code: str = ""
    query: str = ""
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    mode: Literal["forward", "reverse", "pin_lookup"] = "forward"


class GeocodeCandidate(BaseModel):
    lat: float
    lng: float
    formatted_address: str
    country: str = ""
    state: str = ""
    city: str = ""
    locality: str = ""
    pin_code: str = ""
    confidence: str = "PLACE"
    boundingbox: list[float] | None = None
    post_office: str = ""


class GeocodeResult(BaseModel):
    lat: float
    lng: float
    formatted_address: str
    country: str = ""
    state: str = ""
    city: str = ""
    locality: str = ""
    pin_code: str = ""
    provider: str
    confidence: str
    cached: bool = False
    provenance: str = "verified_external"
    warning: str | None = None
    candidates: list[GeocodeCandidate] = Field(default_factory=list)
    boundingbox: list[float] | None = None
    post_office: str = ""


class CategoryMappingResult(BaseModel):
    normalized_key: str
    business_type: str
    direct_categories: list[str]
    indirect_categories: list[str]
    complementary_categories: list[str]
    supplier_categories: list[str]
    search_keywords: list[str]


class DiscoveredBusiness(BaseModel):
    provider_id: str
    provider: str
    name: str
    category: str
    classification: CompetitorClassification
    address: str
    lat: float
    lng: float
    distance_m: float
    rating: float | None = None
    review_count: int | None = None
    opening_hours: str | None = None
    website: str | None = None
    phone: str | None = None
    business_status: str | None = None
    photos: list[str] = Field(default_factory=list)
    public_price_note: str | None = None
    unavailable_fields: list[str] = Field(
        default_factory=lambda: [
            "competitor_revenue",
            "competitor_profit",
            "actual_sales_volume",
            "market_share",
            "customer_counts",
            "unverified_product_prices",
        ]
    )


class NearbyBusinessesRequest(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    business_type: str = Field(..., min_length=2)
    business_description: str = ""
    radius_m: int = Field(default=3000, ge=250, le=15000)
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=5, le=200)
    include_suppliers: bool = True

    @field_validator("radius_m")
    @classmethod
    def check_radius(cls, v: int) -> int:
        return max(250, min(15000, v))


class NearbyBusinessesResponse(BaseModel):
    center_lat: float
    center_lng: float
    radius_m: int
    business_type: str
    category_mapping: CategoryMappingResult
    total_discovered: int
    page: int
    page_size: int
    has_more: bool
    provider: str
    retrieved_at_utc: str
    cached: bool
    query_status: str = "live"
    openstreetmap_attribution: str = "© OpenStreetMap contributors (ODbL)"
    coverage_disclaimer: str
    businesses: list[DiscoveredBusiness]


class CompetitorSearchRequest(NearbyBusinessesRequest):
    classifications: list[CompetitorClassification] | None = None
    min_rating: float | None = Field(default=None, ge=0, le=5)
    max_distance_m: int | None = Field(default=None, ge=100, le=15000)
    category_filter: str | None = None


class CompetitorSearchResponse(BaseModel):
    total_matching: int
    direct_count: int
    indirect_count: int
    related_count: int
    supplier_count: int
    provider: str
    retrieved_at_utc: str
    query_status: str = "live"
    openstreetmap_attribution: str = "© OpenStreetMap contributors (ODbL)"
    coverage_disclaimer: str
    category_mapping: CategoryMappingResult
    businesses: list[DiscoveredBusiness]


class CategoryExtensionRequest(BaseModel):
    key: str = Field(..., min_length=2, max_length=60)
    label: str = Field(..., min_length=2, max_length=100)
    keywords: list[str] = Field(..., min_length=1)
    direct_labels: list[str] = Field(default_factory=list)
    indirect_labels: list[str] = Field(default_factory=list)
    osm_direct: list[tuple[str, str]] = Field(default_factory=list)
    osm_indirect: list[tuple[str, str]] = Field(default_factory=list)
    osm_related: list[tuple[str, str]] = Field(default_factory=list)


class ClusterSummary(BaseModel):
    cluster_id: int
    center_lat: float
    center_lng: float
    business_count: int
    direct_count: int
    indirect_count: int
    concentration_level: Literal["High", "Moderate", "Low"]
    dominant_category: str


class DistanceBandStat(BaseModel):
    band_label: str
    min_m: int
    max_m: int
    total: int
    direct: int
    indirect: int
    related: int


class CategoryDistributionStat(BaseModel):
    category: str
    count: int
    share_pct: float


class MarketAnalysisRequest(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    business_type: str
    business_description: str = ""
    locality: str = ""
    city: str = ""
    radius_m: int = Field(default=3000, ge=250, le=15000)
    pov: Literal["new_business", "existing_business"] = "new_business"
    businesses: list[DiscoveredBusiness] | None = None


class MarketAnalysisResponse(BaseModel):
    business_type: str
    locality_label: str
    radius_m: int
    area_km2: float
    direct_competitors_count: int
    indirect_competitors_count: int
    related_businesses_count: int
    suppliers_count: int
    total_discovered: int
    density_per_km2: float
    direct_density_per_km2: float
    nearest_direct_competitor_m: float | None = None
    nearest_indirect_competitor_m: float | None = None
    saturation_status: Literal["High Competition", "Moderate Competition", "Low Observed Density"]
    accessibility_score: float
    complementary_anchor_score: float
    location_suitability_score: float
    estimated_monthly_rent_benchmark: float
    rent_benchmark_note: str
    distance_distribution: list[DistanceBandStat]
    category_distribution: list[CategoryDistributionStat]
    clusters: list[ClusterSummary]
    high_concentration_zones: list[str]
    low_concentration_zones: list[str]
    underserved_signals: list[str]
    complementary_opportunities: list[str]
    differentiation_opportunities: list[str]
    data_limitations: list[str]
    assumptions: list[str]
    retrieved_at_utc: str
    provider: str
    openstreetmap_attribution: str = "© OpenStreetMap contributors (ODbL)"
    query_status: str = "live"


class LocationCompareCandidate(BaseModel):
    label: str
    location: LocationInput


class LocationCompareRequest(BaseModel):
    business_type: str
    business_description: str = ""
    radius_m: int = Field(default=3000, ge=250, le=15000)
    candidates: list[LocationCompareCandidate] = Field(..., min_length=2, max_length=5)


class RankedLocationSummary(BaseModel):
    rank: int
    label: str
    formatted_address: str
    lat: float
    lng: float
    direct_competitors: int
    indirect_competitors: int
    related_businesses: int
    density_per_km2: float
    accessibility_score: float
    complementary_score: float
    estimated_monthly_rent_benchmark: float
    target_customer_proximity_score: float
    suitability_score: float
    strengths: list[str]
    risks: list[str]
    data_provider: str


class LocationCompareResponse(BaseModel):
    business_type: str
    radius_m: int
    ranking_model_explanation: str
    ranked_locations: list[RankedLocationSummary]
    limitations_and_assumptions: list[str]


class CompetitorDetailsRequest(BaseModel):
    provider_id: str
    provider: str = "osm"
    cached_record: DiscoveredBusiness | None = None


class CompetitorDetailsResponse(BaseModel):
    business: DiscoveredBusiness
    data_source_note: str
    unavailable_metrics_notice: str


class LocationRiskRequest(BaseModel):
    pov: Literal["new_business", "existing_business"] = "new_business"
    market_analysis: MarketAnalysisResponse
    financial_stress_score: float = Field(default=42.0, ge=0, le=100)
    operational_stress_score: float = Field(default=38.0, ge=0, le=100)
    product_stress_score: float = Field(default=35.0, ge=0, le=100)


class LocationRiskIndicator(BaseModel):
    indicator: str
    raw_value: str
    normalized_score: float
    weight_pct: float
    weighted_contribution: float
    rationale: str


class LocationRiskResponse(BaseModel):
    location_competition_risk_score: float
    location_share_of_total_risk_pct: float
    combined_overall_risk_score: float
    risk_category: str
    double_counting_guardrail: str
    indicators: list[LocationRiskIndicator]
    recommendations: list[str]


class LocationAIInsightsRequest(BaseModel):
    pov: Literal["new_business", "existing_business"] = "new_business"
    business_name_or_idea: str = ""
    business_type: str
    business_description: str = ""
    locality: str
    lat: float
    lng: float
    radius_m: int
    provider: str
    retrieved_at_utc: str
    discovered_competitors: list[DiscoveredBusiness]
    market_analysis: MarketAnalysisResponse
    other_locations_count: int = 0


class LocationAIInsightsResponse(BaseModel):
    engine_mode: str
    grounding_notice: str
    area_competitiveness: str
    closest_direct_competitors: list[str]
    indirect_competitors_summary: list[str]
    products_services_observed: list[str]
    differentiation_opportunities: list[str]
    location_risks: list[str]
    business_improvements: list[str]
    worth_comparing_other_location: str
    explicit_assumptions: list[str]
