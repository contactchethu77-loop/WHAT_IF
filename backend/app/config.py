from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables (never exposed to clients)."""

    app_name: str = "WHATIF – A 360° Business Simulator"
    environment: str = "development"
    map_provider: str = "osm"  # "osm" or "google"
    google_maps_api_key: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-flash-lite-latest"
    database_url: str = ""
    frontend_origin: str = "http://localhost:5173"
    geocode_cache_ttl_seconds: int = 3600
    discovery_cache_ttl_seconds: int = 1800

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def active_map_provider(self) -> str:
        """Use Google Maps/Places when explicitly selected and API key is configured; else OSM."""
        if self.map_provider.lower() == "google" and self.google_maps_api_key.strip():
            return "google"
        return "osm"


@lru_cache
def get_settings() -> Settings:
    return Settings()
