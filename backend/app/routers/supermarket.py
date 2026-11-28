"""FastAPI Router for POV 2 Supermarket Product Profitability & Sales Performance."""

from fastapi import APIRouter, File, HTTPException, Query, Response, UploadFile
from fastapi.responses import JSONResponse

from app.services.supermarket_service import (
    get_default_supermarket_demo_data,
    parse_and_analyze_dataset,
)

router = APIRouter(prefix="/api/supermarket", tags=["POV 2: Supermarket Analysis"])


@router.get("/template")
async def endpoint_download_template() -> Response:
    """Download official Excel template for Supermarket Product Sales analysis."""
    content = get_default_supermarket_demo_data()
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="WHATIF_Supermarket_Product_Dataset_Template.xlsx"'},
    )


@router.get("/demo")
async def endpoint_supermarket_demo(
    start_date: str | None = Query(None, description="Optional YYYY-MM-DD start date filter"),
    end_date: str | None = Query(None, description="Optional YYYY-MM-DD end date filter"),
) -> dict:
    """Runs dynamic Factor 1 & Factor 2 analysis using the realistic supermarket demo dataset."""
    demo_bytes = get_default_supermarket_demo_data()
    result = parse_and_analyze_dataset(
        demo_bytes,
        filename="Supermarket_Demo_Dataset.xlsx",
        start_date=start_date,
        end_date=end_date,
    )
    if not result.get("success", False):
        raise HTTPException(status_code=422, detail=result.get("error", "Failed to process demo dataset"))
    return result


@router.post("/upload")
async def endpoint_supermarket_upload(
    file: UploadFile = File(...),
    start_date: str | None = Query(None, description="Optional YYYY-MM-DD start date filter"),
    end_date: str | None = Query(None, description="Optional YYYY-MM-DD end date filter"),
) -> dict:
    """Uploads an Excel or CSV dataset, validates required columns, and computes Factor 1 & Factor 2."""
    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    filename = file.filename or "dataset.xlsx"
    result = parse_and_analyze_dataset(
        raw_bytes,
        filename=filename,
        start_date=start_date,
        end_date=end_date,
    )

    if not result.get("success", False):
        return JSONResponse(status_code=422, content=result)

    return result
