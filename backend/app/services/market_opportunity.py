from collections import Counter
from datetime import datetime, timezone
import math
import numpy as np
from sklearn.cluster import KMeans

from app.schemas.location import (
    CategoryDistributionStat,
    ClusterSummary,
    CompetitorClassification,
    DiscoveredBusiness,
    DistanceBandStat,
    GeocodeRequest,
    LocationCompareRequest,
    LocationCompareResponse,
    MarketAnalysisRequest,
    MarketAnalysisResponse,
    NearbyBusinessesRequest,
    RankedLocationSummary,
)
from app.services.benchmarks import get_benchmark_for_business, map_business_categories
from app.services.discovery_service import discover_nearby_businesses
from app.services.geocoding_service import geocode_location


def _build_distance_bands(businesses: list[DiscoveredBusiness], radius_m: int) -> list[DistanceBandStat]:
    edges = [0, 500, 1000, 3000, 5000, 10000, 15000, 25000]
    bands: list[DistanceBandStat] = []
    for i in range(len(edges) - 1):
        lo, hi = edges[i], edges[i + 1]
        if lo >= radius_m:
            break
        hi_eff = min(hi, radius_m)
        sub = [b for b in businesses if lo <= b.distance_m <= hi_eff and (i == 0 or b.distance_m > lo)]
        bands.append(
            DistanceBandStat(
                band_label=f"{lo/1000:.1f}–{hi_eff/1000:.1f} km" if hi_eff >= 1000 else f"{lo}–{hi_eff} m",
                min_m=lo,
                max_m=hi_eff,
                total=len(sub),
                direct=sum(1 for b in sub if b.classification == CompetitorClassification.DIRECT),
                indirect=sum(1 for b in sub if b.classification == CompetitorClassification.INDIRECT),
                related=sum(1 for b in sub if b.classification in {CompetitorClassification.RELATED, CompetitorClassification.SUPPLIER}),
            )
        )
    return bands


def _compute_clusters(businesses: list[DiscoveredBusiness]) -> list[ClusterSummary]:
    if not businesses:
        return []
    coords = np.array([[b.lat, b.lng] for b in businesses], dtype=float)
    n_clusters = min(4, max(1, len(businesses) // 4))
    if len(businesses) < 4:
        n_clusters = 1

    if n_clusters == 1:
        labels = np.zeros(len(businesses), dtype=int)
        centers = np.array([coords.mean(axis=0)])
    else:
        km = KMeans(n_clusters=n_clusters, n_init=5, random_state=42)
        labels = km.fit_predict(coords)
        centers = km.cluster_centers_

    clusters: list[ClusterSummary] = []
    for cid in range(n_clusters):
        members = [b for idx, b in enumerate(businesses) if labels[idx] == cid]
        if not members:
            continue
        direct_c = sum(1 for m in members if m.classification == CompetitorClassification.DIRECT)
        indirect_c = sum(1 for m in members if m.classification == CompetitorClassification.INDIRECT)
        dom_cat = Counter(m.category for m in members).most_common(1)[0][0]
        level = "High" if direct_c >= 5 or len(members) >= 12 else ("Moderate" if direct_c >= 2 or len(members) >= 5 else "Low")
        clusters.append(
            ClusterSummary(
                cluster_id=cid + 1,
                center_lat=round(float(centers[cid][0]), 6),
                center_lng=round(float(centers[cid][1]), 6),
                business_count=len(members),
                direct_count=direct_c,
                indirect_count=indirect_c,
                concentration_level=level,
                dominant_category=dom_cat,
            )
        )
    return sorted(clusters, key=lambda c: c.business_count, reverse=True)


async def analyze_location_market(req: MarketAnalysisRequest) -> MarketAnalysisResponse:
    profile_key, bench = get_benchmark_for_business(req.business_type, req.business_description)
    cat_map = map_business_categories(req.business_type, req.business_description)

    if req.businesses is not None:
        businesses = req.businesses
        provider = businesses[0].provider if businesses else "openstreetmap_overpass"
        retrieved_at = datetime.now(timezone.utc).isoformat()
        q_status = "live" if businesses else "empty"
    else:
        disc = await discover_nearby_businesses(
            NearbyBusinessesRequest(
                lat=req.lat,
                lng=req.lng,
                business_type=req.business_type,
                business_description=req.business_description,
                radius_m=req.radius_m,
                page=1,
                page_size=200,
                include_suppliers=True,
            )
        )
        businesses = disc.businesses
        provider = disc.provider
        retrieved_at = disc.retrieved_at_utc
        q_status = disc.query_status

    area_km2 = round(math.pi * (req.radius_m / 1000.0) ** 2, 2)
    direct = [b for b in businesses if b.classification == CompetitorClassification.DIRECT]
    indirect = [b for b in businesses if b.classification == CompetitorClassification.INDIRECT]
    related = [b for b in businesses if b.classification == CompetitorClassification.RELATED]
    suppliers = [b for b in businesses if b.classification == CompetitorClassification.SUPPLIER]

    direct_density = round(len(direct) / max(0.2, area_km2), 2)
    total_density = round(len(businesses) / max(0.2, area_km2), 2)
    nearest_direct = min((b.distance_m for b in direct), default=None)
    nearest_indirect = min((b.distance_m for b in indirect), default=None)

    if len(direct) >= 8 or direct_density >= 1.5:
        sat_status = "High Competition"
    elif len(direct) >= 3 or direct_density >= 0.45:
        sat_status = "Moderate Competition"
    else:
        sat_status = "Low Observed Density"

    # Accessibility & complementary anchor scores computed from discovered nearby anchors
    complementary_anchors = len(related) + len(indirect)
    complementary_score = round(min(95.0, 28.0 + complementary_anchors * 4.5), 1)
    accessibility_score = round(min(94.0, 42.0 + min(len(businesses), 30) * 1.4), 1)

    # Transparent weighted suitability score (balanced rivalry vs anchors; avoids assuming 0 competitors = 100% good!)
    rivalry_sweet_spot = 78.0 if 1 <= len(direct) <= 4 else (58.0 if len(direct) == 0 else max(28.0, 82.0 - len(direct) * 4.2))
    suitability_score = round(
        0.38 * rivalry_sweet_spot + 0.34 * complementary_score + 0.28 * accessibility_score, 1
    )

    cat_counts = Counter(b.category for b in businesses)
    total_n = max(1, len(businesses))
    cat_dist = [
        CategoryDistributionStat(category=k, count=v, share_pct=round(v * 100.0 / total_n, 1))
        for k, v in cat_counts.most_common(8)
    ]

    clusters = _compute_clusters(businesses)
    high_zones = [
        f"Cluster #{c.cluster_id} ({c.dominant_category}): {c.business_count} businesses ({c.direct_count} direct) near {c.center_lat:.4f}, {c.center_lng:.4f}"
        for c in clusters if c.concentration_level == "High"
    ]
    low_zones = [
        f"Cluster #{c.cluster_id} ({c.dominant_category}): {c.business_count} businesses ({c.direct_count} direct) — lower mapped saturation"
        for c in clusters if c.concentration_level == "Low"
    ]
    if not high_zones:
        high_zones = ["No dense commercial cluster detected in mapped data for this radius."]
    if not low_zones:
        low_zones = ["Outer radius sectors show comparatively lower mapped business concentration."]

    underserved = []
    if len(direct) <= 2:
        underserved.append(
            f"Only {len(direct)} direct {req.business_type} peer(s) found in public map data within {req.radius_m} m; verify on-ground footfall before assuming unmet demand."
        )
    if len(related) >= 3 and len(direct) <= 4:
        underserved.append(
            f"Detected {len(related)} complementary anchors ({', '.join(cat_map.complementary_categories[:3])}) with moderate direct competition."
        )
    if not underserved:
        underserved.append(f"Active competitive corridor with {len(direct)} direct and {len(indirect)} indirect competitors; differentiation is essential.")

    comp_opps = [
        f"Cross-traffic partnerships with nearby {', '.join(cat_map.complementary_categories[:2])} anchors.",
        f"Target underserved customer time-slots or price tiers compared to {len(direct)} direct peers.",
    ]
    diff_opps = [
        f"Differentiate product mix against observed categories ({', '.join(c.category for c in cat_dist[:3]) or req.business_type}).",
        "Publish verified opening hours, digital ordering/website & transparent pricing (many mapped local peers lack website/hours metadata).",
    ]

    rent_multiplier = 1.15 if len(businesses) >= 20 else (1.0 if len(businesses) >= 6 else 0.85)
    est_rent = round(bench["monthly_rent_base"] * rent_multiplier, 2)

    limitations = [
        f"Discovery relies on {provider}; unlisted micro-businesses or newly opened shops may not appear.",
        "Demographic purchasing power and exact pedestrian footfall require local validation or paid census/mobility feeds.",
        "Low competitor count does NOT automatically guarantee high demand; an underserved zone does NOT guarantee business success.",
    ]
    assumptions = [
        f"Rental benchmark (₹{est_rent:,.0f}/mo) is derived from the {bench['source']} adjusted by local commercial density.",
        f"Accessibility ({accessibility_score}/100) and complementary demand ({complementary_score}/100) are inferred from mapped POI density.",
    ]

    return MarketAnalysisResponse(
        business_type=req.business_type,
        locality_label=req.locality or req.city or f"{req.lat:.4f}, {req.lng:.4f}",
        radius_m=req.radius_m,
        area_km2=area_km2,
        direct_competitors_count=len(direct),
        indirect_competitors_count=len(indirect),
        related_businesses_count=len(related),
        suppliers_count=len(suppliers),
        total_discovered=len(businesses),
        density_per_km2=total_density,
        direct_density_per_km2=direct_density,
        nearest_direct_competitor_m=nearest_direct,
        nearest_indirect_competitor_m=nearest_indirect,
        saturation_status=sat_status,
        accessibility_score=accessibility_score,
        complementary_anchor_score=complementary_score,
        location_suitability_score=suitability_score,
        estimated_monthly_rent_benchmark=est_rent,
        rent_benchmark_note=f"{bench['source']} × {rent_multiplier:.2f} commercial density factor",
        distance_distribution=_build_distance_bands(businesses, req.radius_m),
        category_distribution=cat_dist,
        clusters=clusters,
        high_concentration_zones=high_zones,
        low_concentration_zones=low_zones,
        underserved_signals=underserved,
        complementary_opportunities=comp_opps,
        differentiation_opportunities=diff_opps,
        data_limitations=limitations,
        assumptions=assumptions,
        retrieved_at_utc=retrieved_at,
        provider=provider,
        openstreetmap_attribution="© OpenStreetMap contributors (ODbL) · Data via Overpass API",
        query_status=q_status,
    )


async def compare_candidate_locations(req: LocationCompareRequest) -> LocationCompareResponse:
    scored: list[RankedLocationSummary] = []

    for cand in req.candidates:
        loc = cand.location
        if loc.lat is not None and loc.lng is not None:
            lat, lng = loc.lat, loc.lng
            formatted = ", ".join(p for p in [loc.address, loc.locality, loc.city, loc.state, loc.country] if p) or f"{lat:.4f}, {lng:.4f}"
            geo_provider = "user_pin"
        else:
            geo = await geocode_location(
                GeocodeRequest(
                    country=loc.country,
                    state=loc.state,
                    city=loc.city,
                    locality=loc.locality,
                    address=loc.address,
                    pin_code=loc.pin_code,
                    mode="forward",
                )
            )
            lat, lng = geo.lat, geo.lng
            formatted = geo.formatted_address
            geo_provider = geo.provider

        mkt = await analyze_location_market(
            MarketAnalysisRequest(
                lat=lat,
                lng=lng,
                business_type=req.business_type,
                business_description=req.business_description,
                locality=loc.locality or cand.label,
                city=loc.city,
                radius_m=req.radius_m,
            )
        )

        # Target customer proximity proxy from complementary + related commercial activity
        target_prox = round(min(96.0, 32.0 + (mkt.related_businesses_count + mkt.indirect_competitors_count) * 4.2), 1)
        rent_efficiency = round(max(30.0, 90.0 - (mkt.estimated_monthly_rent_benchmark / 4500.0)), 1)
        suitability = round(
            0.35 * mkt.location_suitability_score
            + 0.25 * mkt.accessibility_score
            + 0.25 * target_prox
            + 0.15 * rent_efficiency,
            1,
        )

        strengths = []
        risks = []
        if mkt.complementary_anchor_score >= 60:
            strengths.append(f"Strong complementary ecosystem ({mkt.related_businesses_count} anchors)")
        if mkt.direct_competitors_count <= 4:
            strengths.append(f"Manageable direct competition ({mkt.direct_competitors_count} direct peers)")
        if mkt.direct_competitors_count >= 7:
            risks.append(f"High direct competitor crowding ({mkt.direct_competitors_count} direct rivals)")
        if mkt.total_discovered <= 2:
            risks.append("Very low mapped POI activity — confirm real street footfall and demand")
        if not strengths:
            strengths.append(f"Balanced accessibility ({mkt.accessibility_score}/100)")
        if not risks:
            risks.append(f"Estimated benchmark rent ~₹{mkt.estimated_monthly_rent_benchmark:,.0f}/mo requires margin discipline")

        scored.append(
            RankedLocationSummary(
                rank=0,
                label=cand.label,
                formatted_address=formatted,
                lat=lat,
                lng=lng,
                direct_competitors=mkt.direct_competitors_count,
                indirect_competitors=mkt.indirect_competitors_count,
                related_businesses=mkt.related_businesses_count,
                density_per_km2=mkt.density_per_km2,
                accessibility_score=mkt.accessibility_score,
                complementary_score=mkt.complementary_anchor_score,
                estimated_monthly_rent_benchmark=mkt.estimated_monthly_rent_benchmark,
                target_customer_proximity_score=target_prox,
                suitability_score=suitability,
                strengths=strengths,
                risks=risks,
                data_provider=f"{geo_provider} + {mkt.provider}",
            )
        )

    scored.sort(key=lambda s: s.suitability_score, reverse=True)
    for idx, item in enumerate(scored, start=1):
        item.rank = idx

    return LocationCompareResponse(
        business_type=req.business_type,
        radius_m=req.radius_m,
        ranking_model_explanation=(
            "Transparent Weighted Suitability Model: 35% Competitive Balance & Ecosystem + "
            "25% Accessibility Proxy + 25% Target Customer Proximity (Complementary POIs) + 15% Benchmark Rent Efficiency."
        ),
        ranked_locations=scored,
        limitations_and_assumptions=[
            "Rent estimates are labelled sector benchmarks adjusted by commercial density, not live commercial lease quotes.",
            "Public map coverage varies across neighborhoods; pair top-ranked sites with physical site visits.",
        ],
    )
