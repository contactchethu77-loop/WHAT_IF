from fpdf import FPDF
from fpdf.enums import XPos, YPos
from app.schemas.business import FullAnalysisResponse


def _safe_ascii(text: str) -> str:
    return (
        str(text)
        .replace("₹", "Rs. ")
        .replace("–", "-")
        .replace("—", "-")
        .replace("·", "|")
        .replace("°", " deg ")
        .replace("’", "'")
        .replace("“", '"')
        .replace("”", '"')
        .encode("latin-1", "replace")
        .decode("latin-1")
    )


def build_decision_pdf(report: FullAnalysisResponse) -> bytes:
    """Generates a clean downloadable PDF Business Decision Report using fpdf2."""
    pdf = FPDF()
    pdf.set_margins(12, 12, 12)
    pdf.set_auto_page_break(auto=True, margin=14)
    pdf.add_page()
    usable_w = 186

    # Header banner (Forest Green brand)
    pdf.set_fill_color(23, 63, 53)  # #173F35 Forest Green
    pdf.rect(0, 0, 210, 30, "F")
    pdf.set_text_color(252, 250, 245)  # #FCFAF5 Sand Warm
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_xy(12, 8)
    pdf.cell(usable_w, 8, _safe_ascii("WHATIF - A 360 Business Simulator | Decision Report"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(12)
    pdf.cell(usable_w, 6, _safe_ascii(f"Business: {report.business_title}  |  POV: {report.pov.replace('_', ' ').title()}  |  Location: {report.location_label}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.ln(10)
    pdf.set_x(12)
    pdf.set_text_color(16, 47, 40)  # #102F28 Deep Forest Green

    # Final Decision & Risk Banner
    pdf.set_font("Helvetica", "B", 13)
    pdf.cell(usable_w, 8, _safe_ascii(f"FINAL VERDICT: {report.final_decision.verdict}  (Readiness: {report.final_decision.overall_readiness_score}/100)"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "B", 11.5)
    pdf.set_text_color(185, 28, 28)
    pdf.multi_cell(usable_w, 6, _safe_ascii(f"BUSINESS RISK SCORE: {report.risk_assessment.business_risk_score_pct}% ({report.risk_assessment.risk_category}) | Location & Competition Share: {report.risk_assessment.location_and_competition_contribution_pct}%"))
    pdf.set_text_color(71, 85, 105)
    pdf.set_font("Helvetica", "I", 8.5)
    pdf.set_x(12)
    pdf.multi_cell(usable_w, 4.5, _safe_ascii(report.risk_assessment.disclaimer))
    pdf.ln(3)

    # Financial Summary
    fin = report.financial_overview
    pdf.set_x(12)
    pdf.set_text_color(15, 23, 42)
    pdf.set_font("Helvetica", "B", 11.5)
    pdf.cell(usable_w, 7, "1. Financial & Scenario Overview (INR)", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 9.5)
    pdf.set_x(12)
    pdf.multi_cell(
        usable_w, 5,
        _safe_ascii(
            f"Monthly Revenue: Rs. {fin['monthly_revenue']:,.2f}  |  Monthly Expenses: Rs. {fin['monthly_expenses']:,.2f}  |  "
            f"Net Profit: Rs. {fin['monthly_profit']:,.2f} ({fin['profit_margin_pct']}%)  |  Break-Even: Rs. {fin['break_even_revenue']:,.2f}/mo  |  Annual ROI: {fin['roi_annual_pct']}%"
        ),
    )
    pdf.ln(2)
    for sc in report.scenarios:
        pdf.set_x(12)
        pdf.multi_cell(
            usable_w, 5,
            _safe_ascii(f"  - {sc.scenario_name}: Rev Rs. {sc.monthly_revenue:,.0f} | Exp Rs. {sc.monthly_expenses:,.0f} | Profit Rs. {sc.monthly_profit:,.0f} ({sc.profit_margin_pct}%) | Risk {sc.risk_score_pct}%"),
        )

    # Map & Competitor Intelligence
    mkt = report.market_analysis
    pdf.ln(3)
    pdf.set_x(12)
    pdf.set_font("Helvetica", "B", 11.5)
    pdf.cell(usable_w, 7, "2. Map-Based Market & Competitor Analysis", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 9.5)
    pdf.set_x(12)
    pdf.multi_cell(
        usable_w, 5,
        _safe_ascii(
            f"Radius: {mkt.radius_m} m ({mkt.area_km2} km2) | Provider: {mkt.provider} | Suitability Score: {mkt.location_suitability_score}/100 | "
            f"Direct Competitors: {mkt.direct_competitors_count} | Indirect: {mkt.indirect_competitors_count} | Related Anchors: {mkt.related_businesses_count} | "
            f"Status: {mkt.saturation_status}"
        ),
    )

    # Gemini Insights & Action Plan
    pdf.ln(3)
    pdf.set_x(12)
    pdf.set_font("Helvetica", "B", 11.5)
    pdf.cell(usable_w, 7, "3. Key Reasons, Top Risks & Recommended Action Plan", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 9.5)
    for r in report.final_decision.reasons:
        pdf.set_x(12)
        pdf.multi_cell(usable_w, 5, _safe_ascii(f"  * {r}"))
    for a in report.final_decision.suggested_actions:
        pdf.set_x(12)
        pdf.multi_cell(usable_w, 5, _safe_ascii(f"  -> {a}"))

    pdf.ln(3)
    pdf.set_x(12)
    pdf.set_font("Helvetica", "B", 10.5)
    pdf.cell(usable_w, 6, "4. Data Provenance & Integrity Disclosure", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font("Helvetica", "", 8.5)
    for d in report.provenance_summary.disclosures:
        pdf.set_x(12)
        pdf.multi_cell(usable_w, 4.5, _safe_ascii(f"  - {d}"))

    return bytes(pdf.output())
