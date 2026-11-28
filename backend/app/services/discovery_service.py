"""Configurable Overpass API business discovery with valid Overpass QL, broad adaptive fallback, retries & caching."""

from abc import ABC, abstractmethod
import asyncio
from collections import defaultdict
from datetime import datetime, timezone
import math
import time
from typing import Any
import httpx
from app.config import get_settings
from app.schemas.location import (
    CompetitorClassification,
    DiscoveredBusiness,
    NearbyBusinessesRequest,
    NearbyBusinessesResponse,
)
from app.services.category_mapper import (
    extract_search_tokens,
    get_category_cfg,
    map_business_categories,
)

_DISCOVERY_CACHE: dict[str, tuple[float, list[DiscoveredBusiness], str, str, str, str]] = {}
_AREA_CACHE: dict[str, tuple[float, list[DiscoveredBusiness]]] = {}
_IN_FLIGHT_DISCOVERY: dict[str, asyncio.Future] = {}
_OVERPASS_LOCK = asyncio.Lock()
_LAST_OVERPASS_CALL_TS = 0.0
OVERPASS_MIN_INTERVAL_SEC = 1.2
MAX_ALLOWED_RADIUS_M = 15000

OSM_ATTRIBUTION = "© OpenStreetMap contributors (ODbL) · Data retrieved via Overpass API"
PHOTON_URL = "https://photon.komoot.io/api/"

OVERPASS_ENDPOINTS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]
_MIRROR_ORDER: list[str] = list(OVERPASS_ENDPOINTS)
_MIRROR_COOLDOWN: dict[str, float] = {}


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 1)


def _format_osm_address(tags: dict[str, Any]) -> str:
    parts = [
        tags.get("addr:housenumber"),
        tags.get("addr:street"),
        tags.get("addr:suburb") or tags.get("addr:neighbourhood") or tags.get("addr:village") or tags.get("addr:town"),
        tags.get("addr:city") or tags.get("addr:district"),
        tags.get("addr:state"),
        tags.get("addr:postcode"),
    ]
    joined = ", ".join(p for p in parts if p)
    return joined if joined else tags.get("addr:full") or "Address not mapped in OpenStreetMap"


def _extract_poi_name(tags: dict[str, Any], cat_label: str, el_id: Any) -> str | None:
    name = (
        tags.get("name")
        or tags.get("name:en")
        or tags.get("brand")
        or tags.get("operator")
    )
    if name and str(name).strip():
        return str(name).strip()
    # Keep explicitly tagged commercial shop/amenity/healthcare POIs even if unnamed in OSM
    if tags.get("shop") or tags.get("amenity") or tags.get("healthcare") or tags.get("tourism"):
        return f"{cat_label} (#{el_id})"
    return None


def _classify_osm_tags(
    tags: dict[str, Any],
    profile_key: str,
    business_type: str,
    search_tokens: list[str] | None = None,
) -> tuple[CompetitorClassification, str]:
    cfg = get_category_cfg(profile_key)
    tokens = search_tokens if search_tokens is not None else extract_search_tokens(business_type)

    amenity = (tags.get("amenity") or "").lower()
    shop = (tags.get("shop") or "").lower()
    craft = (tags.get("craft") or "").lower()
    healthcare = (tags.get("healthcare") or "").lower()
    tourism = (tags.get("tourism") or "").lower()
    leisure = (tags.get("leisure") or "").lower()
    sport = (tags.get("sport") or "").lower()
    landuse = (tags.get("landuse") or "").lower()
    man_made = (tags.get("man_made") or "").lower()
    building = (tags.get("building") or "").lower()
    office = (tags.get("office") or "").lower()
    cuisine = (tags.get("cuisine") or "").lower()
    name_l = (tags.get("name") or tags.get("brand") or "").lower()

    cat_label = (
        shop or amenity or craft or healthcare or tourism or leisure or sport or office or man_made or landuse or "mapped_poi"
    ).replace("_", " ").title()

    # Custom/general business type token matching takes precedence if user typed a specific niche
    if profile_key == "general_service" and tokens:
        tag_blob = f"{shop} {amenity} {craft} {healthcare} {tourism} {leisure} {name_l} {cuisine}"
        if any(tok in tag_blob for tok in tokens):
            return CompetitorClassification.DIRECT, cat_label

    for k, v in cfg["osm_direct"]:
        val = (tags.get(k) or "").lower()
        if val and (v == "*" or val == v):
            return CompetitorClassification.DIRECT, cat_label

    if any(kw in name_l or kw in cuisine for kw in cfg.get("keywords", []) if len(kw) >= 4):
        return CompetitorClassification.DIRECT, cat_label

    for k, v in cfg["osm_indirect"]:
        val = (tags.get(k) or "").lower()
        if val and (v == "*" or val == v):
            if "wholesale" in val or "warehouse" in building:
                return CompetitorClassification.SUPPLIER, cat_label
            return CompetitorClassification.INDIRECT, cat_label

    for k, v in cfg["osm_related"]:
        val = (tags.get(k) or "").lower()
        if val and (v == "*" or val == v):
            if "warehouse" in building or "wholesale" in shop:
                return CompetitorClassification.SUPPLIER, cat_label
            return CompetitorClassification.RELATED, cat_label

    if business_type.lower() in cat_label.lower() or any(t in name_l for t in tokens):
        return CompetitorClassification.DIRECT, cat_label
    return CompetitorClassification.RELATED, cat_label


def _group_tag_pairs(pairs: list[tuple[str, str]]) -> dict[str, list[str]]:
    grouped: dict[str, list[str]] = defaultdict(list)
    for k, v in pairs:
        if v not in grouped[k]:
            grouped[k].append(v)
    return grouped


def _build_overpass_query(
    lat: float,
    lng: float,
    radius_m: int,
    profile_key: str,
    business_type: str = "",
    description: str = "",
) -> str:
    """Standard fast Overpass QL union using nw (nodes+ways) + regex tag filters."""
    safe_radius = min(MAX_ALLOWED_RADIUS_M, max(250, radius_m))
    related_radius = min(safe_radius, 1200)
    cfg = get_category_cfg(profile_key)
    elem = "nwr" if profile_key == "manufacturing" else "nw"

    def _clauses_for(pairs: list[tuple[str, str]], r_m: int) -> list[str]:
        grouped = _group_tag_pairs(pairs)
        out: list[str] = []
        for k, vals in grouped.items():
            if "*" in vals:
                out.append(f'  {elem}["{k}"](around:{r_m},{lat},{lng});')
            elif len(vals) == 1:
                out.append(f'  {elem}["{k}"="{vals[0]}"](around:{r_m},{lat},{lng});')
            else:
                rx = "|".join(vals)
                out.append(f'  {elem}["{k}"~"^({rx})$"](around:{r_m},{lat},{lng});')
        return out

    clauses: list[str] = []
    clauses.extend(_clauses_for(list(cfg["osm_direct"]), safe_radius))

    tokens = extract_search_tokens(business_type, description)
    if profile_key == "general_service" and tokens:
        rx_tok = "|".join(tokens)
        clauses.append(f'  nw["shop"]["name"~"{rx_tok}",i](around:{safe_radius},{lat},{lng});')
        clauses.append(f'  nw["amenity"]["name"~"{rx_tok}",i](around:{safe_radius},{lat},{lng});')

    clauses.extend(_clauses_for(list(cfg["osm_indirect"]), safe_radius))
    if safe_radius <= 3000:
        clauses.extend(_clauses_for(list(cfg["osm_related"]), related_radius))

    body = "\n".join(clauses)
    return f"[out:json][timeout:15];\n(\n{body}\n);\nout center 250;"


def _build_broad_fallback_query(lat: float, lng: float, radius_m: int) -> str:
    """Broad fallback commercial scan if specific category tags return 0 results in sparse towns."""
    safe_radius = min(8000, max(1000, radius_m))
    return f"""[out:json][timeout:15];
(
  nwr["shop"](around:{safe_radius},{lat},{lng});
  nwr["amenity"~"^(cafe|restaurant|fast_food|pharmacy|clinic|hospital|doctors|bank|marketplace|ice_cream|fuel|school|training|post_office)$"](around:{safe_radius},{lat},{lng});
  nwr["tourism"~"^(hotel|guest_house|hostel|motel)$"](around:{safe_radius},{lat},{lng});
  nwr["leisure"~"^(fitness_centre|sports_centre)$"](around:{safe_radius},{lat},{lng});
);
out center 250;"""


def _deduplicate_businesses(items: list[DiscoveredBusiness]) -> list[DiscoveredBusiness]:
    seen_ids: set[str] = set()
    seen_sigs: set[str] = set()
    unique: list[DiscoveredBusiness] = []
    for item in sorted(items, key=lambda x: x.distance_m):
        if item.provider_id in seen_ids:
            continue
        sig = f"{item.name.strip().lower()}|{round(item.lat, 4)}|{round(item.lng, 4)}"
        if sig in seen_sigs:
            continue
        seen_ids.add(item.provider_id)
        seen_sigs.add(sig)
        unique.append(item)
    return unique


class MapDiscoveryProvider(ABC):
    @abstractmethod
    async def search_nearby(
        self, req: NearbyBusinessesRequest, profile_key: str
    ) -> tuple[list[DiscoveredBusiness], str, str, str]:
        ...


class OverpassDiscoveryProvider(MapDiscoveryProvider):
    """OpenStreetMap Overpass API provider with valid syntax, adaptive broad fallback, retries & zero fake data."""

    async def _run_overpass_ql(self, query: str) -> tuple[list[dict[str, Any]] | None, bool, str]:
        global _LAST_OVERPASS_CALL_TS
        headers = {
            "User-Agent": "WHATIF-360-Business-Simulator/1.0 (https://whatif-simulator.local)",
        }

        async with _OVERPASS_LOCK:
            elapsed = time.monotonic() - _LAST_OVERPASS_CALL_TS
            if elapsed < OVERPASS_MIN_INTERVAL_SEC:
                await asyncio.sleep(OVERPASS_MIN_INTERVAL_SEC - elapsed)
            _LAST_OVERPASS_CALL_TS = time.monotonic()

            rate_limited = False
            last_error = ""
            now_ts = time.monotonic()
            candidates = [u for u in _MIRROR_ORDER if _MIRROR_COOLDOWN.get(u, 0.0) <= now_ts]
            if not candidates:
                # All mirrors cooled down: probe only top 2 mirrors quickly before Photon OSM fallback
                candidates = list(_MIRROR_ORDER[:2])

            async with httpx.AsyncClient(
                timeout=httpx.Timeout(11.0, connect=3.2),
                headers=headers,
            ) as client:
                for endpoint in candidates:
                    try:
                        resp = await client.post(endpoint, data={"data": query})

                        if resp.status_code == 429:
                            rate_limited = True
                            _MIRROR_COOLDOWN[endpoint] = time.monotonic() + 90.0
                            last_error = f"429 Too Many Requests from {endpoint}"
                            continue
                        if resp.status_code == 400:
                            last_error = f"400 Bad Overpass QL on {endpoint}: {resp.text[:160]}"
                            continue
                        if resp.status_code in {403, 500, 502, 503, 504}:
                            _MIRROR_COOLDOWN[endpoint] = time.monotonic() + 75.0
                            last_error = f"HTTP {resp.status_code} from {endpoint}"
                            continue
                        resp.raise_for_status()
                        payload = resp.json()

                        remark = str(payload.get("remark") or "")
                        elements = payload.get("elements", [])
                        if remark and not elements:
                            last_error = f"Overpass remark from {endpoint}: {remark}"
                            continue
                        _MIRROR_COOLDOWN.pop(endpoint, None)
                        if _MIRROR_ORDER[0] != endpoint and endpoint in _MIRROR_ORDER:
                            _MIRROR_ORDER.remove(endpoint)
                            _MIRROR_ORDER.insert(0, endpoint)
                        return elements, False, ""
                    except (httpx.TimeoutException, httpx.TransportError) as exc:
                        _MIRROR_COOLDOWN[endpoint] = time.monotonic() + 90.0
                        last_error = f"{type(exc).__name__} on {endpoint}"
                        continue
                    except Exception as exc:
                        last_error = str(exc)
                        continue

        return None, rate_limited, last_error

    async def _photon_osm_fallback(
        self, req: NearbyBusinessesRequest, profile_key: str, safe_radius: int
    ) -> list[DiscoveredBusiness]:
        """Free official Photon OpenStreetMap POI search when Overpass public mirrors return 502/504/Timeout."""
        cfg = get_category_cfg(profile_key)
        d_lat = (safe_radius + 250) / 111320.0
        d_lng = (safe_radius + 250) / (111320.0 * max(0.25, abs(math.cos(math.radians(req.lat)))))
        bbox = f"{req.lng - d_lng:.5f},{req.lat - d_lat:.5f},{req.lng + d_lng:.5f},{req.lat + d_lat:.5f}"

        queries: list[str] = []
        for cand in [
            req.business_type.strip(),
            *cfg.get("keywords", [])[:2],
            *[v.replace("_", " ") for _, v in cfg.get("osm_indirect", [])[:2] if v != "*"],
            *[v.replace("_", " ") for _, v in cfg.get("osm_related", [])[:1] if v != "*"],
        ]:
            c_clean = str(cand).strip()
            if c_clean and c_clean.lower() not in {q.lower() for q in queries}:
                queries.append(c_clean)
            if len(queries) >= 4:
                break
        if not queries:
            queries = ["shop"]

        headers = {"User-Agent": "WHATIF-360-Business-Simulator/1.0 (https://whatif-simulator.local)"}
        tokens = extract_search_tokens(req.business_type, req.business_description)

        async def _query_one(client: httpx.AsyncClient, q_text: str) -> list[dict[str, Any]]:
            try:
                r = await client.get(
                    PHOTON_URL,
                    params={"q": q_text, "lat": req.lat, "lon": req.lng, "bbox": bbox, "limit": 30},
                )
                if r.status_code != 200:
                    return []
                return list(r.json().get("features") or [])
            except Exception:
                return []

        async with httpx.AsyncClient(timeout=httpx.Timeout(6.5, connect=3.0), headers=headers) as client:
            batches = await asyncio.gather(*[_query_one(client, q) for q in queries])
            total_hits = sum(len(b) for b in batches)
            if total_hits == 0:
                batches = await asyncio.gather(
                    *[_query_one(client, q) for q in ("shop", "market", "restaurant", "medical")]
                )

        results: list[DiscoveredBusiness] = []
        allowed_keys = {"amenity", "shop", "tourism", "leisure", "craft", "healthcare", "office"}
        for feats in batches:
            for feat in feats:
                coords = (feat.get("geometry") or {}).get("coordinates") or []
                if len(coords) < 2:
                    continue
                f_lng, f_lat = float(coords[0]), float(coords[1])
                dist = haversine_m(req.lat, req.lng, f_lat, f_lng)
                if dist > safe_radius + 100:
                    continue
                props = feat.get("properties") or {}
                osm_key = str(props.get("osm_key") or "").lower()
                osm_val = str(props.get("osm_value") or "").lower()
                if osm_key not in allowed_keys:
                    continue
                tags: dict[str, Any] = {
                    osm_key: osm_val,
                    "name": props.get("name"),
                    "addr:housenumber": props.get("housenumber"),
                    "addr:street": props.get("street"),
                    "addr:suburb": props.get("district") or props.get("locality"),
                    "addr:city": props.get("city"),
                    "addr:postcode": props.get("postcode"),
                }
                classification, cat_label = _classify_osm_tags(tags, profile_key, req.business_type, tokens)
                name = _extract_poi_name(tags, cat_label, props.get("osm_id") or abs(hash((f_lat, f_lng))))
                if not name:
                    continue
                if not req.include_suppliers and classification == CompetitorClassification.SUPPLIER:
                    continue
                osm_t = str(props.get("osm_type") or "N").upper()
                t_word = {"N": "node", "W": "way", "R": "relation"}.get(osm_t, "node")
                results.append(
                    DiscoveredBusiness(
                        provider_id=f"osm:{t_word}/{props.get('osm_id') or int(abs(f_lat * 1e6))}",
                        provider="openstreetmap_photon",
                        name=name,
                        category=cat_label,
                        classification=classification,
                        address=_format_osm_address(tags),
                        lat=f_lat,
                        lng=f_lng,
                        distance_m=dist,
                        rating=None,
                        review_count=None,
                        opening_hours=None,
                        website=None,
                        phone=None,
                        business_status="OPERATIONAL",
                        photos=[],
                        public_price_note=None,
                    )
                )
        return _deduplicate_businesses(results)

    def _parse_elements(
        self,
        elements: list[dict[str, Any]],
        req: NearbyBusinessesRequest,
        profile_key: str,
        safe_radius: int,
    ) -> list[DiscoveredBusiness]:
        tokens = extract_search_tokens(req.business_type, req.business_description)
        results: list[DiscoveredBusiness] = []
        for el in elements:
            tags = el.get("tags") or {}
            el_lat = el.get("lat") or (el.get("center") or {}).get("lat")
            el_lng = el.get("lon") or (el.get("center") or {}).get("lon")
            if el_lat is None or el_lng is None:
                continue
            dist = haversine_m(req.lat, req.lng, float(el_lat), float(el_lng))
            if dist > safe_radius + 100:
                continue
            classification, cat_label = _classify_osm_tags(tags, profile_key, req.business_type, tokens)
            name = _extract_poi_name(tags, cat_label, el.get("id"))
            if not name:
                continue
            if not req.include_suppliers and classification == CompetitorClassification.SUPPLIER:
                continue

            results.append(
                DiscoveredBusiness(
                    provider_id=f"osm:{el.get('type', 'node')}/{el.get('id')}",
                    provider="openstreetmap_overpass",
                    name=name,
                    category=cat_label,
                    classification=classification,
                    address=_format_osm_address(tags),
                    lat=float(el_lat),
                    lng=float(el_lng),
                    distance_m=dist,
                    rating=None,
                    review_count=None,
                    opening_hours=tags.get("opening_hours"),
                    website=tags.get("website") or tags.get("contact:website"),
                    phone=tags.get("phone") or tags.get("contact:phone"),
                    business_status="OPERATIONAL" if not tags.get("disused:shop") else "UNKNOWN",
                    photos=[],
                    public_price_note=None,
                )
            )
        return _deduplicate_businesses(results)

    async def search_nearby(
        self, req: NearbyBusinessesRequest, profile_key: str
    ) -> tuple[list[DiscoveredBusiness], str, str, str]:
        safe_radius = min(MAX_ALLOWED_RADIUS_M, max(250, req.radius_m))
        query = _build_overpass_query(
            req.lat, req.lng, safe_radius, profile_key, req.business_type, req.business_description
        )
        elements, rate_limited, last_error = await self._run_overpass_ql(query)

        if elements is None:
            photon_items = await self._photon_osm_fallback(req, profile_key, safe_radius)
            if photon_items:
                return (
                    photon_items,
                    "openstreetmap_photon",
                    (
                        f"Overpass mirrors were temporarily busy ({last_error or 'timeout'}); "
                        f"retrieved {len(photon_items)} real OpenStreetMap businesses within {safe_radius} m via Photon OSM spatial index."
                    ),
                    "live",
                )
            area_key = f"{round(req.lat, 2)}:{round(req.lng, 2)}:{profile_key}"
            area_hit = _AREA_CACHE.get(area_key)
            if area_hit and area_hit[0] > time.time() and area_hit[1]:
                recomputed = []
                for b in area_hit[1]:
                    dist = haversine_m(req.lat, req.lng, b.lat, b.lng)
                    if dist <= safe_radius + 100:
                        recomputed.append(b.model_copy(update={"distance_m": dist}))
                if recomputed:
                    recomputed.sort(key=lambda x: x.distance_m)
                    return (
                        recomputed,
                        "openstreetmap_cached_area",
                        (
                            f"Overpass mirrors were temporarily busy ({last_error or 'timeout'}); "
                            f"showing {len(recomputed)} previously retrieved OpenStreetMap businesses for this neighborhood."
                        ),
                        "live",
                    )
            if rate_limited:
                return (
                    [],
                    "openstreetmap_overpass_rate_limited",
                    f"Overpass API rate limit reached ({last_error}); zero businesses fabricated. Retry shortly.",
                    "rate_limited",
                )
            return (
                [],
                "openstreetmap_overpass_unavailable",
                f"Overpass API unreachable ({last_error or 'network error'}); zero businesses fabricated.",
                "provider_error",
            )

        deduped = self._parse_elements(elements, req, profile_key, safe_radius)

        # Adaptive fallback: if targeted tags returned 0 businesses, scan all nearby mapped shops/amenities!
        used_fallback = False
        if len(deduped) == 0:
            broad_q = _build_broad_fallback_query(req.lat, req.lng, safe_radius)
            broad_els, _, _ = await self._run_overpass_ql(broad_q)
            if broad_els:
                deduped = self._parse_elements(broad_els, req, profile_key, max(safe_radius, 5000))
                used_fallback = True
            if len(deduped) == 0:
                photon_items = await self._photon_osm_fallback(req, profile_key, safe_radius)
                if photon_items:
                    deduped = photon_items
                    used_fallback = True

        if deduped:
            area_key = f"{round(req.lat, 2)}:{round(req.lng, 2)}:{profile_key}"
            _AREA_CACHE[area_key] = (time.time() + 1800.0, list(deduped))

        status = "live" if deduped else "empty"
        if not deduped:
            disclaimer = (
                f"0 businesses are mapped in OpenStreetMap within {safe_radius} m of this pin. "
                "Try expanding search radius to 5 km / 10 km or moving the pin toward the city commercial center."
            )
        elif used_fallback:
            disclaimer = (
                f"Specific category tags had 0 matches; broad OpenStreetMap commercial scan found {len(deduped)} nearby businesses. "
                "Coverage reflects volunteer-mapped POIs."
            )
        else:
            disclaimer = (
                f"Discovered {len(deduped)} OpenStreetMap businesses within {safe_radius} m via Overpass API. "
                "Coverage reflects volunteer-mapped POIs and does not guarantee 100% of operating businesses."
            )
        return deduped, "openstreetmap_overpass", disclaimer, status


def get_discovery_provider() -> MapDiscoveryProvider:
    return OverpassDiscoveryProvider()


async def discover_nearby_businesses(req: NearbyBusinessesRequest) -> NearbyBusinessesResponse:
    settings = get_settings()
    safe_radius = min(MAX_ALLOWED_RADIUS_M, max(250, req.radius_m))
    cat_map = map_business_categories(req.business_type, req.business_description)
    now = time.time()
    cache_key = (
        f"{round(req.lat, 4)}:{round(req.lng, 4)}:{safe_radius}:{cat_map.normalized_key}:"
        f"{req.business_type.strip().lower()}:{req.include_suppliers}:{settings.active_map_provider}"
    )

    cached_entry = _DISCOVERY_CACHE.get(cache_key)
    if cached_entry and cached_entry[0] > now:
        _, items, provider, retrieved_at, disclaimer, q_status = cached_entry
        is_cached = True
    elif cache_key in _IN_FLIGHT_DISCOVERY:
        items, provider, retrieved_at, disclaimer, q_status = await _IN_FLIGHT_DISCOVERY[cache_key]
        is_cached = True
    else:
        loop = asyncio.get_running_loop()
        fut: asyncio.Future = loop.create_future()
        _IN_FLIGHT_DISCOVERY[cache_key] = fut
        try:
            provider_impl = get_discovery_provider()
            items, provider, disclaimer, q_status = await provider_impl.search_nearby(req, cat_map.normalized_key)
            retrieved_at = datetime.now(timezone.utc).isoformat()
            if q_status in {"live", "empty"}:
                _DISCOVERY_CACHE[cache_key] = (
                    now + settings.discovery_cache_ttl_seconds,
                    items,
                    provider,
                    retrieved_at,
                    disclaimer,
                    q_status,
                )
            if not fut.done():
                fut.set_result((items, provider, retrieved_at, disclaimer, q_status))
            is_cached = False
        finally:
            _IN_FLIGHT_DISCOVERY.pop(cache_key, None)

    start = (req.page - 1) * req.page_size
    end = start + req.page_size
    page_items = items[start:end]

    return NearbyBusinessesResponse(
        center_lat=req.lat,
        center_lng=req.lng,
        radius_m=safe_radius,
        business_type=req.business_type,
        category_mapping=cat_map,
        total_discovered=len(items),
        page=req.page,
        page_size=req.page_size,
        has_more=end < len(items),
        provider=provider,
        retrieved_at_utc=retrieved_at,
        cached=is_cached,
        query_status=q_status,
        openstreetmap_attribution=OSM_ATTRIBUTION,
        coverage_disclaimer=disclaimer,
        businesses=page_items,
    )
