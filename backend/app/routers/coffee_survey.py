"""Dedicated API Router for Tumakuru Coffee Shop Field Survey, Dataset Versioning & Boundary Endpoints."""

from fastapi import APIRouter, File, HTTPException, Response, UploadFile
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.services.dataset_manager import (
    get_active_dataset_info,
    get_active_dataset_payload,
    upload_and_activate_dataset,
)
from app.services.excel_survey_service import (
    TEMPLATE_FILENAME,
    generate_coffee_survey_workbook,
)
from app.services.tumakuru_boundary import (
    get_tumakuru_boundary_geojson,
    validate_tumakuru_city_location,
)

router = APIRouter(prefix="/api/coffee", tags=["Tumakuru Coffee Shop Data & Boundaries"])


class LocationValidationRequest(BaseModel):
    lat: float | None = None
    lng: float | None = None
    pin_code: str | None = None


class LocationValidationResponse(BaseModel):
    is_valid: bool
    message: str
    city: str = "Tumakuru"
    state: str = "Karnataka"
    country: str = "India"


@router.get("/template")
async def endpoint_download_survey_template() -> Response:
    """Downloads the official WHATIF_Tumakuru_CoffeeShop_Field_Survey_Template.xlsx Excel workbook."""
    content = generate_coffee_survey_workbook()
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{TEMPLATE_FILENAME}"'},
    )


@router.post("/upload-survey")
async def endpoint_upload_survey_workbook(file: UploadFile = File(...)) -> dict:
    """Uploads, validates, versions, and activates a completed Tumakuru coffee shop Excel survey.

    If validation fails, cleanly reports errors and preserves the previous active dataset version.
    """
    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    filename = file.filename or TEMPLATE_FILENAME
    res = upload_and_activate_dataset(filename, raw_bytes)
    if not res.get("success", False):
        return JSONResponse(status_code=422, content=res)
    return res


@router.get("/active-dataset")
async def endpoint_get_active_dataset_info() -> dict:
    """Returns active dataset version, upload timestamp, survey record counts, and training status for the UI panel."""
    return get_active_dataset_info()


@router.get("/boundary")
async def endpoint_get_tumakuru_boundary() -> dict:
    """Returns official GeoJSON polygon and metadata for Tumakuru City Municipal Corporation."""
    return get_tumakuru_boundary_geojson()


@router.post("/validate-location", response_model=LocationValidationResponse)
async def endpoint_validate_location(req: LocationValidationRequest) -> LocationValidationResponse:
    """Checks whether the requested location coordinates or postal PIN lie strictly inside Tumakuru city limits."""
    is_valid, msg = validate_tumakuru_city_location(req.lat, req.lng, req.pin_code)
    return LocationValidationResponse(is_valid=is_valid, message=msg)
