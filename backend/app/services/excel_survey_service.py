"""Excel Field Survey template generator, parser, and validator for Tumakuru Coffee Shop edition."""

import io
from pathlib import Path
from typing import Any
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from app.services.tumakuru_boundary import validate_tumakuru_city_location

TEMPLATE_FILENAME = "WHATIF_Tumakuru_CoffeeShop_Field_Survey_Template.xlsx"

REQUIRED_SHEETS = [
    "Customer_Survey",
    "Competitor_Survey",
    "Menu_Unit_Economics",
    "Monthly_Actuals",
    "Startup_Assumptions",
    "Field_Guide",
]

CUSTOMER_SURVEY_COLUMNS = [
    "respondent_id",
    "survey_date",
    "locality",
    "age_group",
    "occupation",
    "visit_frequency_per_week",
    "preferred_time_slot",
    "preferred_coffee_product",
    "preferred_channel",
    "average_spend_per_visit_inr",
    "preferred_price_range",
    "importance_ambience_1_to_5",
    "importance_wifi_work_1_to_5",
    "importance_quick_service_1_to_5",
    "willingness_to_try_new_cafe",
]

COMPETITOR_SURVEY_COLUMNS = [
    "competitor_id",
    "name",
    "locality",
    "lat",
    "lng",
    "classification",
    "estimated_daily_footfall",
    "avg_coffee_price_inr",
    "seating_capacity",
    "has_air_conditioning",
    "has_online_delivery",
    "key_strength",
]

MENU_COLUMNS = [
    "item_id",
    "item_name",
    "category",
    "selling_price_inr",
    "ingredient_cost_inr",
    "packaging_cost_inr",
    "expected_daily_units",
    "preparation_time_min",
    "wastage_pct",
]

MONTHLY_ACTUALS_COLUMNS = [
    "month_index",
    "month_label",
    "monthly_revenue_inr",
    "monthly_expenses_inr",
    "customer_footfall",
    "average_ticket_size_inr",
    "operating_profit_inr",
    "notes",
]

STARTUP_ASSUMPTIONS_COLUMNS = [
    "parameter_key",
    "parameter_value",
    "notes",
]


def _apply_header_styling(sheet, num_cols: int, fill_color="173F35"):
    header_font = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
    fill = PatternFill(start_color=fill_color, end_color=fill_color, fill_type="solid")
    border = Border(
        left=Side(style="thin", color="DDDDDD"),
        right=Side(style="thin", color="DDDDDD"),
        top=Side(style="thin", color="DDDDDD"),
        bottom=Side(style="medium", color="173F35"),
    )
    for col in range(1, num_cols + 1):
        cell = sheet.cell(row=1, column=col)
        cell.font = header_font
        cell.fill = fill
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border
    sheet.row_dimensions[1].height = 28


def _auto_fit_columns(sheet):
    for col in sheet.columns:
        col_letter = get_column_letter(col[0].column)
        max_len = max(len(str(cell.value or "")) for cell in col)
        sheet.column_dimensions[col_letter].width = max(max_len + 4, 12)


def generate_coffee_survey_workbook() -> bytes:
    """Generates the official WHATIF_Tumakuru_CoffeeShop_Field_Survey_Template.xlsx workbook with realistic sample survey data."""
    wb = openpyxl.Workbook()
    wb.remove(wb.active)  # remove default sheet

    # 1. Customer Survey Sheet
    ws_cust = wb.create_sheet(title="Customer_Survey")
    ws_cust.append(CUSTOMER_SURVEY_COLUMNS)
    sample_customers = [
        ("CUST-001", "2026-11-20", "SS Puram", "18-24", "Student", 4, "Morning (7-11 AM)", "South Indian Filter Coffee", "Dine-in", 45.0, "Budget (Rs 20-50)", 4, 3, 5, "High"),
        ("CUST-002", "2026-11-20", "SIT Main Gate", "18-24", "Student", 6, "Evening (4-8 PM)", "Cold Coffee / Frappe", "Dine-in", 120.0, "Mid-market (Rs 50-120)", 5, 5, 4, "High"),
        ("CUST-003", "2026-11-21", "MG Road", "35-49", "Business Owner / Trader", 5, "Morning (7-11 AM)", "South Indian Filter Coffee", "Takeaway / Counter", 50.0, "Budget (Rs 20-50)", 3, 2, 5, "Moderate"),
        ("CUST-004", "2026-11-21", "Batawadi", "25-34", "IT / Professional", 3, "Evening (4-8 PM)", "Cappuccino / Latte", "Dine-in", 160.0, "Premium (Rs 120-250)", 5, 5, 3, "High"),
        ("CUST-005", "2026-11-22", "Kuvempunagara", "25-34", "Healthcare Worker", 4, "Night (8-11 PM)", "Espresso / Americano", "Takeaway / Counter", 90.0, "Mid-market (Rs 50-120)", 4, 4, 5, "High"),
        ("CUST-006", "2026-11-22", "SS Puram", "18-24", "Student", 5, "Afternoon (11 AM-3 PM)", "Cold Coffee / Frappe", "Dine-in", 110.0, "Mid-market (Rs 50-120)", 5, 4, 4, "High"),
        ("CUST-007", "2026-11-23", "Mandipet", "35-49", "Business Owner / Trader", 7, "Morning (7-11 AM)", "South Indian Filter Coffee", "Takeaway / Counter", 40.0, "Budget (Rs 20-50)", 2, 1, 5, "Moderate"),
        ("CUST-008", "2026-11-23", "Kyatsandra", "25-34", "Government / Institutional", 2, "Evening (4-8 PM)", "Tea / Chai / Green Tea", "Dine-in", 65.0, "Mid-market (Rs 50-120)", 3, 2, 4, "Moderate"),
        ("CUST-009", "2026-11-24", "SIT Campus", "18-24", "Student", 7, "Evening (4-8 PM)", "Specialty Pour Over / Cold Brew", "Dine-in", 140.0, "Mid-market (Rs 50-120)", 5, 5, 3, "High"),
        ("CUST-010", "2026-11-24", "Jayanagar", "50+", "Homemaker / Other", 3, "Morning (7-11 AM)", "South Indian Filter Coffee", "Dine-in", 55.0, "Budget (Rs 20-50)", 4, 2, 4, "Low"),
        ("CUST-011", "2026-11-25", "SS Puram", "25-34", "IT / Professional", 4, "Afternoon (11 AM-3 PM)", "Cappuccino / Latte", "Online Delivery", 175.0, "Premium (Rs 120-250)", 4, 4, 4, "High"),
        ("CUST-012", "2026-11-25", "SIT Main Gate", "18-24", "Student", 5, "Night (8-11 PM)", "Cold Coffee / Frappe", "Dine-in", 130.0, "Mid-market (Rs 50-120)", 5, 5, 3, "High"),
    ]
    for row in sample_customers:
        ws_cust.append(row)
    _apply_header_styling(ws_cust, len(CUSTOMER_SURVEY_COLUMNS))
    _auto_fit_columns(ws_cust)

    # 2. Competitor Survey Sheet
    ws_comp = wb.create_sheet(title="Competitor_Survey")
    ws_comp.append(COMPETITOR_SURVEY_COLUMNS)
    sample_competitors = [
        ("COMP-001", "Cothas Coffee", "SS Puram", 13.3196, 77.0932, "Direct Coffee Shop", 450, 35.0, 16, "No", "Yes", "Heritage filter coffee flavor, high morning takeaway speed"),
        ("COMP-002", "Cafe Coffee Day", "Batawadi NH48", 13.3480, 77.1350, "Direct Coffee Shop", 180, 160.0, 38, "Yes", "Yes", "Highway highway stopover, premium brand perception"),
        ("COMP-003", "Sudha Tea & Coffee", "Mandipet", 13.3376, 77.1026, "Tea Stall", 600, 20.0, 0, "No", "No", "Very low price, fast street-corner counter service"),
        ("COMP-004", "Siddaganga Coffee Bar", "SIT Main Gate", 13.3280, 77.1245, "Direct Coffee Shop", 380, 30.0, 12, "No", "No", "SIT student morning rush, strong decoction"),
        ("COMP-005", "New Venkateshwara Bakery", "SIT Extension", 13.3287, 77.1226, "Indirect Bakery/Restaurant", 280, 35.0, 8, "No", "Yes", "Popular puffs, buns, and evening tea/coffee combos"),
        ("COMP-006", "Cake of the Day Cafe", "Indiranagar / Batwadi", 13.3365, 77.1193, "Indirect Bakery/Restaurant", 220, 95.0, 24, "Yes", "Yes", "Pastries and dessert coffee, youthful crowd"),
    ]
    for row in sample_competitors:
        ws_comp.append(row)
    _apply_header_styling(ws_comp, len(COMPETITOR_SURVEY_COLUMNS))
    _auto_fit_columns(ws_comp)

    # 3. Menu Unit Economics Sheet
    ws_menu = wb.create_sheet(title="Menu_Unit_Economics")
    ws_menu.append(MENU_COLUMNS)
    sample_menu = [
        ("MENU-001", "Classic South Indian Filter Coffee", "Traditional Coffee", 35.0, 11.5, 2.5, 140, 2.0, 3.0),
        ("MENU-002", "Artisan Cappuccino / Latte", "Espresso Bar", 110.0, 28.0, 4.0, 45, 3.5, 4.0),
        ("MENU-003", "Belgian Dark Cold Coffee", "Cold Beverages", 130.0, 34.0, 5.0, 60, 3.0, 4.0),
        ("MENU-004", "Signature Iced Cold Brew", "Specialty Brew", 140.0, 32.0, 6.0, 35, 2.5, 3.0),
        ("MENU-005", "Espresso Single / Double Shot", "Espresso Bar", 65.0, 16.0, 2.0, 25, 1.5, 2.0),
        ("MENU-006", "Cardamom & Ginger Chai", "Tea & Infusion", 25.0, 7.0, 2.0, 90, 2.0, 3.0),
        ("MENU-007", "Fresh Baked Croissant / Bun Maska", "Bakery & Snacks", 65.0, 24.0, 3.0, 40, 3.0, 5.0),
        ("MENU-008", "Grilled Cheese & Corn Sandwich", "Bakery & Snacks", 95.0, 36.0, 4.0, 35, 4.5, 4.0),
    ]
    for row in sample_menu:
        ws_menu.append(row)
    _apply_header_styling(ws_menu, len(MENU_COLUMNS))
    _auto_fit_columns(ws_menu)

    # 4. Monthly Actuals Sheet (Historical comparative records)
    ws_act = wb.create_sheet(title="Monthly_Actuals")
    ws_act.append(MONTHLY_ACTUALS_COLUMNS)
    sample_actuals = [
        (1, "2025-01", 245000.0, 185000.0, 4200, 58.3, 60000.0, "Month 1 launch ramp-up"),
        (2, "2025-02", 278000.0, 192000.0, 4750, 58.5, 86000.0, "College exam season footfall lift"),
        (3, "2025-03", 312000.0, 204000.0, 5200, 60.0, 108000.0, "Cold brew & iced coffee demand begins"),
        (4, "2025-04", 335000.0, 210000.0, 5500, 60.9, 125000.0, "Peak summer cold beverage sales"),
        (5, "2025-05", 350000.0, 218000.0, 5700, 61.4, 132000.0, "Stable evening student study groups"),
        (6, "2025-06", 368000.0, 224000.0, 5950, 61.8, 144000.0, "New semester college intake surge"),
    ]
    for row in sample_actuals:
        ws_act.append(row)
    _apply_header_styling(ws_act, len(MONTHLY_ACTUALS_COLUMNS))
    _auto_fit_columns(ws_act)

    # 5. Startup Assumptions Sheet
    ws_assump = wb.create_sheet(title="Startup_Assumptions")
    ws_assump.append(STARTUP_ASSUMPTIONS_COLUMNS)
    sample_assumptions = [
        ("available_investment", "1800000", "Total liquid venture capital allocated (INR)"),
        ("target_monthly_rent", "45000", "Monthly commercial lease agreement target (INR/mo)"),
        ("planned_team_size", "4", "Full-time equivalent staff (1 head barista, 1 assistant, 2 counter/service)"),
        ("daily_operating_hours", "14", "Operating hours: 7:00 AM to 9:00 PM daily"),
        ("seating_capacity", "28", "Indoor + semi-covered seating capacity in Tumakuru"),
        ("target_locality", "SS Puram / SIT Main Gate", "Selected primary high-potential cluster in Tumakuru"),
        ("operating_channel", "omnichannel", "Dine-in cafe experience + quick counter takeaway + Swiggy/Zomato delivery"),
        ("expected_monthly_profit", "135000", "Entrepreneur target monthly profit requirement (INR/mo)"),
    ]
    for row in sample_assumptions:
        ws_assump.append(row)
    _apply_header_styling(ws_assump, len(STARTUP_ASSUMPTIONS_COLUMNS))
    _auto_fit_columns(ws_assump)

    # 6. Field Guide Sheet
    ws_guide = wb.create_sheet(title="Field_Guide")
    ws_guide.append(["Field Guide & Instructions for Tumakuru Coffee Shop Surveyors", ""])
    guide_text = [
        ("PROJECT WHATIF Scope", "This survey template is exclusively calibrated for evaluating coffee shop ventures in Tumakuru City, Karnataka."),
        ("Boundary Notice", "All surveyed competitor locations must reside within Tumakuru City Municipal Corporation limits (PINs 572101 to 572107)."),
        ("Customer Survey Quota", "Aim for 30–100 respondent samples distributed across SIT Campus, SS Puram, MG Road, Batwadi, and Mandipet."),
        ("Menu Pricing Integrity", "Selling price must strictly exceed combined ingredient and packaging costs. Never enter negative costs."),
        ("Monthly Actuals Note", "If evaluating a brand new concept, Monthly_Actuals can remain empty or contain comparable local cafe benchmark numbers."),
        ("No Fabricated Data Rule", "Do not invent fake numbers or duplicate customer IDs. Invalid records are rejected at upload validation."),
    ]
    for row in guide_text:
        ws_guide.append(row)
    _apply_header_styling(ws_guide, 2, fill_color="202923")
    _auto_fit_columns(ws_guide)

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def parse_and_validate_coffee_survey(file_bytes: bytes) -> dict[str, Any]:
    """Parses and rigorously validates the uploaded Tumakuru coffee shop Excel survey.

    Returns structured dict containing cleaned records, counts, errors, warnings, and validation status.
    """
    errors: list[str] = []
    warnings: list[str] = []

    try:
        wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
    except Exception as exc:
        return {
            "is_valid": False,
            "errors": [f"Corrupted or invalid Excel file: {exc}"],
            "warnings": [],
            "stats": {},
            "data": {},
        }

    # 1. Check required sheets
    missing_sheets = [s for s in REQUIRED_SHEETS if s not in wb.sheetnames]
    if missing_sheets:
        errors.append(f"Workbook is missing required sheet(s): {', '.join(missing_sheets)}")
        return {
            "is_valid": False,
            "errors": errors,
            "warnings": warnings,
            "stats": {},
            "data": {},
        }

    # Helper to extract rows as dicts
    def _read_sheet_rows(sheet_name: str, expected_cols: list[str]) -> tuple[list[dict[str, Any]], list[str]]:
        ws = wb[sheet_name]
        header_row = [cell.value for cell in ws[1]]
        actual_cols = [str(c).strip() for c in header_row if c is not None]

        col_errors: list[str] = []
        for exp in expected_cols:
            if exp not in actual_cols:
                col_errors.append(f"Sheet '{sheet_name}' is missing expected column: '{exp}'")

        if col_errors:
            return [], col_errors

        rows: list[dict[str, Any]] = []
        for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
            if not any(row):
                continue  # skip completely blank rows
            row_dict = {}
            for col_idx, col_name in enumerate(actual_cols):
                val = row[col_idx] if col_idx < len(row) else None
                row_dict[col_name] = val
            row_dict["_row_number"] = row_idx
            rows.append(row_dict)
        return rows, []

    # 2. Parse and Validate Customer_Survey
    cust_rows, col_errs = _read_sheet_rows("Customer_Survey", CUSTOMER_SURVEY_COLUMNS)
    errors.extend(col_errs)
    valid_customers: list[dict[str, Any]] = []
    seen_cust_ids: set[str] = set()

    for r in cust_rows:
        row_num = r.get("_row_number", 0)
        cid = str(r.get("respondent_id") or "").strip()
        if not cid:
            errors.append(f"Customer_Survey (Row {row_num}): Missing 'respondent_id'")
            continue
        if cid in seen_cust_ids:
            errors.append(f"Customer_Survey (Row {row_num}): Duplicate respondent_id '{cid}' detected")
            continue
        seen_cust_ids.add(cid)

        # Validate frequency
        freq = r.get("visit_frequency_per_week")
        try:
            freq_val = float(freq) if freq is not None else 0.0
            if freq_val < 0 or freq_val > 21:
                errors.append(f"Customer_Survey (Row {row_num}): Impossible visit frequency {freq_val} (must be 0-21 visits/week)")
                continue
        except (ValueError, TypeError):
            errors.append(f"Customer_Survey (Row {row_num}): Invalid numeric visit frequency: {freq}")
            continue

        # Validate spend
        spend = r.get("average_spend_per_visit_inr")
        try:
            spend_val = float(spend) if spend is not None else 0.0
            if spend_val <= 0 or spend_val > 3000:
                errors.append(f"Customer_Survey (Row {row_num}): Invalid average spend ₹{spend_val} (must be between ₹10 and ₹3000)")
                continue
        except (ValueError, TypeError):
            errors.append(f"Customer_Survey (Row {row_num}): Invalid numeric average spend: {spend}")
            continue

        product = str(r.get("preferred_coffee_product") or "").strip()
        if not product:
            errors.append(f"Customer_Survey (Row {row_num}): Missing preferred_coffee_product")
            continue

        valid_customers.append(r)

    # 3. Parse and Validate Competitor_Survey
    comp_rows, col_errs = _read_sheet_rows("Competitor_Survey", COMPETITOR_SURVEY_COLUMNS)
    errors.extend(col_errs)
    valid_competitors: list[dict[str, Any]] = []
    seen_comp_ids: set[str] = set()

    for r in comp_rows:
        row_num = r.get("_row_number", 0)
        comp_id = str(r.get("competitor_id") or "").strip()
        name = str(r.get("name") or "").strip()
        if not comp_id or not name:
            errors.append(f"Competitor_Survey (Row {row_num}): Missing competitor_id or competitor name")
            continue
        if comp_id in seen_comp_ids:
            errors.append(f"Competitor_Survey (Row {row_num}): Duplicate competitor_id '{comp_id}'")
            continue
        seen_comp_ids.add(comp_id)

        # Coordinate boundary check
        lat = r.get("lat")
        lng = r.get("lng")
        try:
            lat_f = float(lat)
            lng_f = float(lng)
            is_city, bound_msg = validate_tumakuru_city_location(lat_f, lng_f)
            if not is_city:
                errors.append(f"Competitor_Survey (Row {row_num}): Competitor '{name}' at ({lat_f}, {lng_f}) is OUTSIDE Tumakuru City Corporation boundary.")
                continue
        except (ValueError, TypeError):
            errors.append(f"Competitor_Survey (Row {row_num}): Invalid geographic coordinates lat='{lat}', lng='{lng}'")
            continue

        # Price check
        price = r.get("avg_coffee_price_inr")
        try:
            p_val = float(price) if price is not None else 0.0
            if p_val <= 0 or p_val > 1000:
                errors.append(f"Competitor_Survey (Row {row_num}): Invalid average coffee price ₹{p_val}")
                continue
        except (ValueError, TypeError):
            errors.append(f"Competitor_Survey (Row {row_num}): Non-numeric average coffee price: {price}")
            continue

        valid_competitors.append(r)

    # 4. Parse and Validate Menu_Unit_Economics
    menu_rows, col_errs = _read_sheet_rows("Menu_Unit_Economics", MENU_COLUMNS)
    errors.extend(col_errs)
    valid_menu: list[dict[str, Any]] = []
    seen_menu_ids: set[str] = set()

    for r in menu_rows:
        row_num = r.get("_row_number", 0)
        item_id = str(r.get("item_id") or "").strip()
        item_name = str(r.get("item_name") or "").strip()
        if not item_id or not item_name:
            errors.append(f"Menu_Unit_Economics (Row {row_num}): Missing item_id or item_name")
            continue
        if item_id in seen_menu_ids:
            errors.append(f"Menu_Unit_Economics (Row {row_num}): Duplicate item_id '{item_id}'")
            continue
        seen_menu_ids.add(item_id)

        try:
            price = float(r.get("selling_price_inr") or 0.0)
            cost = float(r.get("ingredient_cost_inr") or 0.0)
            pack = float(r.get("packaging_cost_inr") or 0.0)
            units = int(r.get("expected_daily_units") or 0)
            wastage = float(r.get("wastage_pct") or 0.0)

            if price <= 0:
                errors.append(f"Menu_Unit_Economics (Row {row_num}): Selling price for '{item_name}' must be positive (got ₹{price})")
                continue
            if cost < 0 or pack < 0:
                errors.append(f"Menu_Unit_Economics (Row {row_num}): Costs cannot be negative for '{item_name}'")
                continue
            if (cost + pack) >= price:
                errors.append(f"Menu_Unit_Economics (Row {row_num}): Total cost (₹{cost+pack:.2f}) exceeds selling price (₹{price}) for '{item_name}' (negative gross margin)")
                continue
            if units < 0 or units > 5000:
                errors.append(f"Menu_Unit_Economics (Row {row_num}): Unrealistic expected daily units ({units}) for '{item_name}'")
                continue
        except (ValueError, TypeError) as exc:
            errors.append(f"Menu_Unit_Economics (Row {row_num}): Numerical format error: {exc}")
            continue

        valid_menu.append(r)

    # 5. Parse Monthly_Actuals
    actuals_rows, col_errs = _read_sheet_rows("Monthly_Actuals", MONTHLY_ACTUALS_COLUMNS)
    errors.extend(col_errs)
    valid_actuals: list[dict[str, Any]] = []

    for r in actuals_rows:
        row_num = r.get("_row_number", 0)
        try:
            idx = int(r.get("month_index") or 0)
            rev = float(r.get("monthly_revenue_inr") or 0.0)
            exp = float(r.get("monthly_expenses_inr") or 0.0)
            if idx > 0 and rev > 0 and exp > 0:
                valid_actuals.append(r)
        except (ValueError, TypeError):
            warnings.append(f"Monthly_Actuals (Row {row_num}): Row could not be parsed as valid monthly accounting actual.")

    # 6. Parse Startup_Assumptions
    assump_rows, col_errs = _read_sheet_rows("Startup_Assumptions", STARTUP_ASSUMPTIONS_COLUMNS)
    errors.extend(col_errs)
    parsed_assumptions: dict[str, Any] = {}
    for r in assump_rows:
        k = str(r.get("parameter_key") or "").strip()
        v = r.get("parameter_value")
        if k:
            parsed_assumptions[k] = v

    is_valid = len(errors) == 0 and len(valid_customers) >= 3 and len(valid_menu) >= 2

    if len(valid_customers) < 3 and not errors:
        errors.append(f"Insufficient survey records: Customer_Survey contains only {len(valid_customers)} valid response(s); minimum 3 required.")
        is_valid = False

    if len(valid_menu) < 2 and not errors:
        errors.append(f"Insufficient menu records: Menu_Unit_Economics contains only {len(valid_menu)} item(s); minimum 2 required.")
        is_valid = False

    return {
        "is_valid": is_valid,
        "errors": errors,
        "warnings": warnings,
        "stats": {
            "customer_survey_count": len(valid_customers),
            "competitor_survey_count": len(valid_competitors),
            "menu_items_count": len(valid_menu),
            "monthly_actuals_count": len(valid_actuals),
            "has_supervised_actuals": len(valid_actuals) >= 4,
        },
        "data": {
            "customer_survey": valid_customers,
            "competitor_survey": valid_competitors,
            "menu_unit_economics": valid_menu,
            "monthly_actuals": valid_actuals,
            "startup_assumptions": parsed_assumptions,
        },
    }
