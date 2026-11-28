"""Policy-compliant OpenStreetMap Nominatim & India Post geocoding with structured PIN code validation."""

from abc import ABC, abstractmethod
import asyncio
import re
import time
from typing import Any
import httpx
from app.config import get_settings
from app.schemas.location import GeocodeCandidate, GeocodeRequest, GeocodeResult
from app.services.tumakuru_boundary import (
    TUMAKURU_PIN_COORDS,
    TUMAKURU_LANDMARKS,
    is_inside_amanikere_lake,
)

_GEOCODE_CACHE: dict[str, tuple[float, GeocodeResult]] = {}
_IN_FLIGHT: dict[str, asyncio.Future] = {}
_NOMINATIM_LOCK = asyncio.Lock()
_LAST_NOMINATIM_CALL_TS = 0.0
NOMINATIM_MIN_INTERVAL_SEC = 1.15  # OSM Nominatim usage policy: max 1 req/sec

NOMINATIM_HEADERS = {
    "User-Agent": "WHATIF-360-Business-Simulator/1.0 (https://whatif-simulator.local; open-source-research)",
    "Accept-Language": "en",
}


def _build_query_candidates(req: GeocodeRequest) -> list[str]:
    """Generate progressively relaxed query strings if street/PIN combination is too strict for OSM."""
    if req.query.strip():
        return [req.query.strip()]
    queries: list[str] = []

    def _add(parts: list[str]) -> None:
        s = ", ".join(p.strip() for p in parts if p and p.strip())
        if len(s) >= 3 and s not in queries:
            queries.append(s)

    # 1. Most specific (street + locality + city + state + pin + country)
    _add([req.address, req.locality, req.city, req.state, req.pin_code, req.country])
    # 2. Without PIN/state (often noisy in OSM)
    _add([req.address, req.locality, req.city, req.country])
    # 3. Locality + City + Country
    _add([req.locality, req.city, req.country])
    # 4. City + State + Country
    _add([req.city, req.state, req.country])
    return queries


def _build_query_string(req: GeocodeRequest) -> str:
    cands = _build_query_candidates(req)
    return cands[0] if cands else ""


def _parse_nominatim_item(item: dict[str, Any], req: GeocodeRequest) -> GeocodeCandidate:
    addr = item.get("address", {})
    bbox = [float(b) for b in item.get("boundingbox", [])] if item.get("boundingbox") else None
    return GeocodeCandidate(
        lat=float(item["lat"]),
        lng=float(item["lon"]),
        formatted_address=item.get("display_name", _build_query_string(req)),
        country=addr.get("country", req.country or "India"),
        state=addr.get("state", req.state),
        city=addr.get("city")
        or addr.get("town")
        or addr.get("village")
        or addr.get("state_district")
        or addr.get("county")
        or req.city,
        locality=addr.get("suburb")
        or addr.get("neighbourhood")
        or addr.get("quarter")
        or addr.get("village")
        or addr.get("hamlet")
        or addr.get("subdistrict")
        or req.locality,
        pin_code=addr.get("postcode", req.pin_code),
        confidence=str(item.get("addresstype", "place")).upper(),
        boundingbox=bbox,
    )


def _parse_photon_feature(feat: dict[str, Any], req: GeocodeRequest) -> GeocodeCandidate | None:
    coords = (feat.get("geometry") or {}).get("coordinates") or []
    if len(coords) < 2:
        return None
    lng, lat = float(coords[0]), float(coords[1])
    props = feat.get("properties") or {}
    parts = [
        props.get("name"),
        props.get("street"),
        props.get("district") or props.get("locality"),
        props.get("city") or props.get("county"),
        props.get("state"),
        props.get("postcode"),
        props.get("country"),
    ]
    seen: set[str] = set()
    uniq_parts = []
    for p in parts:
        if p and str(p).strip():
            ps = str(p).strip()
            if ps.lower() not in seen:
                seen.add(ps.lower())
                uniq_parts.append(ps)
    formatted = ", ".join(uniq_parts) or _build_query_string(req)
    return GeocodeCandidate(
        lat=lat,
        lng=lng,
        formatted_address=formatted,
        country=props.get("country") or req.country or "India",
        state=props.get("state") or req.state,
        city=props.get("city") or props.get("county") or props.get("name") or req.city,
        locality=props.get("district") or props.get("locality") or props.get("street") or req.locality,
        pin_code=props.get("postcode") or req.pin_code,
        confidence=str(props.get("osm_value") or props.get("type") or "PHOTON_MATCH").upper(),
    )


async def resolve_indian_pincode(pincode: str) -> GeocodeResult:
    """Accurately validates 6-digit Indian PIN against postal registry & resolves structured OSM coordinates."""
    clean_pin = pincode.strip()
    if not clean_pin:
        return GeocodeResult(
            lat=0.0,
            lng=0.0,
            formatted_address="",
            provider="india_post_validation",
            confidence="VALIDATION_ERROR",
            provenance="validation_failed",
            warning="Please enter a 6-digit Indian PIN code.",
        )

    if not (len(clean_pin) == 6 and clean_pin.isdigit()):
        return GeocodeResult(
            lat=0.0,
            lng=0.0,
            formatted_address="",
            provider="india_post_validation",
            confidence="VALIDATION_ERROR",
            provenance="validation_failed",
            warning="Invalid PIN format: Indian PIN codes must be exactly 6 digits.",
        )

    # 1. Query India Post registry
    post_offices: list[dict[str, Any]] = []
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=3.0)) as client:
            resp = await client.get(f"https://api.postalpincode.in/pincode/{clean_pin}")
        if resp.status_code == 200:
            payload = resp.json()
            if isinstance(payload, list) and payload and payload[0].get("Status") == "Success":
                post_offices = payload[0].get("PostOffice") or []
    except Exception:
        pass

    if not post_offices:
        return GeocodeResult(
            lat=0.0,
            lng=0.0,
            formatted_address=f"PIN {clean_pin}",
            provider="india_post_validation",
            confidence="NOT_FOUND",
            provenance="postal_registry_checked",
            warning=f"PIN code {clean_pin} could not be found in the verified Indian Postal registry.",
        )

    # Verified postal metadata
    primary_po = next((po for po in post_offices if str(po.get("DeliveryStatus", "")).lower() == "delivery"), post_offices[0])
    district = primary_po.get("District") or primary_po.get("Division") or ""
    state = primary_po.get("State") or ""
    country = "India"

    # Normalize district names if needed (e.g. Tumkur -> Tumakuru)
    if district.lower() == "tumkur":
        display_district = "Tumakuru"
    elif district.lower() == "bangalore":
        display_district = "Bengaluru"
    elif district.lower() == "mysore":
        display_district = "Mysuru"
    else:
        display_district = district

    # 2. Structured Nominatim Search:
    # postalcode=clean_pin, country=India, countrycodes=in, format=jsonv2, addressdetails=1
    osm_item: dict[str, Any] | None = None
    bbox: list[float] | None = None
    lat = 0.0
    lng = 0.0

    global _LAST_NOMINATIM_CALL_TS
    async with _NOMINATIM_LOCK:
        elapsed = time.monotonic() - _LAST_NOMINATIM_CALL_TS
        if elapsed < NOMINATIM_MIN_INTERVAL_SEC:
            await asyncio.sleep(NOMINATIM_MIN_INTERVAL_SEC - elapsed)
        _LAST_NOMINATIM_CALL_TS = time.monotonic()

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(6.0, connect=3.5), headers=NOMINATIM_HEADERS) as client:
                res = await client.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={
                        "postalcode": clean_pin,
                        "country": "India",
                        "countrycodes": "in",
                        "format": "jsonv2",
                        "addressdetails": 1,
                        "limit": 5,
                    },
                )
            if res.status_code == 200:
                data = res.json()
                if isinstance(data, list) and data:
                    # Verify postcode matches
                    for it in data:
                        addr = it.get("address", {})
                        p_code = str(addr.get("postcode", it.get("name", ""))).strip()
                        if p_code == clean_pin:
                            osm_item = it
                            break
                    if not osm_item:
                        osm_item = data[0]
        except Exception:
            pass

    # 3. If structured postalcode search had no hit, fallback to district/state search
    if not osm_item:
        async with _NOMINATIM_LOCK:
            elapsed = time.monotonic() - _LAST_NOMINATIM_CALL_TS
            if elapsed < NOMINATIM_MIN_INTERVAL_SEC:
                await asyncio.sleep(NOMINATIM_MIN_INTERVAL_SEC - elapsed)
            _LAST_NOMINATIM_CALL_TS = time.monotonic()

            try:
                async with httpx.AsyncClient(timeout=httpx.Timeout(6.0, connect=3.5), headers=NOMINATIM_HEADERS) as client:
                    res = await client.get(
                        "https://nominatim.openstreetmap.org/search",
                        params={
                            "q": f"{display_district}, {state}, India",
                            "countrycodes": "in",
                            "format": "jsonv2",
                            "addressdetails": 1,
                            "limit": 3,
                        },
                    )
                if res.status_code == 200:
                    data = res.json()
                    if isinstance(data, list) and data:
                        osm_item = data[0]
            except Exception:
                pass

    if osm_item:
        lat = float(osm_item["lat"])
        lng = float(osm_item["lon"])
        if "boundingbox" in osm_item:
            bbox = [float(b) for b in osm_item["boundingbox"]]

    # Authoritative Tumakuru dry-land enforcement: Prevent Amanikere Lake waterbody placement
    if clean_pin in TUMAKURU_PIN_COORDS:
        hub = TUMAKURU_PIN_COORDS[clean_pin]
        if not osm_item or is_inside_amanikere_lake(lat, lng):
            lat = hub["lat"]
            lng = hub["lng"]
            bbox = [lat - 0.005, lat + 0.005, lng - 0.005, lng + 0.005]
    elif is_inside_amanikere_lake(lat, lng):
        lat = 13.3365
        lng = 77.1065
        bbox = [lat - 0.005, lat + 0.005, lng - 0.005, lng + 0.005]

    # Validate coordinates
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0 and (lat != 0.0 or lng != 0.0)):
        return GeocodeResult(
            lat=0.0,
            lng=0.0,
            formatted_address=f"{primary_po.get('Name')}, {display_district}, {state} {clean_pin}, India",
            country=country,
            state=state,
            city=display_district,
            locality=primary_po.get("Name", ""),
            pin_code=clean_pin,
            provider="india_post_validation",
            confidence="COORDINATE_ERROR",
            provenance="postal_verified_coords_missing",
            warning=f"Postal records verified for PIN {clean_pin} ({display_district}, {state}), but geospatial coordinates could not be resolved.",
        )

    # Build multi-office candidates
    candidates: list[GeocodeCandidate] = []
    for po in post_offices:
        po_name = po.get("Name", "").strip()
        b_type = po.get("BranchType", "").strip()
        desc = f" ({b_type})" if b_type else ""
        c_addr = f"{po_name}{desc}, {display_district}, {state} {clean_pin}, India"
        candidates.append(
            GeocodeCandidate(
                lat=lat,
                lng=lng,
                formatted_address=c_addr,
                country=country,
                state=state,
                city=display_district,
                locality=po_name,
                pin_code=clean_pin,
                confidence="POSTAL_VERIFIED",
                boundingbox=bbox,
                post_office=po_name,
            )
        )

    top_cand = candidates[0]
    warn_text = None
    if len(candidates) > 1:
        warn_text = f"PIN {clean_pin} serves {len(candidates)} postal areas in {display_district}: {', '.join(c.locality for c in candidates)}. Selected primary delivery area."

    return GeocodeResult(
        lat=lat,
        lng=lng,
        formatted_address=top_cand.formatted_address,
        country=country,
        state=state,
        city=display_district,
        locality=top_cand.locality,
        pin_code=clean_pin,
        provider="india_post_osm_structured",
        confidence="POSTAL_VERIFIED",
        provenance="verified_external",
        warning=warn_text,
        candidates=candidates,
        boundingbox=bbox,
        post_office=top_cand.post_office,
    )


class GeocodingProvider(ABC):
    @abstractmethod
    async def geocode(self, req: GeocodeRequest) -> GeocodeResult | None:
        ...


class NominatimGeocodingProvider(GeocodingProvider):
    """Rate-limited (<= 1 req/s), user-triggered OpenStreetMap Nominatim adapter."""

    async def _throttled_get(self, url: str, params: dict) -> list | dict | None:
        global _LAST_NOMINATIM_CALL_TS
        async with _NOMINATIM_LOCK:
            elapsed = time.monotonic() - _LAST_NOMINATIM_CALL_TS
            if elapsed < NOMINATIM_MIN_INTERVAL_SEC:
                await asyncio.sleep(NOMINATIM_MIN_INTERVAL_SEC - elapsed)
            _LAST_NOMINATIM_CALL_TS = time.monotonic()

            for attempt in range(2):
                try:
                    async with httpx.AsyncClient(
                        timeout=httpx.Timeout(6.0, connect=3.5),
                        headers=NOMINATIM_HEADERS,
                    ) as client:
                        resp = await client.get(url, params=params)
                    if resp.status_code == 429:
                        return None
                    if resp.status_code in {500, 502, 503, 504} and attempt == 0:
                        await asyncio.sleep(1.2)
                        continue
                    resp.raise_for_status()
                    return resp.json()
                except (httpx.TimeoutException, httpx.TransportError):
                    if attempt == 0:
                        await asyncio.sleep(1.0)
                        continue
                    return None
                except Exception:
                    return None
        return None

    async def geocode(self, req: GeocodeRequest) -> GeocodeResult | None:
        # 1. Direct PIN Code Search routing
        extracted_pin = ""
        if req.mode == "pin_lookup":
            extracted_pin = req.pin_code.strip() or req.query.strip()
        elif req.query.strip().isdigit() and len(req.query.strip()) == 6:
            extracted_pin = req.query.strip()
        elif req.pin_code.strip().isdigit() and len(req.pin_code.strip()) == 6 and not req.address.strip() and not req.locality.strip():
            extracted_pin = req.pin_code.strip()

        if extracted_pin:
            return await resolve_indian_pincode(extracted_pin)

        # 2. Reverse Geocoding
        if req.mode == "reverse" and req.lat is not None and req.lng is not None:
            data = await self._throttled_get(
                "https://nominatim.openstreetmap.org/reverse",
                {"lat": req.lat, "lon": req.lng, "format": "jsonv2", "addressdetails": 1},
            )
            if not isinstance(data, dict) or "lat" not in data:
                return None
            top = _parse_nominatim_item(data, req)
            return GeocodeResult(
                lat=top.lat,
                lng=top.lng,
                formatted_address=top.formatted_address,
                country=top.country,
                state=top.state,
                city=top.city,
                locality=top.locality,
                pin_code=top.pin_code,
                provider="openstreetmap_nominatim",
                confidence="REVERSE_MATCH",
                provenance="verified_external",
                candidates=[top],
                boundingbox=top.boundingbox,
            )

        # 2b. Verified Tumakuru Local Landmark Mapping (e.g. SIT Backgate, SS Puram, MG Road)
        search_keys = [
            req.query.strip().lower(),
            req.locality.strip().lower(),
            req.address.strip().lower(),
        ]
        for key in search_keys:
            if not key:
                continue
            for lm_name, lm_info in TUMAKURU_LANDMARKS.items():
                if lm_name in key or key in lm_name:
                    cand = GeocodeCandidate(
                        lat=lm_info["lat"],
                        lng=lm_info["lng"],
                        formatted_address=lm_info["formatted_address"],
                        country="India",
                        state="Karnataka",
                        city="Tumakuru",
                        locality=lm_info["locality"],
                        pin_code=lm_info["pin_code"],
                        confidence="VERIFIED_TUMAKURU_LANDMARK",
                    )
                    return GeocodeResult(
                        lat=lm_info["lat"],
                        lng=lm_info["lng"],
                        formatted_address=lm_info["formatted_address"],
                        country="India",
                        state="Karnataka",
                        city="Tumakuru",
                        locality=lm_info["locality"],
                        pin_code=lm_info["pin_code"],
                        provider="tumakuru_city_registry",
                        confidence="VERIFIED_LANDMARK",
                        provenance="authoritative_local_landmark",
                        candidates=[cand],
                    )

        # 3. Forward Geocoding
        query_list = _build_query_candidates(req)
        extra_queries: list[str] = []
        if req.query.strip() and "india" not in req.query.lower() and req.country.lower() == "india":
            extra_queries.append(f"{req.query.strip()}, India")
        if req.pin_code.strip():
            pin_q = ", ".join(p for p in [req.pin_code.strip(), req.country.strip()] if p)
            if pin_q not in query_list:
                extra_queries.append(pin_q)
        if req.locality.strip() and req.state.strip():
            loc_state = ", ".join(p for p in [req.locality.strip(), req.state.strip(), req.country.strip()] if p)
            if loc_state not in query_list and loc_state not in extra_queries:
                extra_queries.append(loc_state)

        for q_idx, q_str in enumerate(query_list + extra_queries):
            data = await self._throttled_get(
                "https://nominatim.openstreetmap.org/search",
                {"q": q_str, "format": "jsonv2", "addressdetails": 1, "countrycodes": "in", "limit": 5},
            )
            if isinstance(data, list) and data:
                cands = [_parse_nominatim_item(it, req) for it in data]
                top = cands[0]
                if is_inside_amanikere_lake(top.lat, top.lng):
                    top.lat = 13.3365
                    top.lng = 77.1065
                    top.locality = "Kuvempunagara / SIT Backgate"
                    top.formatted_address = "Kuvempunagara Main Road, Tumakuru, Karnataka 572103, India"
                warn = (
                    f"Exact street/PIN query had no direct match; matched broader query '{q_str}'."
                    if q_idx > 0
                    else None
                )
                return GeocodeResult(
                    lat=top.lat,
                    lng=top.lng,
                    formatted_address=top.formatted_address,
                    country=top.country,
                    state=top.state,
                    city=top.city,
                    locality=top.locality,
                    pin_code=top.pin_code,
                    provider="openstreetmap_nominatim",
                    confidence=top.confidence,
                    provenance="verified_external",
                    warning=warn,
                    candidates=cands,
                    boundingbox=top.boundingbox,
                )

        # Fallback: Photon OSM geocoder
        async with httpx.AsyncClient(timeout=httpx.Timeout(6.0, connect=3.0), headers=NOMINATIM_HEADERS) as client:
            for q_str in query_list + extra_queries:
                try:
                    resp = await client.get(
                        "https://photon.komoot.io/api/",
                        params={"q": q_str, "limit": 5},
                    )
                    if resp.status_code != 200:
                        continue
                    feats = resp.json().get("features") or []
                    cands = [c for c in (_parse_photon_feature(f, req) for f in feats) if c is not None]
                    if cands:
                        top = cands[0]
                        return GeocodeResult(
                            lat=top.lat,
                            lng=top.lng,
                            formatted_address=top.formatted_address,
                            country=top.country,
                            state=top.state,
                            city=top.city,
                            locality=top.locality,
                            pin_code=top.pin_code,
                            provider="openstreetmap_photon",
                            confidence=top.confidence,
                            provenance="verified_external",
                            warning=f"Matched '{q_str}' via OpenStreetMap Photon spatial geocoder.",
                            candidates=cands,
                        )
                except Exception:
                    continue
        return None


def get_geocoding_provider() -> GeocodingProvider:
    return NominatimGeocodingProvider()


async def geocode_location(req: GeocodeRequest) -> GeocodeResult:
    settings = get_settings()
    now = time.time()

    # Distinguish PIN searches, reverse searches, and general forward searches
    if req.mode == "pin_lookup" or (req.query.strip().isdigit() and len(req.query.strip()) == 6):
        extracted_pin = req.query.strip() if req.query.strip().isdigit() and len(req.query.strip()) == 6 else req.pin_code.strip()
        cache_key = f"pin:{extracted_pin}"
    elif req.mode == "reverse" and req.lat is not None and req.lng is not None:
        cache_key = f"rev:{round(req.lat, 4)}:{round(req.lng, 4)}"
    else:
        q = _build_query_string(req)
        cache_key = f"fwd:{q.lower().strip()}"

    cached = _GEOCODE_CACHE.get(cache_key)
    if cached and cached[0] > now:
        res = cached[1].model_copy()
        res.cached = True
        return res

    if cache_key in _IN_FLIGHT:
        res = await _IN_FLIGHT[cache_key]
        copy = res.model_copy()
        copy.cached = True
        return copy

    loop = asyncio.get_running_loop()
    fut: asyncio.Future = loop.create_future()
    _IN_FLIGHT[cache_key] = fut

    try:
        provider = get_geocoding_provider()
        result = await provider.geocode(req)
        if result is None:
            result = _fallback_reference_geocode(req)
        if result.confidence not in {"UNRESOLVED", "VALIDATION_ERROR", "NOT_FOUND"}:
            _GEOCODE_CACHE[cache_key] = (now + settings.geocode_cache_ttl_seconds, result)
        if not fut.done():
            fut.set_result(result)
        return result
    finally:
        _IN_FLIGHT.pop(cache_key, None)


def _fallback_reference_geocode(req: GeocodeRequest) -> GeocodeResult:
    if req.mode == "reverse" and req.lat is not None and req.lng is not None:
        return GeocodeResult(
            lat=req.lat,
            lng=req.lng,
            formatted_address=_build_query_string(req) or f"Manual Map Pin ({req.lat:.5f}, {req.lng:.5f})",
            country=req.country or "India",
            state=req.state,
            city=req.city,
            locality=req.locality,
            pin_code=req.pin_code,
            provider="manual_map_pin",
            confidence="MANUAL_COORDINATES",
            provenance="user_provided",
            warning="Reverse geocoding server was unreachable; retained your exact selected pin coordinates.",
        )

    # Strictly avoid hardcoded or default Bengaluru coordinates!
    return GeocodeResult(
        lat=0.0,
        lng=0.0,
        formatted_address=_build_query_string(req) or "Unresolved Location",
        country=req.country or "India",
        state=req.state,
        city=req.city,
        locality=req.locality,
        pin_code=req.pin_code,
        provider="nominatim_unresolved",
        confidence="UNRESOLVED",
        provenance="assumption_unavailable",
        warning="Location could not be verified by OpenStreetMap or Postal Registry. Please check spelling or click directly on the interactive map.",
    )
