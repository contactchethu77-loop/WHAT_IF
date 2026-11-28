from fastapi.testclient import TestClient
from app.main import app
from app.schemas.location import CompetitorClassification, DiscoveredBusiness, NearbyBusinessesRequest, NearbyBusinessesResponse
from app.services.benchmarks import map_business_categories

client = TestClient(app)


def _patch_map_services(monkeypatch):
    async def mock_discover(req: NearbyBusinessesRequest):
        items = [
            DiscoveredBusiness(
                provider_id="osm:node/10",
                provider="mock_overpass",
                name="Brew Haus",
                category="Cafe",
                classification=CompetitorClassification.DIRECT,
                address="Main St",
                lat=req.lat + 0.001,
                lng=req.lng + 0.001,
                distance_m=155.0,
            ),
            DiscoveredBusiness(
                provider_id="osm:node/11",
                provider="mock_overpass",
                name="Daily Crust Bakery",
                category="Bakery",
                classification=CompetitorClassification.INDIRECT,
                address="2nd Ave",
                lat=req.lat - 0.002,
                lng=req.lng + 0.001,
                distance_m=240.0,
            ),
        ]
        return NearbyBusinessesResponse(
            center_lat=req.lat,
            center_lng=req.lng,
            radius_m=req.radius_m,
            business_type=req.business_type,
            category_mapping=map_business_categories(req.business_type),
            total_discovered=2,
            page=1,
            page_size=50,
            has_more=False,
            provider="mock_overpass",
            retrieved_at_utc="2026-11-27T00:00:00Z",
            cached=False,
            coverage_disclaimer="Mocked for deterministic unit verification.",
            businesses=items,
        )

    monkeypatch.setattr("app.routers.analysis.discover_nearby_businesses", mock_discover)


def test_root_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    body = res.json()
    assert body["frontend_url"] == "http://localhost:5173"


def test_full_pov1_and_pdf_export(monkeypatch):
    _patch_map_services(monkeypatch)
    payload = {
        "pov": "new_business",
        "new_business": {
            "business_idea": "Specialty Coffee Shop",
            "business_domain": "Food & Beverage / Specialty Cafe",
            "venture_type": "local_business",
            "offering_type": "both",
            "primary_product_or_service": "Espresso & Craft Bottled Coffee",
            "target_audience": "Daily office commuters & students",
            "operating_channel": "omnichannel",
            "planned_team_size": 4,
            "target_monthly_rent": 65000,
            "launch_timeline": "3-6 months",
            "location": {
                "country": "India",
                "state": "Karnataka",
                "city": "Bengaluru",
                "locality": "Koramangala",
                "lat": 12.9352,
                "lng": 77.6245,
            },
            "available_investment": 2200000,
            "business_model": "Dine-in + Grab-and-Go + Online Delivery",
            "expected_monthly_profit": 180000,
            "products": [
                {
                    "name": "Espresso & Latte",
                    "unit_cost": 85,
                    "selling_price": 260,
                    "estimated_monthly_units": 1600,
                    "category": "Cafe Beverage",
                    "target_customer_segment": "Daily office commuters",
                    "demand_type": "daily_habit",
                },
                {
                    "name": "Cold Brew Bottle",
                    "unit_cost": 110,
                    "selling_price": 320,
                    "estimated_monthly_units": 750,
                    "category": "Packaged Beverage",
                    "target_customer_segment": "Fitness and remote workers",
                    "demand_type": "discretionary",
                },
            ],
        },
        "whatif_levers": {"sales_change_pct": 10.0, "rent_change_pct": 5.0},
    }
    res = client.post("/api/analyze", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert len(data["pov_modules"]) == 9
    assert len(data["scenarios"]) == 5
    assert len(data["product_comparison"]) == 2
    assert any(tm.get("unit") == "INR" for tm in data["tracked_metrics"])
    assert data["competitor_impact"] is not None
    assert data["competitor_impact"]["existing_similar_businesses_count"] >= 1
    assert data["competitor_impact"]["revenue_after_rivalry_impact"] <= data["competitor_impact"]["revenue_without_rivalry_estimate"]
    assert len(data["product_demand_research"]) == 2
    assert 0 <= data["risk_assessment"]["business_risk_score_pct"] <= 100
    assert data["final_decision"]["verdict"] in {
        "PROCEED",
        "PROCEED WITH CAUTION",
        "RECONSIDER",
        "IMPROVE BEFORE LAUNCHING",
    }

    pdf_res = client.post("/api/report/pdf", json=data)
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF")


def test_pov1_startup_and_per_product_demand_differentiation(monkeypatch):
    _patch_map_services(monkeypatch)
    payload = {
        "pov": "new_business",
        "new_business": {
            "business_idea": "Cafe + B2B Beverage Supply Startup",
            "business_domain": "Food & Beverage / Tech-Enabled QSR",
            "venture_type": "startup",
            "offering_type": "both",
            "primary_product_or_service": "Fresh Coffee & Office Subscriptions",
            "target_audience": "Tech startups and commuters",
            "operating_channel": "omnichannel",
            "planned_team_size": 5,
            "target_monthly_rent": 75000,
            "launch_timeline": "1-3 months",
            "location": {
                "country": "India",
                "state": "Karnataka",
                "city": "Bengaluru",
                "locality": "Koramangala",
                "lat": 12.9352,
                "lng": 77.6245,
            },
            "available_investment": 3000000,
            "business_model": "B2B Office Pantry Subscription + Retail Kiosk",
            "expected_monthly_profit": 250000,
            "products": [
                {
                    "name": "Office Espresso Machine Subscription",
                    "unit_cost": 3500.0,
                    "selling_price": 12500.0,
                    "estimated_monthly_units": 40,
                    "category": "B2B SaaS / Subscription Pantry",
                    "target_customer_segment": "B2B corporate offices",
                    "demand_type": "b2b_contract",
                },
                {
                    "name": "Summer Mango Iced Cold Brew",
                    "unit_cost": 120.0,
                    "selling_price": 340.0,
                    "estimated_monthly_units": 900,
                    "category": "Cafe Beverage",
                    "target_customer_segment": "Walk-in leisure cafe visitors",
                    "demand_type": "seasonal_impulse",
                },
            ],
        },
    }
    res = client.post("/api/analyze", json=payload)
    assert res.status_code == 200
    research = res.json()["product_demand_research"]
    assert len(research) == 2
    assert research[0]["demand_score"] != research[1]["demand_score"] or (
        research[0]["product_demand_multiplier"] != research[1]["product_demand_multiplier"]
    )
    assert research[0]["demand_pattern"] != research[1]["demand_pattern"]


def test_full_pov2_and_csv_upload(monkeypatch):
    _patch_map_services(monkeypatch)
    csv_bytes = b"month,revenue,expenses,product_name\nJan,1450000,1120000,Filter Coffee\nFeb,1580000,1190000,Cold Coffee\n"
    up = client.post("/api/upload-sheet", files={"file": ("sales.csv", csv_bytes, "text/csv")})
    assert up.status_code == 200
    rows = up.json()["rows"]

    res = client.post(
        "/api/analyze",
        json={
            "pov": "existing_business",
            "existing_business": {
                "business_type": "Coffee Shop",
                "location": {"country": "India", "city": "Bengaluru", "locality": "Indiranagar", "lat": 12.9784, "lng": 77.6408},
                "monthly_revenue": 1500000,
                "monthly_expenses": 1150000,
                "main_challenge": "High local competition and rising rent",
                "desired_improvement": "Increase net profit margin by 8%",
                "uploaded_rows": rows,
            },
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert len(data["pov_modules"]) == 9
    assert len(data["forecasts"]) == 12
    assert len(data["risk_assessment"]["workflow_steps"]) == 9
