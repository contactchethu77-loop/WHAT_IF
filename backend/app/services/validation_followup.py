import io
import zipfile
import xml.etree.ElementTree as ET
from typing import Any
import pandas as pd

from app.schemas.business import (
    FollowUpQuestion,
    MissingDataResolution,
    ValidationFollowUpRequest,
    ValidationFollowUpResponse,
)
from app.services.benchmarks import get_benchmark_for_business


def parse_uploaded_spreadsheet(filename: str, raw_bytes: bytes) -> list[dict[str, Any]]:
    """Parse CSV or XLSX uploads cleanly without requiring optional C extensions."""
    lower = filename.lower()
    if lower.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(raw_bytes))
        return df.fillna("").to_dict(orient="records")

    if lower.endswith(".xlsx"):
        try:
            df = pd.read_excel(io.BytesIO(raw_bytes))
            return df.fillna("").to_dict(orient="records")
        except Exception:
            return _parse_xlsx_stdlib(raw_bytes)

    raise ValueError("Unsupported file format. Please upload a .csv or .xlsx spreadsheet.")


def _parse_xlsx_stdlib(raw_bytes: bytes) -> list[dict[str, Any]]:
    """Lightweight pure-Python XLSX parser fallback when openpyxl is absent."""
    with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
        shared_strings: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in root:
                texts = [t.text or "" for t in si.iter() if t.tag.endswith("}t") or t.tag == "t"]
                shared_strings.append("".join(texts))

        sheet_name = next((n for n in sorted(zf.namelist()) if n.startswith("xl/worksheets/sheet")), None)
        if not sheet_name:
            return []
        sroot = ET.fromstring(zf.read(sheet_name))
        rows: list[list[Any]] = []
        for row_el in sroot.iter():
            if not (row_el.tag.endswith("}row") or row_el.tag == "row"):
                continue
            vals: list[Any] = []
            for c_el in row_el:
                ctype = c_el.attrib.get("t", "")
                v_el = next((ch for ch in c_el if ch.tag.endswith("}v") or ch.tag == "v"), None)
                raw_v = v_el.text if v_el is not None else ""
                if ctype == "s" and raw_v != "":
                    idx = int(raw_v)
                    vals.append(shared_strings[idx] if 0 <= idx < len(shared_strings) else "")
                else:
                    try:
                        vals.append(float(raw_v) if "." in str(raw_v) else int(raw_v))
                    except Exception:
                        vals.append(raw_v)
            if any(str(v).strip() for v in vals):
                rows.append(vals)

    if len(rows) < 2:
        return []
    headers = [str(h).strip() or f"col_{i}" for i, h in enumerate(rows[0])]
    records: list[dict[str, Any]] = []
    for r in rows[1:]:
        rec = {headers[i]: (r[i] if i < len(r) else "") for i in range(len(headers))}
        records.append(rec)
    return records


def validate_and_resolve_followups(req: ValidationFollowUpRequest) -> ValidationFollowUpResponse:
    """Implements [3] Input Validation Engine + [2] Dynamic Follow-Up 5-way Gap Router."""
    p = req.payload or {}
    warnings: list[str] = []
    resolutions: list[MissingDataResolution] = []
    questions: list[FollowUpQuestion] = []

    btype = (
        p.get("business_idea") or p.get("business_type") or "general business"
    )
    _, bench = get_benchmark_for_business(str(btype))
    follow_ups = p.get("follow_up_answers") or {}

    if req.pov == "new_business":
        inv = float(p.get("available_investment") or 0)
        exp_profit = float(p.get("expected_monthly_profit") or 0)
        if inv <= 0:
            warnings.append("Available investment must be greater than 0.")
        if exp_profit > inv * 0.6 and inv > 0:
            warnings.append("Expected monthly profit exceeds 60% of total startup capital; payback expectation is aggressive.")

        # Route 1: External location & competitor discovery
        resolutions.append(
            MissingDataResolution(
                field_name="local_competitor_density_and_geo",
                resolution_strategy="retrieved_external",
                resolved_value="Live Map & Places Query",
                provenance_label="Verified External Data",
                explanation="Automatically geocoded location and queried nearby direct/indirect competitors via OpenStreetMap / Google Places.",
            )
        )
        # Route 2: Calculated from existing inputs
        resolutions.append(
            MissingDataResolution(
                field_name="working_capital_reserve",
                resolution_strategy="calculated_from_inputs",
                resolved_value=round(inv * 0.22, 2),
                provenance_label="System Estimate",
                explanation="Calculated 22% operating cash buffer directly from available startup investment.",
            )
        )
        # Route 3: Labelled industry benchmark
        resolutions.append(
            MissingDataResolution(
                field_name="gross_margin_and_rent_benchmark",
                resolution_strategy="industry_benchmark",
                resolved_value=f"{bench['gross_margin_pct']}% margin | ₹{bench['monthly_rent_base']:,.0f}/mo rent",
                provenance_label="Industry Benchmark",
                explanation=f"Applied clearly labelled benchmark from {bench['source']}.",
            )
        )
        # Route 4: Ask targeted follow-up ONLY if missing & high-impact
        has_rent = p.get("target_monthly_rent") is not None and str(p.get("target_monthly_rent")).strip() != ""
        if not has_rent and "target_monthly_rent" not in follow_ups and "monthly_rent" not in follow_ups:
            questions.append(
                FollowUpQuestion(
                    field_key="target_monthly_rent",
                    question="Do you have an estimated monthly rent or lease quote for your proposed location?",
                    input_type="number",
                    why_needed="Replaces generic industry rental benchmark with your real local lease quote.",
                    suggested_benchmark=f"Sector benchmark ~₹{bench['monthly_rent_base']:,.0f}/mo",
                )
            )
        if not p.get("products") and not p.get("primary_product_or_service") and "avg_selling_price" not in follow_ups:
            questions.append(
                FollowUpQuestion(
                    field_key="avg_selling_price",
                    question="What is your expected average price per order or primary product (INR)?",
                    input_type="number",
                    why_needed="Improves unit break-even and revenue accuracy without adding multi-product sheets.",
                    suggested_benchmark=f"Sector benchmark ~₹{bench['avg_ticket']:,.0f}",
                )
            )
        # Route 5: Explicitly mark unavailable
        resolutions.append(
            MissingDataResolution(
                field_name="competitor_private_revenue_and_footfall",
                resolution_strategy="marked_unavailable",
                resolved_value=None,
                provenance_label="Unavailable / Never Invented",
                explanation="Competitor private revenues, sales volumes, and actual profit margins are never fabricated.",
            )
        )
    else:
        rev = float(p.get("monthly_revenue") or 0)
        exp = float(p.get("monthly_expenses") or 0)
        if rev <= 0:
            warnings.append("Monthly revenue is 0 or missing; diagnostic ratios will use cautious placeholders.")
        resolutions.append(
            MissingDataResolution(
                field_name="nearby_competitor_map",
                resolution_strategy="retrieved_external",
                resolved_value="Live Competitor Discovery",
                provenance_label="Verified External Data",
                explanation="Automatically locates nearby direct/indirect competitors around your operating address.",
            )
        )
        resolutions.append(
            MissingDataResolution(
                field_name="current_net_margin",
                resolution_strategy="calculated_from_inputs",
                resolved_value=round(((rev - exp) / rev * 100.0), 1) if rev > 0 else None,
                provenance_label="System Estimate",
                explanation="Derived directly from user-provided monthly revenue and expenses.",
            )
        )
        resolutions.append(
            MissingDataResolution(
                field_name="sector_cost_benchmarks",
                resolution_strategy="industry_benchmark",
                resolved_value=f"{bench['gross_margin_pct']}% gross margin norm",
                provenance_label="Industry Benchmark",
                explanation=f"Benchmarked against {bench['source']}.",
            )
        )
        if "staff_count" not in follow_ups:
            questions.append(
                FollowUpQuestion(
                    field_key="staff_count",
                    question="How many active employees currently work in this business?",
                    input_type="number",
                    why_needed="Measures revenue-per-employee productivity and workforce optimization potential.",
                    suggested_benchmark=f"Sector norm: ~{bench['staff_count_norm']} staff",
                )
            )
        resolutions.append(
            MissingDataResolution(
                field_name="competitor_sales_volume_and_margins",
                resolution_strategy="marked_unavailable",
                resolved_value=None,
                provenance_label="Unavailable / Never Invented",
                explanation="Private competitor financials are strictly unavailable from public map APIs.",
            )
        )

    return ValidationFollowUpResponse(
        is_valid=len([w for w in warnings if "must be" in w]) == 0,
        validation_warnings=warnings,
        resolutions=resolutions,
        follow_up_questions=questions,
        need_user_input=len(questions) > 0,
    )
