from fastapi import APIRouter, HTTPException
from app.schemas.location import (
    CategoryExtensionRequest,
    CategoryMappingResult,
    CompetitorClassification,
    CompetitorDetailsRequest,
    CompetitorDetailsResponse,
    CompetitorSearchRequest,
    CompetitorSearchResponse,
    GeocodeRequest,
    GeocodeResult,
    LocationAIInsightsRequest,
    LocationAIInsightsResponse,
    LocationCompareRequest,
    LocationCompareResponse,
    LocationRiskRequest,
    LocationRiskResponse,
    MarketAnalysisRequest,
    MarketAnalysisResponse,
    NearbyBusinessesRequest,
    NearbyBusinessesResponse,
)
from app.services.category_mapper import (
    list_category_configs,
    map_business_categories,
    register_custom_category,
)
from app.services.discovery_service import discover_nearby_businesses
from app.services.gemini_advisor import generate_location_ai_insights
from app.services.geocoding_service import geocode_location
from app.services.market_opportunity import analyze_location_market, compare_candidate_locations
from app.services.risk_engine import evaluate_location_risk_only

router = APIRouter(prefix="/api/location", tags=["Location & Competitor Intelligence"])


@router.get("/categories")
async def get_all_categories() -> dict:
    return {"categories": list_category_configs()}


@router.post("/categories")
async def add_custom_category(req: CategoryExtensionRequest) -> dict:
    entry = register_custom_category(
        key=req.key,
        label=req.label,
        keywords=req.keywords,
        direct_labels=req.direct_labels,
        indirect_labels=req.indirect_labels,
        osm_direct=req.osm_direct,
        osm_indirect=req.osm_indirect,
        osm_related=req.osm_related or None,
    )
    return {"status": "registered", "key": req.key.strip().lower().replace(" ", "_"), "config": entry}


@router.get("/category-mapping", response_model=CategoryMappingResult)
async def get_category_mapping(business_type: str, description: str = "") -> CategoryMappingResult:
    return map_business_categories(business_type, description)


@router.post("/geocode", response_model=GeocodeResult)
async def endpoint_geocode(req: GeocodeRequest) -> GeocodeResult:
    return await geocode_location(req)


@router.post("/nearby-businesses", response_model=NearbyBusinessesResponse)
async def endpoint_nearby_businesses(req: NearbyBusinessesRequest) -> NearbyBusinessesResponse:
    return await discover_nearby_businesses(req)


@router.post("/competitor-search", response_model=CompetitorSearchResponse)
async def endpoint_competitor_search(req: CompetitorSearchRequest) -> CompetitorSearchResponse:
    disc = await discover_nearby_businesses(
        NearbyBusinessesRequest(
            lat=req.lat,
            lng=req.lng,
            business_type=req.business_type,
            business_description=req.business_description,
            radius_m=req.radius_m,
            page=1,
            page_size=200,
            include_suppliers=req.include_suppliers,
        )
    )
    items = disc.businesses
    if req.classifications:
        allowed = set(req.classifications)
        items = [b for b in items if b.classification in allowed]
    if req.min_rating is not None:
        items = [b for b in items if b.rating is not None and b.rating >= req.min_rating]
    if req.max_distance_m is not None:
        items = [b for b in items if b.distance_m <= req.max_distance_m]
    if req.category_filter:
        cf = req.category_filter.strip().lower()
        items = [b for b in items if cf in b.category.lower() or cf in b.name.lower()]

    direct_c = sum(1 for b in items if b.classification == CompetitorClassification.DIRECT)
    indirect_c = sum(1 for b in items if b.classification == CompetitorClassification.INDIRECT)
    related_c = sum(1 for b in items if b.classification == CompetitorClassification.RELATED)
    supplier_c = sum(1 for b in items if b.classification == CompetitorClassification.SUPPLIER)

    start = (req.page - 1) * req.page_size
    paged = items[start : start + req.page_size]

    return CompetitorSearchResponse(
        total_matching=len(items),
        direct_count=direct_c,
        indirect_count=indirect_c,
        related_count=related_c,
        supplier_count=supplier_c,
        provider=disc.provider,
        retrieved_at_utc=disc.retrieved_at_utc,
        query_status=disc.query_status,
        openstreetmap_attribution=disc.openstreetmap_attribution,
        coverage_disclaimer=disc.coverage_disclaimer,
        category_mapping=disc.category_mapping,
        businesses=paged,
    )


@router.post("/market-analysis", response_model=MarketAnalysisResponse)
async def endpoint_market_analysis(req: MarketAnalysisRequest) -> MarketAnalysisResponse:
    return await analyze_location_market(req)


@router.post("/compare", response_model=LocationCompareResponse)
async def endpoint_compare_locations(req: LocationCompareRequest) -> LocationCompareResponse:
    return await compare_candidate_locations(req)


@router.post("/competitor-details", response_model=CompetitorDetailsResponse)
async def endpoint_competitor_details(req: CompetitorDetailsRequest) -> CompetitorDetailsResponse:
    if req.cached_record is None:
        raise HTTPException(
            status_code=404,
            detail="Business record must be supplied from an active discovery result; private metrics are never fabricated.",
        )
    return CompetitorDetailsResponse(
        business=req.cached_record,
        data_source_note=f"Retrieved via {req.cached_record.provider} (ID: {req.provider_id}).",
        unavailable_metrics_notice=(
            "Private financial figures (competitor revenue, profit, actual sales volume, market share, "
            "customer counts, and unverified prices) are unavailable from OpenStreetMap and are never estimated."
        ),
    )


@router.post("/risk-analysis", response_model=LocationRiskResponse)
async def endpoint_location_risk(req: LocationRiskRequest) -> LocationRiskResponse:
    return evaluate_location_risk_only(req)


@router.post("/ai-insights", response_model=LocationAIInsightsResponse)
async def endpoint_location_ai_insights(req: LocationAIInsightsRequest) -> LocationAIInsightsResponse:
    return await generate_location_ai_insights(req)
