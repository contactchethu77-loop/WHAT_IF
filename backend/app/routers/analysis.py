import uuid
from fastapi import APIRouter, File, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from app.schemas.business import (
    FullAnalysisRequest,
    FullAnalysisResponse,
    MLForecastEndpointRequest,
    MLPredictionOutput,
    ProductItemInput,
    ValidationFollowUpRequest,
    ValidationFollowUpResponse,
)
from app.schemas.location import (
    GeocodeRequest,
    LocationAIInsightsRequest,
    MarketAnalysisRequest,
    NearbyBusinessesRequest,
)
from app.services.coffee_ml_engine import analyze_customer_demand, train_and_forecast_financials
from app.services.dataset_manager import get_active_dataset_info, get_active_dataset_payload
from app.services.db_service import persist_analysis_if_enabled
from app.services.decision_engine import evaluate_final_decision
from app.services.discovery_service import discover_nearby_businesses
from app.services.financial_engine import compute_pov1_financials, compute_pov2_financials
from app.services.forecasting_engine import generate_12_month_forecast
from app.services.gemini_advisor import generate_business_advisor_report, generate_location_ai_insights
from app.services.geocoding_service import geocode_location
from app.services.market_opportunity import analyze_location_market
from app.services.ml_prediction_engine import compute_ml_predictions
from app.services.report_service import build_decision_pdf
from app.services.risk_engine import categorize_risk, evaluate_full_risk
from app.services.simulation_engine import build_five_scenarios
from app.services.tumakuru_boundary import filter_competitors_within_tumakuru, validate_tumakuru_city_location
from app.services.validation_followup import parse_uploaded_spreadsheet, validate_and_resolve_followups

router = APIRouter(prefix="/api", tags=["WHATIF Core Simulation & Analysis"])


@router.post("/validate-followup", response_model=ValidationFollowUpResponse)
async def endpoint_validate_followup(req: ValidationFollowUpRequest) -> ValidationFollowUpResponse:
    return validate_and_resolve_followups(req)


@router.post("/upload-sheet")
async def endpoint_upload_sheet(file: UploadFile = File(...)) -> dict:
    raw = await file.read()
    try:
        rows = parse_uploaded_spreadsheet(file.filename or "upload.csv", raw)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "filename": file.filename,
        "row_count": len(rows),
        "columns": list(rows[0].keys()) if rows else [],
        "rows": rows[:250],
    }


@router.post("/analyze", response_model=FullAnalysisResponse)
async def endpoint_full_analysis(req: FullAnalysisRequest) -> FullAnalysisResponse:
    if req.pov == "new_business":
        if req.new_business is None:
            raise HTTPException(status_code=422, detail="new_business payload is required when pov=new_business")
        inp = req.new_business
        loc = inp.location
        # Restrict strictly to Coffee Shop / Cafe in Tumakuru City
        business_type = "Coffee Shop / Cafe"
        inp.business_idea = "Coffee Shop / Cafe"
        inp.business_domain = "food_and_beverage"
        business_desc = f"{inp.business_idea} ({inp.business_model})"
        radius_m = min(inp.radius_m or 2500, 5000)
    else:
        if req.existing_business is None:
            raise HTTPException(status_code=422, detail="existing_business payload is required when pov=existing_business")
        inp = req.existing_business
        loc = inp.location
        business_type = "Coffee Shop / Cafe"
        inp.business_type = "Coffee Shop / Cafe"
        business_desc = f"{inp.business_type} — challenge: {inp.main_challenge}"
        radius_m = min(inp.radius_m or 2500, 5000)

    # 1. Geocode location if coordinates aren't already pinned by interactive map
    geo_warning: str | None = None
    if loc.lat is not None and loc.lng is not None:
        lat, lng = loc.lat, loc.lng
        loc_label = ", ".join(p for p in [loc.locality, loc.city, loc.state, loc.country] if p) or f"{lat:.4f}, {lng:.4f}"
    else:
        geo = await geocode_location(
            GeocodeRequest(
                country="India",
                state="Karnataka",
                city="Tumakuru",
                locality=loc.locality,
                address=loc.address,
                pin_code=loc.pin_code,
                mode="forward",
            )
        )
        lat, lng = geo.lat, geo.lng
        loc_label = geo.formatted_address
        geo_warning = geo.warning

    # 1.1 Strictly validate against Tumakuru City Municipal Corporation boundary
    is_city_valid, boundary_msg = validate_tumakuru_city_location(lat, lng, loc.pin_code)
    if not is_city_valid:
        raise HTTPException(
            status_code=422,
            detail=f"Location Restriction Error: {boundary_msg}",
        )

    # 1.2 Read active runtime Excel survey dataset
    active_dataset = get_active_dataset_payload()
    active_info = get_active_dataset_info()
    cust_analytics = analyze_customer_demand(active_dataset.get("customer_survey", []))

    # Populate menu items from active Excel dataset if not explicitly entered
    if req.pov == "new_business" and not req.new_business.products and active_dataset.get("menu_unit_economics"):
        req.new_business.products = [
            ProductItemInput(
                name=str(m["item_name"]),
                unit_cost=float(m["ingredient_cost_inr"]) + float(m.get("packaging_cost_inr", 3.0)),
                selling_price=float(m["selling_price_inr"]),
                estimated_monthly_units=int(m.get("expected_daily_units", 40)) * 30,
                initial_investment=round(req.new_business.available_investment / max(1, len(active_dataset["menu_unit_economics"])), 2),
                category=str(m.get("category", "Beverage")),
                target_customer_segment="Local Tumakuru Cafe Visitors",
                demand_type="daily_habit" if "coffee" in str(m["item_name"]).lower() else "discretionary",
            )
            for m in active_dataset["menu_unit_economics"]
        ]

    # 2. Live Map Discovery + Market Opportunity Analysis
    disc = await discover_nearby_businesses(
        NearbyBusinessesRequest(
            lat=lat,
            lng=lng,
            business_type=business_type,
            business_description=business_desc,
            radius_m=radius_m,
            page=1,
            page_size=200,
            include_suppliers=True,
        )
    )
    # Strictly validate every discovered competitor against Tumakuru City Corporation boundary
    disc.businesses = filter_competitors_within_tumakuru(disc.businesses)

    mkt = await analyze_location_market(
        MarketAnalysisRequest(
            lat=lat,
            lng=lng,
            business_type=business_type,
            business_description=business_desc,
            locality=loc.locality or loc.city or "Tumakuru",
            city="Tumakuru",
            radius_m=radius_m,
            pov=req.pov,
            businesses=disc.businesses,
        )
    )
    if geo_warning:
        mkt.data_limitations.insert(0, geo_warning)
    if disc.total_discovered == 0 or disc.query_status != "live":
        mkt.data_limitations.insert(0, disc.coverage_disclaimer)

    # 3. POV-Specific Financial & Demand Engines
    competitor_impact = None
    product_demand_research = []
    if req.pov == "new_business":
        (
            fin,
            prod_comp,
            pov_modules,
            tracked,
            prov_sum,
            competitor_impact,
            product_demand_research,
        ) = compute_pov1_financials(req.new_business, mkt, disc.businesses)  # type: ignore[arg-type]
    else:
        fin, prod_comp, pov_modules, tracked, prov_sum = compute_pov2_financials(req.existing_business, mkt)  # type: ignore[arg-type]

    avg_prod_risk = (
        round(sum(p.product_risk_score for p in prod_comp) / len(prod_comp), 1)
        if prod_comp
        else 34.0
    )

    # 4. WhatIf 5-Scenario Simulation + Per-Scenario Weighted Risk Evaluator
    def _scenario_risk(sc_calc: dict) -> tuple[float, str]:
        sc_risk = evaluate_full_risk(req.pov, fin, mkt, avg_prod_risk, scenario_calc=sc_calc)
        return sc_risk.business_risk_score_pct, sc_risk.risk_category

    scenarios, sensitivity = build_five_scenarios(fin, req.whatif_levers, _scenario_risk)

    # 5. Central Business Risk Assessment (Baseline full breakdown + all 5 scenario risk scores)
    risk_summary = evaluate_full_risk(req.pov, fin, mkt, avg_prod_risk, scenario_calc=None)
    risk_summary.scenario_risk_scores = {s.scenario_name: s.risk_score_pct for s in scenarios}

    # 6. 12-Month Statsmodels/Seasonal Forecasts & Machine Learning Projections
    forecasts = generate_12_month_forecast(business_type, fin, scenarios, req.pov)
    # Genuinely trains/predicts using active validated Excel survey dataset
    ml_pred = train_and_forecast_financials(
        active_dataset=active_dataset,
        monthly_revenue_baseline=float(fin["monthly_revenue"]),
        monthly_expenses_baseline=float(fin["monthly_expenses"]),
        break_even_revenue=float(fin["break_even_revenue"]),
    )

    # 7. Final Business Decision Engine (10 dimensions -> 4 verdicts)
    decision = evaluate_final_decision(req.pov, fin, mkt, scenarios, risk_summary, avg_prod_risk)

    # 8. Gemini AI Business Advisor + Map Competitor Intelligence (8 questions)
    loc_ai = await generate_location_ai_insights(
        LocationAIInsightsRequest(
            pov=req.pov,
            business_name_or_idea=business_type,
            business_type=business_type,
            business_description=business_desc,
            locality=loc_label,
            lat=lat,
            lng=lng,
            radius_m=radius_m,
            provider=disc.provider,
            retrieved_at_utc=disc.retrieved_at_utc,
            discovered_competitors=disc.businesses,
            market_analysis=mkt,
        )
    )
    advisor = await generate_business_advisor_report(
        pov=req.pov,
        business_title=business_type,
        fin=fin,
        mkt=mkt,
        scenarios=scenarios,
        risk=risk_summary,
        verdict=decision.verdict,
        reasons=decision.reasons,
    )

    analysis_id = str(uuid.uuid4())[:12]
    persisted, persist_note = persist_analysis_if_enabled(
        analysis_id=analysis_id,
        pov=req.pov,
        business_title=business_type,
        locality=loc_label,
        lat=lat,
        lng=lng,
        parameters=fin,
        competitors=[b.model_dump() for b in disc.businesses],
        provider=disc.provider,
        scenarios=[s.model_dump() for s in scenarios],
        forecasts=[f.model_dump() for f in forecasts],
        risk_score=risk_summary.business_risk_score_pct,
        risk_category=risk_summary.risk_category,
        verdict=decision.verdict,
        requested=req.persist_to_db,
    )

    return FullAnalysisResponse(
        analysis_id=analysis_id,
        pov=req.pov,
        business_title=business_type,
        location_label=loc_label,
        lat=lat,
        lng=lng,
        radius_m=radius_m,
        provenance_summary=prov_sum,
        tracked_metrics=tracked,
        pov_modules=pov_modules,
        financial_overview=fin,
        product_comparison=prod_comp,
        competitor_impact=competitor_impact,
        product_demand_research=product_demand_research,
        forecasts=forecasts,
        scenarios=scenarios,
        sensitivity_drivers=sensitivity,
        market_analysis=mkt,
        discovered_businesses=[b.model_dump() for b in disc.businesses],
        location_ai_insights=loc_ai,
        risk_assessment=risk_summary,
        gemini_advisor=advisor,
        final_decision=decision,
        ml_predictions=ml_pred,
        persisted_to_database=persisted,
        persistence_note=persist_note,
        active_dataset_info=active_info,
        customer_demand_analytics=cust_analytics,
        tumakuru_boundary_verified=True,
        city_corporation_notice="Verified Tumakuru City Municipal Corporation Urban Boundary (Wards 1–35)",
    )


@router.post("/report/pdf")
async def endpoint_export_pdf(report: FullAnalysisResponse) -> Response:
    pdf_bytes = build_decision_pdf(report)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="whatif-decision-report-{report.analysis_id}.pdf"'},
    )


@router.post("/ml/forecast", response_model=MLPredictionOutput)
async def endpoint_ml_forecast(req: MLForecastEndpointRequest) -> MLPredictionOutput:
    fin = {
        "monthly_revenue": req.monthly_revenue,
        "monthly_expenses": req.monthly_expenses,
        "break_even_revenue": req.break_even_revenue or (req.monthly_revenue * 0.75),
    }
    return compute_ml_predictions(
        business_type=req.business_type,
        financial_overview=fin,
        uploaded_rows=req.uploaded_rows,
        pov=req.pov,
    )
