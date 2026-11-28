"""Supermarket Product Profitability and Sales Analysis Engine for POV 2.

Implements exclusively:
1. FACTOR 1: Product Profitability Analysis (Profit per Unit, Total Product Profit, Highest/Lowest Profit, Profit Chart & Table).
2. FACTOR 2: Best & Worst-Selling Products (Quantity Sold, Ranking, Fast/Slow Moving, Sales Comparison, Optional Date Filtering).
"""

from datetime import datetime
import io
import re
from typing import Any
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
import pandas as pd


def _normalize_header(header: str) -> str:
    """Normalize column header to lowercase alphanumeric for robust fuzzy matching."""
    return re.sub(r"[^a-z0-9]", "", str(header).lower())


def _clean_number(val: Any) -> float:
    """Extract float from number/string, stripping currency symbols, commas, spaces."""
    if val is None or pd.isna(val):
        return 0.0
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip()
    s = re.sub(r"[₹$,\sRs\.A-Za-z]", "", s)
    try:
        return float(s) if s else 0.0
    except ValueError:
        return 0.0


def identify_columns(headers: list[str]) -> dict[str, str | None]:
    """Map required columns using flexible aliases."""
    col_map: dict[str, str | None] = {
        "product_name": None,
        "purchase_price": None,
        "selling_price": None,
        "quantity_sold": None,
        "sales_date": None,
    }

    norm_headers = {h: _normalize_header(h) for h in headers}

    # 1. Product Name
    for h, nh in norm_headers.items():
        if any(token in nh for token in ["productname", "itemname", "product", "item", "description"]):
            col_map["product_name"] = h
            break
    if not col_map["product_name"]:
        for h, nh in norm_headers.items():
            if nh in ["name", "title", "sku"]:
                col_map["product_name"] = h
                break

    # 2. Purchase Price
    for h, nh in norm_headers.items():
        if any(token in nh for token in ["purchaseprice", "costprice", "buyingprice", "unitcost", "purchase", "cost", "buying", "cogs"]):
            col_map["purchase_price"] = h
            break

    # 3. Selling Price
    for h, nh in norm_headers.items():
        if any(token in nh for token in ["sellingprice", "saleprice", "unitprice", "retailprice", "mrp", "price", "selling", "sale"]):
            # Make sure it's not purchase price
            if h != col_map["purchase_price"]:
                col_map["selling_price"] = h
                break

    # 4. Quantity Sold
    for h, nh in norm_headers.items():
        if any(token in nh for token in ["quantitysold", "qtysold", "unitssold", "salesqty", "salesquantity", "quantity", "qty", "volume", "sold"]):
            col_map["quantity_sold"] = h
            break

    # 5. Sales Date (optional)
    for h, nh in norm_headers.items():
        if any(token in nh for token in ["salesdate", "date", "invoicedate", "transactiondate", "saledate", "day"]):
            col_map["sales_date"] = h
            break

    return col_map


def parse_and_analyze_dataset(
    file_bytes: bytes,
    filename: str,
    start_date: str | None = None,
    end_date: str | None = None,
) -> dict[str, Any]:
    """Parses Excel or CSV, validates columns, computes Factor 1 and Factor 2 results."""
    # 1. Load into DataFrame
    fname = filename.lower()
    df: pd.DataFrame
    try:
        if fname.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(file_bytes), engine="openpyxl")
        else:
            # CSV attempt with fallback encodings
            try:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding="utf-8")
            except Exception:
                df = pd.read_csv(io.BytesIO(file_bytes), encoding="latin1")
    except Exception as e:
        return {
            "success": False,
            "error": f"Failed to parse file: {str(e)}. Please upload a valid .xlsx or .csv spreadsheet.",
        }

    if df.empty:
        return {"success": False, "error": "The uploaded dataset is empty."}

    # 2. Match Columns
    headers = [str(c).strip() for c in df.columns]
    col_map = identify_columns(headers)

    missing: list[str] = []
    if not col_map["product_name"]:
        missing.append("Product Name")
    if not col_map["purchase_price"]:
        missing.append("Purchase Price")
    if not col_map["selling_price"]:
        missing.append("Selling Price")
    if not col_map["quantity_sold"]:
        missing.append("Quantity Sold")

    if missing:
        return {
            "success": False,
            "error": f"Missing required column(s): {', '.join(missing)}. Detected columns: {', '.join(headers)}. "
                     "Please ensure your dataset contains Product Name, Purchase Price, Selling Price, and Quantity Sold.",
        }

    prod_col = col_map["product_name"]
    buy_col = col_map["purchase_price"]
    sell_col = col_map["selling_price"]
    qty_col = col_map["quantity_sold"]
    date_col = col_map["sales_date"]

    # 3. Clean and normalize records
    cleaned_rows: list[dict[str, Any]] = []
    available_dates: set[str] = set()

    for _, row in df.iterrows():
        p_name = str(row.get(prod_col, "")).strip()
        if not p_name or p_name.lower() in ["nan", "none", "null", "total", "average"]:
            continue

        buy_price = _clean_number(row.get(buy_col))
        sell_price = _clean_number(row.get(sell_col))
        qty = _clean_number(row.get(qty_col))

        if qty < 0:
            qty = 0.0

        # Optional date parsing
        s_date_str: str | None = None
        if date_col and pd.notna(row.get(date_col)):
            raw_date = row.get(date_col)
            try:
                if isinstance(raw_date, (datetime, pd.Timestamp)):
                    s_date_str = raw_date.strftime("%Y-%m-%d")
                else:
                    dt = pd.to_datetime(str(raw_date), errors="coerce")
                    if pd.notna(dt):
                        s_date_str = dt.strftime("%Y-%m-%d")
            except Exception:
                s_date_str = None

        if s_date_str:
            available_dates.add(s_date_str)

        # Apply date filter if provided
        if start_date and s_date_str and s_date_str < start_date:
            continue
        if end_date and s_date_str and s_date_str > end_date:
            continue

        cleaned_rows.append({
            "product_name": p_name,
            "purchase_price": buy_price,
            "selling_price": sell_price,
            "quantity_sold": qty,
            "sales_date": s_date_str,
        })

    if not cleaned_rows:
        return {
            "success": False,
            "error": "No valid product records found after cleaning. Please verify that price and quantity values are valid numbers.",
        }

    # 4. Aggregate by Product Name (to handle multi-transaction product entries)
    prod_agg: dict[str, dict[str, float]] = {}
    for r in cleaned_rows:
        p_name = r["product_name"]
        q = r["quantity_sold"]
        b = r["purchase_price"]
        s = r["selling_price"]
        if p_name not in prod_agg:
            prod_agg[p_name] = {
                "quantity_sold": 0.0,
                "total_cost": 0.0,
                "total_revenue": 0.0,
                "entry_count": 0,
            }
        prod_agg[p_name]["quantity_sold"] += q
        prod_agg[p_name]["total_cost"] += (b * q)
        prod_agg[p_name]["total_revenue"] += (s * q)
        prod_agg[p_name]["entry_count"] += 1

    # 5. Compute Factor 1 & Factor 2 metrics for every product
    product_metrics: list[dict[str, Any]] = []
    total_supermarket_revenue = 0.0
    total_supermarket_cost = 0.0
    total_supermarket_profit = 0.0
    total_supermarket_units = 0.0

    for p_name, agg in prod_agg.items():
        qty = agg["quantity_sold"]
        t_rev = agg["total_revenue"]
        t_cost = agg["total_cost"]

        # Compute effective unit prices
        avg_sell_price = round(t_rev / qty, 2) if qty > 0 else 0.0
        avg_buy_price = round(t_cost / qty, 2) if qty > 0 else 0.0

        # Factor 1 core calculations:
        # Profit per Unit = Selling Price − Purchase Price
        profit_per_unit = round(avg_sell_price - avg_buy_price, 2)
        # Total Product Profit = Profit per Unit × Quantity Sold
        total_product_profit = round(profit_per_unit * qty, 2)

        margin_pct = round((profit_per_unit / avg_sell_price * 100), 1) if avg_sell_price > 0 else 0.0

        total_supermarket_revenue += t_rev
        total_supermarket_cost += t_cost
        total_supermarket_profit += total_product_profit
        total_supermarket_units += qty

        product_metrics.append({
            "product_name": p_name,
            "purchase_price": avg_buy_price,
            "selling_price": avg_sell_price,
            "quantity_sold": int(round(qty)),
            "profit_per_unit": profit_per_unit,
            "total_product_profit": total_product_profit,
            "profit_margin_pct": margin_pct,
            "total_revenue": round(t_rev, 2),
            "total_cost": round(t_cost, 2),
        })

    product_count = len(product_metrics)
    avg_qty = total_supermarket_units / product_count if product_count > 0 else 0.0

    # 6. Factor 1: Sort by Profitability & Identify Highest / Lowest Profit
    profit_sorted = sorted(product_metrics, key=lambda x: x["total_product_profit"], reverse=True)
    highest_profit_product = profit_sorted[0] if profit_sorted else None
    lowest_profit_product = profit_sorted[-1] if profit_sorted else None

    # 7. Factor 2: Sort by Quantity Sold & Identify Best / Worst-Selling Products
    sales_sorted = sorted(product_metrics, key=lambda x: x["quantity_sold"], reverse=True)
    best_selling_product = sales_sorted[0] if sales_sorted else None
    worst_selling_product = sales_sorted[-1] if sales_sorted else None

    # Classify fast-moving vs. slow-moving products
    ranked_products: list[dict[str, Any]] = []
    fast_moving_count = 0
    slow_moving_count = 0

    for rank, p in enumerate(sales_sorted, start=1):
        q = p["quantity_sold"]
        share_pct = round((q / total_supermarket_units * 100), 1) if total_supermarket_units > 0 else 0.0
        
        # Fast moving: above average sales volume
        # Slow moving: under 50% of average sales volume
        if q >= avg_qty:
            movement_status = "Fast-Moving"
            fast_moving_count += 1
        elif q <= (avg_qty * 0.45):
            movement_status = "Slow-Moving"
            slow_moving_count += 1
        else:
            movement_status = "Moderate-Moving"

        p_copy = dict(p)
        p_copy["sales_rank"] = rank
        p_copy["sales_share_pct"] = share_pct
        p_copy["movement_status"] = movement_status
        ranked_products.append(p_copy)

    # 8. Business Recommendations derived strictly from calculated results
    recommendations: list[dict[str, str]] = []

    if highest_profit_product:
        recommendations.append({
            "category": "Profit Maximization",
            "icon": "TrendingUp",
            "title": f"Focus on High-Profit Generator: {highest_profit_product['product_name']}",
            "recommendation": (
                f"{highest_profit_product['product_name']} is your highest-profit item, generating ₹{highest_profit_product['total_product_profit']:,.2f} "
                f"total profit with a {highest_profit_product['profit_margin_pct']}% unit margin (₹{highest_profit_product['profit_per_unit']} profit/unit). "
                "Allocate prime entrance and eye-level shelf space, run bundled promotions, and secure volume discounts from distributors."
            ),
        })

    if lowest_profit_product:
        if lowest_profit_product["total_product_profit"] < 0:
            recommendations.append({
                "category": "Loss Prevention",
                "icon": "AlertTriangle",
                "title": f"Urgent Pricing Review: {lowest_profit_product['product_name']} Operating at a Loss",
                "recommendation": (
                    f"{lowest_profit_product['product_name']} is currently losing ₹{abs(lowest_profit_product['profit_per_unit'])} per unit "
                    f"(Total loss: -₹{abs(lowest_profit_product['total_product_profit']):,.2f}). Immediately renegotiate supplier procurement cost or increase selling price to avoid eroding supermarket margins."
                ),
            })
        else:
            recommendations.append({
                "category": "Margin Improvement",
                "icon": "Sliders",
                "title": f"Review Pricing on Low-Profit Item: {lowest_profit_product['product_name']}",
                "recommendation": (
                    f"{lowest_profit_product['product_name']} generated the lowest total profit (₹{lowest_profit_product['total_product_profit']:,.2f}) "
                    f"with only a {lowest_profit_product['profit_margin_pct']}% margin. Review whether a 5–10% price markup or negotiating bulk supplier pricing can lift contribution without impacting customer footfall."
                ),
            })

    if best_selling_product:
        recommendations.append({
            "category": "Stock & Availability",
            "icon": "PackageCheck",
            "title": f"Maintain Continuous Buffer Stock for Best-Seller: {best_selling_product['product_name']}",
            "recommendation": (
                f"{best_selling_product['product_name']} is your #1 top-seller with {best_selling_product['quantity_sold']} units sold. "
                "Maintain a 7–10 day safety buffer stock to prevent stockouts and establish automated reorder triggers with suppliers."
            ),
        })

    if worst_selling_product and worst_selling_product["product_name"] != (best_selling_product["product_name"] if best_selling_product else ""):
        recommendations.append({
            "category": "Inventory Rationalization",
            "icon": "PackageMinus",
            "title": f"Rationalize Slow-Moving Stock: {worst_selling_product['product_name']}",
            "recommendation": (
                f"{worst_selling_product['product_name']} is your lowest-selling item with only {worst_selling_product['quantity_sold']} units sold. "
                "Bundle with fast-moving staples, offer clearance pricing, or reduce reorder quantities to free up working capital and shelf space."
            ),
        })

    # Cross-factor insight: Fast-selling with low margin vs Slow-selling with high margin
    if best_selling_product and highest_profit_product and best_selling_product["product_name"] != highest_profit_product["product_name"]:
        recommendations.append({
            "category": "Merchandising Strategy",
            "icon": "Lightbulb",
            "title": "Cross-Merchandising Strategy",
            "recommendation": (
                f"Place high-profit {highest_profit_product['product_name']} directly adjacent to high-velocity staple {best_selling_product['product_name']} "
                "to encourage basket cross-purchases from high customer footfall."
            ),
        })

    date_list = sorted(list(available_dates))
    min_date = date_list[0] if date_list else None
    max_date = date_list[-1] if date_list else None

    return {
        "success": True,
        "filename": filename,
        "summary": {
            "total_products": product_count,
            "total_units_sold": int(round(total_supermarket_units)),
            "total_revenue": round(total_supermarket_revenue, 2),
            "total_cost": round(total_supermarket_cost, 2),
            "total_profit": round(total_supermarket_profit, 2),
            "overall_profit_margin_pct": round((total_supermarket_profit / total_supermarket_revenue * 100), 1) if total_supermarket_revenue > 0 else 0.0,
            "average_profit_per_product": round(total_supermarket_profit / product_count, 2) if product_count > 0 else 0.0,
            "fast_moving_count": fast_moving_count,
            "slow_moving_count": slow_moving_count,
            "has_dates": bool(min_date and max_date),
            "min_date": min_date,
            "max_date": max_date,
            "filtered_start_date": start_date,
            "filtered_end_date": end_date,
        },
        "factor_1_profitability": {
            "highest_profit_product": highest_profit_product,
            "lowest_profit_product": lowest_profit_product,
            "product_profit_table": profit_sorted,
            "chart_data": [
                {
                    "product_name": p["product_name"],
                    "total_profit": p["total_product_profit"],
                    "profit_per_unit": p["profit_per_unit"],
                    "margin_pct": p["profit_margin_pct"],
                }
                for p in profit_sorted[:15]  # Top 15 for readable bar chart
            ],
        },
        "factor_2_sales_performance": {
            "best_selling_product": best_selling_product,
            "worst_selling_product": worst_selling_product,
            "product_ranking_table": ranked_products,
            "chart_data": [
                {
                    "product_name": p["product_name"],
                    "quantity_sold": p["quantity_sold"],
                    "sales_share_pct": p["sales_share_pct"],
                    "movement_status": p["movement_status"],
                }
                for p in ranked_products[:15]  # Top 15 for readable sales comparison chart
            ],
        },
        "recommendations": recommendations,
    }


def get_default_supermarket_demo_data() -> bytes:
    """Generates an in-memory Excel workbook with realistic supermarket product data."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Supermarket_Sales"

    headers = ["Product Name", "Purchase Price", "Selling Price", "Quantity Sold", "Sales Date"]
    ws.append(headers)

    demo_products = [
        ("Fortune Sunlite Sunflower Oil (1L)", 110.0, 138.0, 420, "2026-11-01"),
        ("India Gate Basmati Rice Feast (5kg)", 380.0, 520.0, 185, "2026-11-02"),
        ("Tata Sampann Toor Dal (1kg)", 135.0, 172.0, 310, "2026-11-03"),
        ("Aashirvaad Superior MP Sharbati Atta (5kg)", 240.0, 295.0, 260, "2026-11-04"),
        ("Tata Tea Gold (500g)", 245.0, 310.0, 290, "2026-11-05"),
        ("Amul Pure Cow Ghee (500ml)", 290.0, 345.0, 140, "2026-11-06"),
        ("Surf Excel Easy Wash Detergent (1kg)", 118.0, 145.0, 380, "2026-11-07"),
        ("Britannia Good Day Butter Cookies (250g)", 28.0, 40.0, 550, "2026-11-08"),
        ("Dettol Original Germ Protection Soap (4-pack)", 125.0, 160.0, 215, "2026-11-09"),
        ("Maggi 2-Minute Masala Noodles (8-pack)", 88.0, 112.0, 480, "2026-11-10"),
        ("Colgate MaxFresh Spicy Fresh Toothpaste (150g)", 82.0, 105.0, 240, "2026-11-11"),
        ("Cadbury Dairy Milk Silk Chocolate (150g)", 135.0, 185.0, 330, "2026-11-12"),
        ("Lay's India's Magic Masala Potato Chips (50g)", 14.5, 20.0, 620, "2026-11-13"),
        ("Tropicana 100% Mixed Fruit Juice (1L)", 105.0, 140.0, 110, "2026-11-14"),
        ("Everest Garam Masala Powder (100g)", 68.0, 85.0, 95, "2026-11-15"),
        ("Nivea Soft Moisturizing Cream (100ml)", 175.0, 230.0, 75, "2026-11-16"),
        ("Parle-G Glucose Biscuits (800g Value Pack)", 72.0, 80.0, 710, "2026-11-17"),
        ("Vim Dishwash Gel Lemon (500ml)", 92.0, 120.0, 275, "2026-11-18"),
        ("Saffola Gold Pro Healthy Lifestyle Oil (1L)", 142.0, 178.0, 165, "2026-11-19"),
        ("Brooke Bond Red Label Natural Care Tea (500g)", 270.0, 330.0, 220, "2026-11-20"),
    ]

    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="173F35", end_color="173F35", fill_type="solid")
    border = Border(
        left=Side(style="thin", color="D1D5DB"),
        right=Side(style="thin", color="D1D5DB"),
        top=Side(style="thin", color="D1D5DB"),
        bottom=Side(style="thin", color="D1D5DB"),
    )

    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border

    for row_idx, item in enumerate(demo_products, start=2):
        ws.append(list(item))
        for col_idx in range(1, len(item) + 1):
            cell = ws.cell(row=row_idx, column=col_idx)
            cell.border = border
            if col_idx in [2, 3]:
                cell.number_format = "₹#,##0.00"
            elif col_idx == 4:
                cell.number_format = "#,##0"

    ws.column_dimensions["A"].width = 46
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 18
    ws.column_dimensions["D"].width = 18
    ws.column_dimensions["E"].width = 16

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
