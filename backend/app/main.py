from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers.analysis import router as analysis_router
from app.routers.chat import router as chat_router
from app.routers.coffee_survey import router as coffee_survey_router
from app.routers.location import router as location_router
from app.routers.supermarket import router as supermarket_router

settings = get_settings()

app = FastAPI(
    title="WHATIF – A 360° Business Simulator API",
    description="AI-powered business simulation, weighted risk assessment, and map-based competitor intelligence.",
    version="1.0.0",
)

origins = [o.strip() for o in settings.frontend_origin.split(",") if o.strip()]
if "*" not in origins:
    origins.extend(["http://localhost:5173", "http://127.0.0.1:5173"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(origins)),
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analysis_router)
app.include_router(chat_router)
app.include_router(location_router)
app.include_router(coffee_survey_router)
app.include_router(supermarket_router)


@app.get("/")
async def root_info() -> dict:
    return {
        "service": settings.app_name,
        "status": "Backend API running",
        "frontend_url": "http://localhost:5173",
        "api_docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
async def health_check() -> dict:
    return {
        "status": "ok",
        "service": settings.app_name,
        "active_map_provider": settings.active_map_provider,
        "gemini_configured": bool(settings.gemini_api_key.strip()),
        "database_configured": bool(settings.database_url.strip()),
        "auth_enabled": False,
    }
