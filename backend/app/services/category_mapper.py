"""Configurable, runtime-extensible OpenStreetMap business category mapping engine (25+ sectors)."""

from copy import deepcopy
import re
from typing import Any
from app.schemas.location import CategoryMappingResult

_STOPWORDS = {
    "shop", "store", "business", "service", "services", "center", "centre",
    "company", "unit", "new", "start", "local", "my", "the", "and", "for", "with",
}


DEFAULT_CATEGORY_MAPPINGS: dict[str, dict[str, Any]] = {
    "coffee_shop": {
        "label": "Coffee Shop / Café / Tea Stall",
        "keywords": ["coffee", "cafe", "café", "espresso", "tea", "chai", "boba", "roastery"],
        "direct": ["Coffee shops", "Cafés", "Tea shops", "Specialty coffee bars"],
        "indirect": ["Bakeries", "Restaurants", "Fast-food businesses", "Juice shops", "Ice cream parlors"],
        "complementary": ["Bookstores", "Universities / Colleges", "Libraries", "Cinemas"],
        "suppliers": ["Coffee roasters", "Dairy & bakery wholesalers", "Packaging suppliers"],
        "osm_direct": [("amenity", "cafe"), ("shop", "coffee"), ("shop", "tea")],
        "osm_indirect": [("shop", "bakery"), ("amenity", "fast_food"), ("amenity", "restaurant"), ("amenity", "ice_cream")],
        "osm_related": [("amenity", "library"), ("amenity", "university"), ("shop", "books"), ("amenity", "cinema")],
    },
    "supermarket": {
        "label": "Supermarket / Grocery / Kirana",
        "keywords": ["supermarket", "grocery", "kirana", "mart", "hypermarket", "convenience", "provisions", "departmental", "general store"],
        "direct": ["Supermarkets", "Grocery stores", "Convenience stores", "Department stores"],
        "indirect": ["Wholesale grocery businesses", "Greengrocers", "Butchers", "Bakeries", "Dairy shops"],
        "complementary": ["Pharmacies", "Banks / ATMs", "Transit stops"],
        "suppliers": ["Wholesale grocery distributors", "FMCG wholesalers", "Warehouses"],
        "osm_direct": [("shop", "supermarket"), ("shop", "convenience"), ("shop", "greengrocer"), ("shop", "department_store"), ("shop", "general")],
        "osm_indirect": [("shop", "wholesale"), ("amenity", "marketplace"), ("shop", "butcher"), ("shop", "bakery"), ("shop", "dairy")],
        "osm_related": [("amenity", "pharmacy"), ("amenity", "bank"), ("amenity", "atm")],
    },
    "clothing_store": {
        "label": "Clothing / Textile / Fashion",
        "keywords": ["clothing", "apparel", "fashion", "boutique", "garment", "textile", "wear", "saree", "tailor", "dress"],
        "direct": ["Clothing shops", "Fashion stores", "Boutiques", "Garment shops"],
        "indirect": ["Department stores", "Footwear & bag shops", "Tailoring studios", "Fabric shops"],
        "complementary": ["Jewelry shops", "Cosmetics shops", "Cafés", "Shopping malls"],
        "suppliers": ["Textile wholesalers", "Garment distributors"],
        "osm_direct": [("shop", "clothes"), ("shop", "boutique"), ("shop", "fashion"), ("shop", "fabric")],
        "osm_indirect": [("shop", "department_store"), ("shop", "shoes"), ("shop", "bag"), ("shop", "tailor")],
        "osm_related": [("shop", "jewelry"), ("shop", "cosmetics"), ("amenity", "cafe")],
    },
    "pharmacy": {
        "label": "Pharmacy / Medical Store",
        "keywords": ["pharmacy", "medical", "chemist", "drugstore", "pharma", "medicine"],
        "direct": ["Pharmacies", "Medical stores", "Chemists"],
        "indirect": ["Clinics", "Hospitals", "Medical supply stores", "Opticians"],
        "complementary": ["Doctors' offices", "Dentists", "Supermarkets"],
        "suppliers": ["Pharmaceutical wholesalers", "Medical equipment distributors"],
        "osm_direct": [("amenity", "pharmacy"), ("shop", "chemist"), ("healthcare", "pharmacy")],
        "osm_indirect": [("amenity", "clinic"), ("amenity", "doctors"), ("shop", "medical_supply"), ("shop", "optician")],
        "osm_related": [("amenity", "hospital"), ("amenity", "dentist"), ("shop", "supermarket")],
    },
    "healthcare_clinic": {
        "label": "Clinic / Hospital / Dental / Diagnostics",
        "keywords": ["clinic", "hospital", "dental", "dentist", "diagnostic", "pathology", "physiotherapy", "healthcare"],
        "direct": ["Clinics", "Hospitals", "Dental clinics", "Diagnostic labs"],
        "indirect": ["Pharmacies", "Medical stores", "Opticians"],
        "complementary": ["Medical supply stores", "Parking", "Cafés"],
        "suppliers": ["Medical equipment suppliers", "Pharma distributors"],
        "osm_direct": [("amenity", "clinic"), ("amenity", "hospital"), ("amenity", "doctors"), ("amenity", "dentist"), ("healthcare", "laboratory")],
        "osm_indirect": [("amenity", "pharmacy"), ("shop", "chemist"), ("shop", "optician")],
        "osm_related": [("amenity", "parking"), ("amenity", "cafe")],
    },
    "manufacturing": {
        "label": "Manufacturing / Industrial / Factory",
        "keywords": ["manufactur", "factory", "plant", "industrial", "production", "fabrication", "workshop", "assembly", "mill"],
        "direct": ["Manufacturing works", "Industrial facilities", "Production units"],
        "indirect": ["Craft workshops", "Wholesale suppliers", "Industrial companies"],
        "complementary": ["Warehouses", "Logistics hubs", "Fuel stations"],
        "suppliers": ["Raw material suppliers", "Distributors", "Wholesalers", "Warehouses"],
        "osm_direct": [("man_made", "works"), ("landuse", "industrial"), ("building", "industrial")],
        "osm_indirect": [("shop", "wholesale"), ("craft", "metal_construction"), ("craft", "carpenter"), ("shop", "trade")],
        "osm_related": [("amenity", "fuel"), ("building", "warehouse")],
    },
    "restaurant": {
        "label": "Restaurant / Dining / Fast Food",
        "keywords": ["restaurant", "dining", "food", "kitchen", "bistro", "eatery", "biryani", "pizza", "burger", "dhaba", "tiffin", "mess"],
        "direct": ["Restaurants", "Fast food outlets", "Quick-service dining"],
        "indirect": ["Cafés", "Bakeries", "Food courts", "Ice cream shops"],
        "complementary": ["Cinemas", "Parking", "Banks / ATMs"],
        "suppliers": ["Foodservice wholesalers", "Produce markets"],
        "osm_direct": [("amenity", "restaurant"), ("amenity", "fast_food"), ("amenity", "food_court")],
        "osm_indirect": [("amenity", "cafe"), ("shop", "bakery"), ("amenity", "ice_cream")],
        "osm_related": [("amenity", "cinema"), ("amenity", "parking"), ("amenity", "bank")],
    },
    "bakery": {
        "label": "Bakery / Sweets / Confectionery",
        "keywords": ["bakery", "pastry", "cake", "bread", "patisserie", "confectionery", "sweet", "mithai"],
        "direct": ["Bakeries", "Pastry shops", "Sweet & confectionery shops"],
        "indirect": ["Cafés", "Coffee shops", "Ice cream parlors", "Dairy shops"],
        "complementary": ["Supermarkets", "Schools", "Banks"],
        "suppliers": ["Flour & dairy wholesalers", "Packaging suppliers"],
        "osm_direct": [("shop", "bakery"), ("shop", "pastry"), ("shop", "confectionery")],
        "osm_indirect": [("amenity", "cafe"), ("amenity", "ice_cream"), ("amenity", "fast_food"), ("shop", "dairy")],
        "osm_related": [("shop", "supermarket"), ("amenity", "school"), ("amenity", "bank")],
    },
    "dairy_beverages": {
        "label": "Dairy / Ice Cream / Juice & Beverages",
        "keywords": ["dairy", "milk", "ice cream", "juice", "beverage", "smoothie", "lassi", "milkshake"],
        "direct": ["Dairy shops", "Ice cream parlors", "Juice & beverage shops"],
        "indirect": ["Bakeries", "Cafés", "Supermarkets", "Sweet shops"],
        "complementary": ["Schools", "Parks", "Gym / Fitness centers"],
        "suppliers": ["Cold-chain & dairy distributors"],
        "osm_direct": [("shop", "dairy"), ("amenity", "ice_cream"), ("shop", "beverages")],
        "osm_indirect": [("shop", "bakery"), ("amenity", "cafe"), ("shop", "convenience")],
        "osm_related": [("amenity", "school"), ("leisure", "park"), ("leisure", "fitness_centre")],
    },
    "electronics": {
        "label": "Electronics / Mobile / Computer Store",
        "keywords": ["electronic", "mobile", "phone", "smartphone", "laptop", "computer", "appliance", "tv", "gadget", "cctv"],
        "direct": ["Mobile phone shops", "Electronics stores", "Computer shops"],
        "indirect": ["Appliance stores", "Telecommunication shops", "Repair shops"],
        "complementary": ["Banks / ATMs", "Shopping malls", "Cafés"],
        "suppliers": ["Electronics distributors", "Wholesale accessories"],
        "osm_direct": [("shop", "electronics"), ("shop", "mobile_phone"), ("shop", "computer")],
        "osm_indirect": [("shop", "appliance"), ("shop", "telecommunication"), ("shop", "hifi")],
        "osm_related": [("amenity", "bank"), ("shop", "mall"), ("amenity", "cafe")],
    },
    "hardware": {
        "label": "Hardware / Electrical / Paint & Building",
        "keywords": ["hardware", "paint", "electrical", "plumbing", "tiles", "cement", "timber", "building material", "sanitary"],
        "direct": ["Hardware stores", "Paint shops", "Electrical & plumbing stores"],
        "indirect": ["Do-it-yourself (DIY) stores", "Trade / building suppliers"],
        "complementary": ["Fuel stations", "Banks"],
        "suppliers": ["Building material wholesalers", "Industrial hardware"],
        "osm_direct": [("shop", "hardware"), ("shop", "doityourself"), ("shop", "paint"), ("shop", "electrical")],
        "osm_indirect": [("shop", "trade"), ("shop", "tiles"), ("shop", "houseware")],
        "osm_related": [("amenity", "fuel"), ("amenity", "bank")],
    },
    "jewelry": {
        "label": "Jewellery / Gold / Watches",
        "keywords": ["jewel", "gold", "silver", "diamond", "watch", "ornament"],
        "direct": ["Jewellery stores", "Watch shops"],
        "indirect": ["Boutiques", "Fashion accessories", "Department stores"],
        "complementary": ["Clothing stores", "Banks / ATMs", "Beauty salons"],
        "suppliers": ["Bullion & gemstone wholesalers"],
        "osm_direct": [("shop", "jewelry"), ("shop", "watches")],
        "osm_indirect": [("shop", "boutique"), ("shop", "fashion"), ("shop", "department_store")],
        "osm_related": [("shop", "clothes"), ("amenity", "bank"), ("shop", "beauty")],
    },
    "bookstore": {
        "label": "Bookstore / Stationery / Printing",
        "keywords": ["book", "stationery", "printing", "xerox", "copyshop", "notebook", "office supply"],
        "direct": ["Bookstores", "Stationery shops", "Copy & print shops"],
        "indirect": ["Gift shops", "Newspaper & newsagents"],
        "complementary": ["Schools", "Colleges / Universities", "Libraries", "Cafés"],
        "suppliers": ["Paper & book wholesalers"],
        "osm_direct": [("shop", "books"), ("shop", "stationery"), ("shop", "copyshop")],
        "osm_indirect": [("shop", "gift"), ("shop", "newsagent")],
        "osm_related": [("amenity", "school"), ("amenity", "university"), ("amenity", "library"), ("amenity", "cafe")],
    },
    "automotive": {
        "label": "Auto Repair / Garage / Tyres / Spare Parts",
        "keywords": ["car", "auto", "bike", "motorcycle", "garage", "mechanic", "tyre", "tire", "spare", "car wash", "automobile"],
        "direct": ["Car repair garages", "Auto parts stores", "Tyre & motorcycle shops"],
        "indirect": ["Car wash", "Car/motorcycle dealerships", "Fuel stations"],
        "complementary": ["Fuel stations", "Parking", "Hardware stores"],
        "suppliers": ["Auto parts distributors", "Lubricant wholesalers"],
        "osm_direct": [("shop", "car_repair"), ("shop", "car_parts"), ("shop", "tyres"), ("shop", "motorcycle_repair")],
        "osm_indirect": [("amenity", "car_wash"), ("shop", "car"), ("shop", "motorcycle"), ("amenity", "fuel")],
        "osm_related": [("amenity", "parking"), ("shop", "hardware")],
    },
    "hospitality": {
        "label": "Hotel / Lodge / Hostel / Homestay",
        "keywords": ["hotel", "resort", "hostel", "lodge", "homestay", "guest house", "pg", "motel"],
        "direct": ["Hotels", "Guest houses", "Hostels", "Motels"],
        "indirect": ["Restaurants", "Travel agencies", "Cafés"],
        "complementary": ["Transit stations", "ATMs", "Pharmacies"],
        "suppliers": ["Hospitality & linen suppliers"],
        "osm_direct": [("tourism", "hotel"), ("tourism", "guest_house"), ("tourism", "hostel"), ("tourism", "motel")],
        "osm_indirect": [("amenity", "restaurant"), ("shop", "travel_agency"), ("amenity", "cafe")],
        "osm_related": [("amenity", "atm"), ("amenity", "pharmacy"), ("public_transport", "station")],
    },
    "furniture": {
        "label": "Furniture / Home Decor / Mattress",
        "keywords": ["furniture", "mattress", "sofa", "interior", "home decor", "furnishing", "curtain"],
        "direct": ["Furniture stores", "Bed & mattress shops", "Interior decor stores"],
        "indirect": ["Houseware stores", "Hardware / DIY stores", "Carpet shops"],
        "complementary": ["Banks", "Cafés", "Shopping centers"],
        "suppliers": ["Timber & upholstery wholesalers"],
        "osm_direct": [("shop", "furniture"), ("shop", "bed"), ("shop", "interior_decoration")],
        "osm_indirect": [("shop", "houseware"), ("shop", "carpet"), ("shop", "curtain")],
        "osm_related": [("amenity", "bank"), ("amenity", "cafe")],
    },
    "optical": {
        "label": "Optical / Eyewear Store",
        "keywords": ["optic", "eyewear", "spectacle", "glasses", "lens"],
        "direct": ["Opticians", "Eyewear stores"],
        "indirect": ["Clinics", "Pharmacies", "Watch/accessory shops"],
        "complementary": ["Hospitals", "Shopping streets"],
        "suppliers": ["Optical frame & lens distributors"],
        "osm_direct": [("shop", "optician")],
        "osm_indirect": [("amenity", "clinic"), ("amenity", "pharmacy"), ("shop", "watches")],
        "osm_related": [("amenity", "hospital"), ("amenity", "bank")],
    },
    "florist_gift": {
        "label": "Florist / Gift / Toy Store",
        "keywords": ["florist", "flower", "gift", "toy", "souvenir", "handicraft"],
        "direct": ["Florists", "Gift shops", "Toy stores"],
        "indirect": ["Bakeries", "Bookstores", "Boutiques"],
        "complementary": ["Cafés", "Shopping areas"],
        "suppliers": ["Wholesale flower & gift suppliers"],
        "osm_direct": [("shop", "florist"), ("shop", "gift"), ("shop", "toys")],
        "osm_indirect": [("shop", "bakery"), ("shop", "books"), ("shop", "boutique")],
        "osm_related": [("amenity", "cafe"), ("amenity", "bank")],
    },
    "laundry": {
        "label": "Laundry / Dry Cleaning",
        "keywords": ["laundry", "dry clean", "wash", "ironing"],
        "direct": ["Laundry & dry cleaning shops"],
        "indirect": ["Tailors", "Supermarkets"],
        "complementary": ["Hostels", "Hotels", "Residential apartments"],
        "suppliers": ["Detergent & equipment vendors"],
        "osm_direct": [("shop", "laundry"), ("shop", "dry_cleaning")],
        "osm_indirect": [("shop", "tailor"), ("shop", "convenience")],
        "osm_related": [("tourism", "hostel"), ("tourism", "hotel")],
    },
    "pet_care": {
        "label": "Pet Shop / Veterinary Clinic",
        "keywords": ["pet", "veterinary", "vet", "dog", "cat", "aquarium"],
        "direct": ["Pet stores", "Veterinary clinics"],
        "indirect": ["Animal grooming / supply stores"],
        "complementary": ["Parks", "Supermarkets"],
        "suppliers": ["Pet food distributors"],
        "osm_direct": [("shop", "pet"), ("amenity", "veterinary")],
        "osm_indirect": [("shop", "supermarket")],
        "osm_related": [("leisure", "park"), ("amenity", "pharmacy")],
    },
    "fitness": {
        "label": "Gym / Fitness / Yoga Studio",
        "keywords": ["gym", "fitness", "yoga", "pilates", "crossfit", "workout", "sports"],
        "direct": ["Fitness centres", "Gyms", "Sports centres"],
        "indirect": ["Yoga / Martial arts studios", "Swimming pools", "Sports shops"],
        "complementary": ["Juice / Café bars", "Pharmacies"],
        "suppliers": ["Sports equipment & nutrition wholesalers"],
        "osm_direct": [("leisure", "fitness_centre"), ("leisure", "sports_centre")],
        "osm_indirect": [("sport", "yoga"), ("leisure", "swimming_pool"), ("shop", "sports")],
        "osm_related": [("amenity", "cafe"), ("amenity", "pharmacy")],
    },
    "salon": {
        "label": "Salon / Beauty Parlour / Spa",
        "keywords": ["salon", "hairdresser", "barber", "beauty", "spa", "parlour", "grooming"],
        "direct": ["Hairdressers", "Beauty salons", "Barber shops"],
        "indirect": ["Spas", "Cosmetics shops"],
        "complementary": ["Clothing boutiques", "Cafés", "Jewellery shops"],
        "suppliers": ["Cosmetic & salon wholesalers"],
        "osm_direct": [("shop", "hairdresser"), ("shop", "beauty"), ("amenity", "barber")],
        "osm_indirect": [("leisure", "spa"), ("shop", "cosmetics")],
        "osm_related": [("shop", "clothes"), ("amenity", "cafe"), ("shop", "jewelry")],
    },
    "education": {
        "label": "Coaching / Tuition / Training / School",
        "keywords": ["coaching", "tuition", "academy", "training", "school", "college", "institute", "education"],
        "direct": ["Schools", "Colleges", "Training / coaching centres"],
        "indirect": ["Libraries", "Bookstores"],
        "complementary": ["Cafés", "Stationery & copy shops", "Transit stops"],
        "suppliers": ["Educational publishers & IT equipment vendors"],
        "osm_direct": [("amenity", "school"), ("amenity", "college"), ("amenity", "training"), ("amenity", "university")],
        "osm_indirect": [("amenity", "library"), ("shop", "books")],
        "osm_related": [("shop", "stationery"), ("shop", "copyshop"), ("amenity", "cafe")],
    },
    "logistics_travel": {
        "label": "Travel Agency / Courier / Logistics",
        "keywords": ["travel", "tour", "courier", "cargo", "logistics", "shipping", "parcel", "packers"],
        "direct": ["Travel agencies", "Courier & post offices"],
        "indirect": ["Hotels", "Storage / warehouses"],
        "complementary": ["Banks", "Transit stations"],
        "suppliers": ["Fleet & freight partners"],
        "osm_direct": [("shop", "travel_agency"), ("amenity", "post_office")],
        "osm_indirect": [("tourism", "hotel"), ("building", "warehouse")],
        "osm_related": [("amenity", "bank"), ("public_transport", "station")],
    },
    "general_service": {
        "label": "General Retail / Commercial Service",
        "keywords": [],
        "direct": ["Direct retail / service peers", "Local shops"],
        "indirect": ["Adjacent service providers", "Food & daily retail"],
        "complementary": ["Banks / ATMs", "Transit stations", "Cafés"],
        "suppliers": ["Regional wholesalers", "B2B distributors"],
        "osm_direct": [
            ("shop", "supermarket"), ("shop", "convenience"), ("shop", "clothes"),
            ("shop", "electronics"), ("shop", "mobile_phone"), ("shop", "bakery"),
            ("amenity", "cafe"), ("amenity", "restaurant"), ("amenity", "pharmacy"),
        ],
        "osm_indirect": [("shop", "hardware"), ("shop", "hairdresser"), ("amenity", "fast_food"), ("amenity", "clinic")],
        "osm_related": [("amenity", "bank"), ("amenity", "atm")],
    },
}

_RUNTIME_MAPPINGS: dict[str, dict[str, Any]] = deepcopy(DEFAULT_CATEGORY_MAPPINGS)


def extract_search_tokens(business_type: str, description: str = "") -> list[str]:
    words = re.findall(r"[a-zA-Z]{3,}", f"{business_type} {description}".lower())
    tokens: list[str] = []
    for w in words:
        if w not in _STOPWORDS and w not in tokens:
            tokens.append(w)
    return tokens[:4]


def list_category_configs() -> dict[str, dict[str, Any]]:
    return deepcopy(_RUNTIME_MAPPINGS)


def register_custom_category(
    key: str,
    label: str,
    keywords: list[str],
    direct_labels: list[str],
    indirect_labels: list[str],
    osm_direct: list[tuple[str, str]],
    osm_indirect: list[tuple[str, str]],
    osm_related: list[tuple[str, str]] | None = None,
) -> dict[str, Any]:
    norm_key = key.strip().lower().replace(" ", "_")
    entry = {
        "label": label,
        "keywords": [k.strip().lower() for k in keywords if k.strip()],
        "direct": direct_labels or [label],
        "indirect": indirect_labels or ["Adjacent businesses"],
        "complementary": ["Commercial hubs", "Banks / ATMs", "Transit stops"],
        "suppliers": ["Wholesale suppliers", "Distributors"],
        "osm_direct": osm_direct or [("shop", "supermarket"), ("amenity", "cafe")],
        "osm_indirect": osm_indirect or [("shop", "convenience")],
        "osm_related": osm_related or [("amenity", "bank"), ("amenity", "cafe")],
    }
    _RUNTIME_MAPPINGS[norm_key] = entry
    return entry


def get_category_cfg(profile_key: str) -> dict[str, Any]:
    return _RUNTIME_MAPPINGS.get(profile_key, _RUNTIME_MAPPINGS["general_service"])


def resolve_business_profile_key(business_type: str, description: str = "") -> str:
    combined = f"{business_type} {description}".lower()
    best_key = "general_service"
    best_score = 0
    for key, cfg in _RUNTIME_MAPPINGS.items():
        if key == "general_service":
            continue
        for kw in cfg.get("keywords", []):
            if kw in combined and len(kw) > best_score:
                best_score = len(kw)
                best_key = key
    return best_key


def map_business_categories(business_type: str, description: str = "") -> CategoryMappingResult:
    key = resolve_business_profile_key(business_type, description)
    cfg = get_category_cfg(key)
    keywords = list({business_type.strip(), *cfg["direct"][:3], *cfg["indirect"][:2]})
    return CategoryMappingResult(
        normalized_key=key,
        business_type=business_type,
        direct_categories=cfg["direct"],
        indirect_categories=cfg["indirect"],
        complementary_categories=cfg["complementary"],
        supplier_categories=cfg["suppliers"],
        search_keywords=[k for k in keywords if k],
    )
