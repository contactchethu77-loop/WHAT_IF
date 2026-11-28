import asyncio
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.location import (
    CompetitorClassification,
    DiscoveredBusiness,
    GeocodeRequest,
    NearbyBusinessesRequest,
)
from app.services.category_mapper import map_business_categories
from app.services.discovery_service import (
    _DISCOVERY_CACHE,
    _build_overpass_query,
    _deduplicate_businesses,
    discover_nearby_businesses,
)
from app.services.geocoding_service import _GEOCODE_CACHE, _build_query_candidates, geocode_location

client = TestClient(app)


def test_category_mapping_and_runtime_extension():
    coffee = map_business_categories("Coffee Shop")
    assert "Cafés" in coffee.direct_categories
    assert "Bakeries" in coffee.indirect_categories

    mkt = map_business_categories("Supermarket")
    assert "Grocery stores" in mkt.direct_categories
    assert "Wholesale grocery businesses" in mkt.indirect_categories

    cloth = map_business_categories("Clothing Store")
    assert "Boutiques" in cloth.direct_categories

    pharm = map_business_categories("Pharmacy")
    assert "Medical stores" in pharm.direct_categories

    mfg = map_business_categories("Manufacturing Business")
    assert "Raw material suppliers" in mfg.supplier_categories

    assert map_business_categories("Jewellery Store").normalized_key == "jewelry"
    assert map_business_categories("Hardware & Paint Shop").normalized_key == "hardware"
    assert map_business_categories("Mobile Phone Shop").normalized_key == "electronics"
    assert map_business_categories("Auto Repair Garage").normalized_key == "automotive"
    assert map_business_categories("Dairy & Ice Cream").normalized_key == "dairy_beverages"

    # Extensible runtime category registration
    r_add = client.post(
        "/api/location/categories",
        json={
            "key": "pet_clinic",
            "label": "Veterinary / Pet Care",
            "keywords": ["veterinary", "pet clinic"],
            "direct_labels": ["Veterinary clinics"],
            "indirect_labels": ["Pet stores"],
            "osm_direct": [["amenity", "veterinary"]],
            "osm_indirect": [["shop", "pet"]],
        },
    )
    assert r_add.status_code == 200
    pet = map_business_categories("Pet Clinic")
    assert pet.normalized_key == "pet_clinic"
    assert "Veterinary clinics" in pet.direct_categories


def test_deduplication_and_no_fabricated_private_metrics():
    b1 = DiscoveredBusiness(
        provider_id="osm:node/101",
        provider="openstreetmap_overpass",
        name="Bean Craft Cafe",
        category="Cafe",
        classification=CompetitorClassification.DIRECT,
        address="MG Road",
        lat=12.975,
        lng=77.605,
        distance_m=150.0,
    )
    b1_dup = b1.model_copy()
    b2 = DiscoveredBusiness(
        provider_id="osm:node/102",
        provider="openstreetmap_overpass",
        name="Bean Craft Cafe",
        category="Cafe",
        classification=CompetitorClassification.DIRECT,
        address="MG Road",
        lat=12.97501,
        lng=77.60501,
        distance_m=152.0,
    )
    deduped = _deduplicate_businesses([b1, b1_dup, b2])
    assert len(deduped) == 1
    assert "competitor_revenue" in deduped[0].unavailable_fields
    assert "actual_sales_volume" in deduped[0].unavailable_fields


def test_overpass_caching_coalescing_and_radius_guardrail(monkeypatch):
    _DISCOVERY_CACHE.clear()
    call_count = 0

    class FakeProvider:
        async def search_nearby(self, req: NearbyBusinessesRequest, profile_key: str):
            nonlocal call_count
            call_count += 1
            await asyncio.sleep(0.05)
            return (
                [
                    DiscoveredBusiness(
                        provider_id="osm:node/999",
                        provider="openstreetmap_overpass",
                        name="OSM Test Cafe",
                        category="Cafe",
                        classification=CompetitorClassification.DIRECT,
                        address="Church Street",
                        lat=req.lat + 0.001,
                        lng=req.lng + 0.001,
                        distance_m=140.0,
                    )
                ],
                "openstreetmap_overpass",
                "Discovered 1 OSM business.",
                "live",
            )

    monkeypatch.setattr("app.services.discovery_service.get_discovery_provider", lambda: FakeProvider())

    async def run_concurrent():
        req = NearbyBusinessesRequest(lat=12.9716, lng=77.5946, business_type="Coffee Shop", radius_m=3000)
        r1, r2 = await asyncio.gather(discover_nearby_businesses(req), discover_nearby_businesses(req))
        r3 = await discover_nearby_businesses(req)
        return r1, r2, r3

    r1, r2, r3 = asyncio.run(run_concurrent())
    assert call_count == 1  # Coalesced + cached — never hammered Overpass with identical queries!
    assert r1.total_discovered == 1
    assert r2.cached is True
    assert r3.cached is True
    assert "OpenStreetMap" in r1.openstreetmap_attribution

    # Radius > 15000 m is blocked (never scrape whole cities)
    bad = client.post(
        "/api/location/nearby-businesses",
        json={"lat": 12.9716, "lng": 77.5946, "business_type": "Coffee Shop", "radius_m": 25000},
    )
    assert bad.status_code == 422


def test_overpass_rate_limit_returns_zero_fake_businesses(monkeypatch):
    _DISCOVERY_CACHE.clear()

    class RateLimitedProvider:
        async def search_nearby(self, req: NearbyBusinessesRequest, profile_key: str):
            return (
                [],
                "openstreetmap_overpass_rate_limited",
                "Overpass API rate limit reached; zero businesses fabricated.",
                "rate_limited",
            )

    monkeypatch.setattr("app.services.discovery_service.get_discovery_provider", lambda: RateLimitedProvider())
    res = client.post(
        "/api/location/nearby-businesses",
        json={"lat": 13.0827, "lng": 80.2707, "business_type": "Pharmacy", "radius_m": 1000},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_discovered"] == 0
    assert body["businesses"] == []
    assert body["query_status"] == "rate_limited"


def test_nominatim_cache_and_manual_fallback(monkeypatch):
    _GEOCODE_CACHE.clear()

    class UnreachableNominatim:
        async def geocode(self, req: GeocodeRequest):
            return None

    monkeypatch.setattr("app.services.geocoding_service.get_geocoding_provider", lambda: UnreachableNominatim())
    res1 = asyncio.run(geocode_location(GeocodeRequest(city="Bengaluru", country="India", mode="forward")))
    res2 = asyncio.run(geocode_location(GeocodeRequest(city="Bengaluru", country="India", mode="forward")))
    assert res1.lat == 12.9716
    assert res1.warning is not None
    assert res2.cached is True


def test_overpass_ql_regex_and_nominatim_relaxation():
    ql = _build_overpass_query(12.9352, 77.6245, 3000, "coffee_shop")
    assert '["office"]' not in ql
    assert 'nw["amenity"="cafe"]' in ql
    assert 'nw["shop"~"^(coffee|tea)$"]' in ql
    assert "out center 250;" in ql

    # Custom niche business keyword matching
    from app.services.discovery_service import _classify_osm_tags
    cls, label = _classify_osm_tags(
        {"shop": "energy", "name": "SunMax Solar Panel Store"},
        "general_service",
        "Solar Panel Store",
    )
    assert cls == CompetitorClassification.DIRECT
    assert label == "Energy"

    cands = _build_query_candidates(
        GeocodeRequest(
            address="80 Feet Road",
            locality="Koramangala",
            city="Bengaluru",
            state="Karnataka",
            pin_code="560034",
            country="India",
        )
    )
    assert len(cands) == 4
    assert cands[0].startswith("80 Feet Road, Koramangala")
    assert cands[2] == "Koramangala, Bengaluru, India"


def test_location_endpoints_contract(monkeypatch):
    async def mock_geocode(req):
        from app.schemas.location import GeocodeResult
        return GeocodeResult(
            lat=12.9716,
            lng=77.5946,
            formatted_address="Indiranagar, Bengaluru, Karnataka, India",
            country="India",
            state="Karnataka",
            city="Bengaluru",
            locality="Indiranagar",
            provider="openstreetmap_nominatim",
            confidence="EXACT",
        )

    async def mock_discover(req: NearbyBusinessesRequest):
        from app.schemas.location import NearbyBusinessesResponse
        items = [
            DiscoveredBusiness(
                provider_id="osm:node/1",
                provider="openstreetmap_overpass",
                name="Third Wave Coffee",
                category="Cafe",
                classification=CompetitorClassification.DIRECT,
                address="100 Feet Rd",
                lat=12.972,
                lng=77.595,
                distance_m=180.0,
            ),
            DiscoveredBusiness(
                provider_id="osm:node/2",
                provider="openstreetmap_overpass",
                name="Warm Oven Bakery",
                category="Bakery",
                classification=CompetitorClassification.INDIRECT,
                address="12th Main",
                lat=12.974,
                lng=77.598,
                distance_m=420.0,
            ),
            DiscoveredBusiness(
                provider_id="osm:node/3",
                provider="openstreetmap_overpass",
                name="Metro Cowork Hub",
                category="Office",
                classification=CompetitorClassification.RELATED,
                address="80 Feet Rd",
                lat=12.970,
                lng=77.593,
                distance_m=300.0,
            ),
        ]
        return NearbyBusinessesResponse(
            center_lat=req.lat,
            center_lng=req.lng,
            radius_m=req.radius_m,
            business_type=req.business_type,
            category_mapping=map_business_categories(req.business_type),
            total_discovered=len(items),
            page=1,
            page_size=50,
            has_more=False,
            provider="openstreetmap_overpass",
            retrieved_at_utc="2026-11-27T00:00:00Z",
            cached=False,
            query_status="live",
            openstreetmap_attribution="© OpenStreetMap contributors (ODbL)",
            coverage_disclaimer="Test mock coverage.",
            businesses=items,
        )

    monkeypatch.setattr("app.routers.location.geocode_location", mock_geocode)
    monkeypatch.setattr("app.services.market_opportunity.geocode_location", mock_geocode)
    monkeypatch.setattr("app.routers.location.discover_nearby_businesses", mock_discover)
    monkeypatch.setattr("app.services.market_opportunity.discover_nearby_businesses", mock_discover)

    r_geo = client.post("/api/location/geocode", json={"city": "Bengaluru", "country": "India"})
    assert r_geo.status_code == 200
    assert r_geo.json()["lat"] == 12.9716

    r_near = client.post("/api/location/nearby-businesses", json={"lat": 12.9716, "lng": 77.5946, "business_type": "Coffee Shop", "radius_m": 3000})
    assert r_near.status_code == 200
    assert r_near.json()["total_discovered"] == 3

    r_comp = client.post("/api/location/competitor-search", json={"lat": 12.9716, "lng": 77.5946, "business_type": "Coffee Shop", "radius_m": 3000})
    assert r_comp.status_code == 200
    assert r_comp.json()["direct_count"] == 1
    assert r_comp.json()["indirect_count"] == 1

    r_mkt = client.post("/api/location/market-analysis", json={"lat": 12.9716, "lng": 77.5946, "business_type": "Coffee Shop", "radius_m": 3000})
    assert r_mkt.status_code == 200
    mkt_data = r_mkt.json()
    assert mkt_data["location_suitability_score"] > 0

    r_cmp = client.post(
        "/api/location/compare",
        json={
            "business_type": "Coffee Shop",
            "radius_m": 3000,
            "candidates": [
                {"label": "Site A", "location": {"country": "India", "city": "Bengaluru", "lat": 12.9716, "lng": 77.5946}},
                {"label": "Site B", "location": {"country": "India", "city": "Bengaluru", "lat": 12.9352, "lng": 77.6245}},
            ],
        },
    )
    assert r_cmp.status_code == 200
    assert len(r_cmp.json()["ranked_locations"]) == 2

    first_item = r_near.json()["businesses"][0]
    r_det = client.post("/api/location/competitor-details", json={"provider_id": first_item["provider_id"], "cached_record": first_item})
    assert r_det.status_code == 200
    assert "never estimated" in r_det.json()["unavailable_metrics_notice"].lower()

    r_risk = client.post("/api/location/risk-analysis", json={"pov": "new_business", "market_analysis": mkt_data})
    assert r_risk.status_code == 200
    assert 0 < r_risk.json()["location_share_of_total_risk_pct"] < 80

    r_ai = client.post(
        "/api/location/ai-insights",
        json={
            "pov": "new_business",
            "business_type": "Coffee Shop",
            "locality": "Indiranagar",
            "lat": 12.9716,
            "lng": 77.5946,
            "radius_m": 3000,
            "provider": "openstreetmap_overpass",
            "retrieved_at_utc": "2026-11-27T00:00:00Z",
            "discovered_competitors": r_near.json()["businesses"],
            "market_analysis": mkt_data,
        },
    )
    assert r_ai.status_code == 200
    assert "area_competitiveness" in r_ai.json()


def test_overpass_timeout_uses_photon_osm_fallback(monkeypatch):
    from app.services.discovery_service import OverpassDiscoveryProvider

    prov = OverpassDiscoveryProvider()

    async def fail_overpass(self, query):
        return None, False, "ReadTimeout on overpass"

    async def mock_photon(self, req, profile_key, safe_radius):
        return [
            DiscoveredBusiness(
                provider_id="osm:node/777",
                provider="openstreetmap_photon",
                name="Third Wave Coffee Roasters",
                category="Cafe",
                classification=CompetitorClassification.DIRECT,
                address="Koramangala 4th Block",
                lat=req.lat + 0.001,
                lng=req.lng + 0.001,
                distance_m=150.0,
            )
        ]

    monkeypatch.setattr(OverpassDiscoveryProvider, "_run_overpass_ql", fail_overpass)
    monkeypatch.setattr(OverpassDiscoveryProvider, "_photon_osm_fallback", mock_photon)

    items, provider_name, disclaimer, q_status = asyncio.run(
        prov.search_nearby(
            NearbyBusinessesRequest(lat=12.9352, lng=77.6245, business_type="Coffee Shop", radius_m=3000),
            "coffee_shop",
        )
    )
    assert q_status == "live"
    assert provider_name == "openstreetmap_photon"
    assert len(items) == 1
    assert "Photon OSM" in disclaimer


def test_pan_india_geocoding_coverage(monkeypatch):
    _GEOCODE_CACHE.clear()

    class UnreachableNominatim:
        async def geocode(self, req: GeocodeRequest):
            return None

    monkeypatch.setattr("app.services.geocoding_service.get_geocoding_provider", lambda: UnreachableNominatim())
    for query, expected_lat_range in [
        ("Leh, Ladakh", (33.0, 35.0)),
        ("Tawang, Arunachal Pradesh", (26.5, 28.5)),
        ("Kanyakumari, Tamil Nadu", (7.5, 9.0)),
        ("Bhuj, Gujarat", (22.5, 24.0)),
        ("Port Blair, Andaman and Nicobar Islands", (11.0, 12.5)),
    ]:
        res = asyncio.run(geocode_location(GeocodeRequest(query=query, mode="forward")))
        assert expected_lat_range[0] <= res.lat <= expected_lat_range[1], f"{query} -> {res.lat}"
        assert res.confidence == "CITY_CENTROID_FALLBACK"
