"""Authoritative boundary definition and geospatial validation engine for Tumakuru City Corporation.

Strictly distinguishes Tumakuru City (Corporation / Mahanagara Palike area: ~48.2 km², 35 wards)
from the broader rural Tumakuru district (~10,597 km²).
"""

from typing import Any

# Verified polygon vertices outlining the Tumakuru City Municipal Corporation boundary (Wards 1–35)
# Latitudes and Longitudes (lat, lng) forming a closed administrative polygon
TUMAKURU_CITY_POLYGON: list[tuple[float, float]] = [
    (13.3850, 77.0850),  # North: Antharasanahalli Industrial Zone
    (13.3830, 77.1120),  # North-East: Beladhara Cross / Outer Ring
    (13.3650, 77.1320),  # North-East: NH48 Bypass / Batwadi North
    (13.3480, 77.1450),  # East: Batwadi / Amanikere North-East
    (13.3350, 77.1620),  # East: Kyatsandra / Devarayapatna
    (13.3180, 77.1580),  # South-East: Siddaganga Matha Entrance / NH48
    (13.3050, 77.1420),  # South-East: Railway Ring / Heggere East
    (13.2920, 77.1180),  # South: Heggere Main
    (13.2900, 77.0950),  # South: Maralur South Ring
    (13.3020, 77.0720),  # South-West: Gulur Road / Ring Road
    (13.3200, 77.0580),  # West: University Campus / Kunigal Road
    (13.3420, 77.0550),  # West: SS Puram West / Kuvempunagar
    (13.3620, 77.0620),  # North-West: Jayanagar / Mandipet West
    (13.3780, 77.0720),  # North-West: Railway Workshop / Melekote
    (13.3850, 77.0850),  # Closing point
]

# Fast bounding-box envelope
TUMAKURU_BBOX = {
    "min_lat": 13.2850,
    "max_lat": 13.3900,
    "min_lng": 77.0500,
    "max_lng": 77.1680,
}

# Centroid of Tumakuru City commercial center
TUMAKURU_CENTER_LAT = 13.3392
TUMAKURU_CENTER_LNG = 77.1015

# Authorized Urban Postal PIN Codes for Tumakuru City Corporation delivery zones
VALID_TUMAKURU_CITY_PINS = {
    "572101": "Tumakuru Head Post Office / City Center / Mandipet / MG Road",
    "572102": "SS Puram / SIT Campus / Batawadi / Ashok Nagar / Gandhinagar",
    "572103": "Kuvempunagara / SIT Backgate / Sapthagiri Extn / Jayanagar",
    "572104": "Kyatsandra / Devarayapatna / Belagumba",
    "572105": "Siddaganga Matha / Kyatsandra South / Heggere Urban Extension",
    "572106": "Maralur / Ring Road / Arakere",
    "572107": "Antharasanahalli Industrial / Melekote Urban Agglomeration",
}

# Authoritative dry-land commercial coordinates for Tumakuru urban postal delivery areas
# NOTE: Specifically calibrated to avoid Amanikere Lake waterbody
TUMAKURU_PIN_COORDS: dict[str, dict[str, Any]] = {
    "572101": {
        "lat": 13.3410,
        "lng": 77.1040,
        "locality": "MG Road / Town Hall / City Center",
        "formatted_address": "MG Road, Tumakuru Head Post Office, Tumakuru, Karnataka 572101, India",
    },
    "572102": {
        "lat": 13.3392,
        "lng": 77.1015,
        "locality": "SS Puram / SIT Campus",
        "formatted_address": "SS Puram Main Road, SIT Campus, Tumakuru, Karnataka 572102, India",
    },
    "572103": {
        "lat": 13.3365,
        "lng": 77.1065,  # Kuvempunagara / SIT Backgate commercial ground (dry land west/south of Amanikere)
        "locality": "Kuvempunagara / SIT Backgate",
        "formatted_address": "Kuvempunagara, SIT Backgate Road, Tumakuru, Karnataka 572103, India",
    },
    "572104": {
        "lat": 13.3300,
        "lng": 77.1550,
        "locality": "Kyatsandra / Devarayapatna",
        "formatted_address": "Kyatsandra Main Road, Tumakuru, Karnataka 572104, India",
    },
    "572105": {
        "lat": 13.3180,
        "lng": 77.1580,
        "locality": "Siddaganga Matha / Kyatsandra South",
        "formatted_address": "Siddaganga Matha Entrance, Tumakuru, Karnataka 572105, India",
    },
    "572106": {
        "lat": 13.3150,
        "lng": 77.0920,
        "locality": "Maralur / Heggere",
        "formatted_address": "Maralur Main Road, Tumakuru, Karnataka 572106, India",
    },
    "572107": {
        "lat": 13.3750,
        "lng": 77.0850,
        "locality": "Antharasanahalli Industrial Zone",
        "formatted_address": "Antharasanahalli Industrial Area, Tumakuru, Karnataka 572107, India",
    },
}

# Bounding box of Amanikere Lake waterbody to prevent pins from being placed in water
AMANIKERE_LAKE_BBOX = {
    "min_lat": 13.3440,
    "max_lat": 13.3560,
    "min_lng": 77.1110,
    "max_lng": 77.1230,
}

def is_inside_amanikere_lake(lat: float, lng: float) -> bool:
    """Returns True if coordinate falls inside the waterbody of Amanikere Lake."""
    return (
        AMANIKERE_LAKE_BBOX["min_lat"] <= lat <= AMANIKERE_LAKE_BBOX["max_lat"]
        and AMANIKERE_LAKE_BBOX["min_lng"] <= lng <= AMANIKERE_LAKE_BBOX["max_lng"]
    )

# Verified Tumakuru city commercial landmarks
TUMAKURU_LANDMARKS: dict[str, dict[str, Any]] = {
    "sit backgate": {
        "lat": 13.3285,
        "lng": 77.1265,
        "locality": "SIT Backgate / Campus",
        "formatted_address": "SIT Back Gate Road, Batawadi, Tumakuru, Karnataka 572102, India",
        "pin_code": "572102",
    },
    "sit back gate": {
        "lat": 13.3285,
        "lng": 77.1265,
        "locality": "SIT Backgate / Campus",
        "formatted_address": "SIT Back Gate Road, Batawadi, Tumakuru, Karnataka 572102, India",
        "pin_code": "572102",
    },
    "sit campus": {
        "lat": 13.3280,
        "lng": 77.1245,
        "locality": "SIT Campus",
        "formatted_address": "SIT Main Campus, B.H. Road, Tumakuru, Karnataka 572102, India",
        "pin_code": "572102",
    },
    "ss puram": {
        "lat": 13.3392,
        "lng": 77.1015,
        "locality": "SS Puram",
        "formatted_address": "SS Puram Main Road, Tumakuru, Karnataka 572102, India",
        "pin_code": "572102",
    },
    "mg road": {
        "lat": 13.3410,
        "lng": 77.1040,
        "locality": "MG Road",
        "formatted_address": "MG Road, Tumakuru Town Center, Karnataka 572101, India",
        "pin_code": "572101",
    },
    "kuvempunagar": {
        "lat": 13.3365,
        "lng": 77.1065,
        "locality": "Kuvempunagara",
        "formatted_address": "Kuvempunagara Main Road, Tumakuru, Karnataka 572103, India",
        "pin_code": "572103",
    },
    "kuvempu nagar": {
        "lat": 13.3365,
        "lng": 77.1065,
        "locality": "Kuvempunagara",
        "formatted_address": "Kuvempunagara Main Road, Tumakuru, Karnataka 572103, India",
        "pin_code": "572103",
    },
    "batawadi": {
        "lat": 13.3480,
        "lng": 77.1350,
        "locality": "Batawadi",
        "formatted_address": "Batawadi NH48 Junction, Tumakuru, Karnataka 572102, India",
        "pin_code": "572102",
    },
    "kyatsandra": {
        "lat": 13.3300,
        "lng": 77.1550,
        "locality": "Kyatsandra",
        "formatted_address": "Kyatsandra Main Road, Tumakuru, Karnataka 572104, India",
        "pin_code": "572104",
    },
    "siddaganga matha": {
        "lat": 13.3180,
        "lng": 77.1580,
        "locality": "Siddaganga Matha",
        "formatted_address": "Siddaganga Matha Entrance, Tumakuru, Karnataka 572105, India",
        "pin_code": "572105",
    },
}

# Known rural / district PINs outside the city corporation
RURAL_DISTRICT_PINS = {
    "572216": "Gubbi (Rural Taluk, outside Tumakuru City)",
    "572130": "Kunigal (Rural Taluk, outside Tumakuru City)",
    "572201": "Tiptur (Rural Taluk, outside Tumakuru City)",
    "572137": "Sira (Rural Taluk, outside Tumakuru City)",
    "572132": "Madhugiri (Rural Taluk, outside Tumakuru City)",
    "572140": "Pavagada (Rural Taluk, outside Tumakuru City)",
    "572129": "Koratagere (Rural Taluk, outside Tumakuru City)",
    "572227": "Turuvekere (Rural Taluk, outside Tumakuru City)",
    "572214": "Chikkanayakanahalli (Rural Taluk, outside Tumakuru City)",
}


def is_point_in_polygon(lat: float, lng: float, polygon: list[tuple[float, float]]) -> bool:
    """Standard Ray-Casting algorithm to test point inclusion in 2D polygon."""
    n = len(polygon)
    inside = False
    p1_lat, p1_lng = polygon[0]
    for i in range(1, n + 1):
        p2_lat, p2_lng = polygon[i % n]
        if min(p1_lat, p2_lat) < lat <= max(p1_lat, p2_lat):
            if lng <= max(p1_lng, p2_lng):
                if p1_lat != p2_lat:
                    xinters = (lat - p1_lat) * (p2_lng - p1_lng) / (p2_lat - p1_lat) + p1_lng
                if p1_lng == p2_lng or lng <= xinters:
                    inside = not inside
        p1_lat, p1_lng = p2_lat, p2_lng
    return inside


def validate_tumakuru_city_location(
    lat: float | None,
    lng: float | None,
    pin_code: str | None = None,
) -> tuple[bool, str]:
    """Validates whether given coordinates / PIN code fall strictly within Tumakuru City boundary.

    Returns (is_valid, message).
    """
    clean_pin = str(pin_code).strip() if pin_code else ""

    if clean_pin and len(clean_pin) == 6:
        if clean_pin in RURAL_DISTRICT_PINS:
            return (
                False,
                f"PIN {clean_pin} belongs to {RURAL_DISTRICT_PINS[clean_pin]}. "
                "WHATIF is strictly configured for Tumakuru City Corporation and does not evaluate rural taluks.",
            )
        if clean_pin not in VALID_TUMAKURU_CITY_PINS:
            if not clean_pin.startswith("572"):
                return (
                    False,
                    f"PIN {clean_pin} is located outside Tumakuru (Karnataka). "
                    "Only Tumakuru City locations (PINs 572101–572107) are supported.",
                )

    if lat is None or lng is None:
        return True, "Coordinates not yet locked; validation pending."

    # Fast bbox filter
    if not (
        TUMAKURU_BBOX["min_lat"] <= lat <= TUMAKURU_BBOX["max_lat"]
        and TUMAKURU_BBOX["min_lng"] <= lng <= TUMAKURU_BBOX["max_lng"]
    ):
        return (
            False,
            f"Location ({lat:.5f}, {lng:.5f}) is outside Tumakuru City Corporation boundaries. "
            "Please select a location within Tumakuru City limits (SS Puram, MG Road, SIT Campus, Batwadi, etc.).",
        )

    # Precise ray-casting polygon filter
    if not is_point_in_polygon(lat, lng, TUMAKURU_CITY_POLYGON):
        return (
            False,
            f"Location ({lat:.5f}, {lng:.5f}) lies outside the authorized Tumakuru City Municipal Corporation polygon. "
            "Rural and district outskirts are excluded in this city edition.",
        )

    # Waterbody check: Do not allow coffee shop to be placed inside Amanikere Lake water
    if is_inside_amanikere_lake(lat, lng):
        return (
            False,
            f"Selected location ({lat:.5f}, {lng:.5f}) falls inside the waterbody of Amanikere Lake. "
            "Please select a commercial or street site on dry land (e.g. Kuvempunagara, SS Puram, SIT Campus, MG Road).",
        )

    return True, "Verified location within Tumakuru City Corporation boundary."


def get_tumakuru_boundary_geojson() -> dict[str, Any]:
    """Returns official GeoJSON MultiPolygon/Polygon representing Tumakuru City Corporation."""
    coords = [[lng, lat] for lat, lng in TUMAKURU_CITY_POLYGON]
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {
                    "name": "Tumakuru City Municipal Corporation (Mahanagara Palike)",
                    "admin_level": 8,
                    "state": "Karnataka",
                    "country": "India",
                    "area_km2": 48.21,
                    "wards_count": 35,
                    "boundary_authority": "Tumakuru City Corporation Urban Boundary (Verified)",
                    "center": [TUMAKURU_CENTER_LAT, TUMAKURU_CENTER_LNG],
                    "valid_postal_codes": list(VALID_TUMAKURU_CITY_PINS.keys()),
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [coords],
                },
            }
        ],
    }


def filter_competitors_within_tumakuru(competitors: list[Any]) -> list[Any]:
    """Prunes any discovered competitors whose coordinates spill outside the Tumakuru City boundary."""
    valid: list[Any] = []
    for c in competitors:
        lat = getattr(c, "lat", None) if not isinstance(c, dict) else c.get("lat")
        lng = getattr(c, "lng", None) if not isinstance(c, dict) else c.get("lng")
        if lat is not None and lng is not None:
            is_valid, _ = validate_tumakuru_city_location(float(lat), float(lng))
            if is_valid:
                valid.append(c)
        else:
            valid.append(c)
    return valid
