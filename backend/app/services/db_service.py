"""Optional PostgreSQL / Supabase persistence layer with strict Actual vs Simulation separation."""

from datetime import datetime, timezone
import json
from typing import Any
from sqlalchemy import Column, DateTime, Float, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import get_settings

Base = declarative_base()


# ---------------------------------------------------------------------------
# Cluster A: Actual Historical & Verified External Entities
# ---------------------------------------------------------------------------
class ActualBusinessRecord(Base):
    __tablename__ = "actual_business_details"
    id = Column(String(64), primary_key=True)
    pov = Column(String(32), nullable=False)
    business_title = Column(String(256), nullable=False)
    locality = Column(String(256), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    parameters_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class ActualCompetitorCache(Base):
    __tablename__ = "actual_competitor_information"
    id = Column(Integer, primary_key=True, autoincrement=True)
    analysis_id = Column(String(64), nullable=False, index=True)
    provider = Column(String(64), nullable=False)
    total_discovered = Column(Integer, nullable=False)
    competitors_json = Column(Text, nullable=False)
    retrieved_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


# ---------------------------------------------------------------------------
# Cluster B: Hypothetical Simulation, Risk & Advisory Entities (Strictly Separated!)
# ---------------------------------------------------------------------------
class HypotheticalSimulationResult(Base):
    __tablename__ = "hypothetical_simulation_results"
    id = Column(Integer, primary_key=True, autoincrement=True)
    analysis_id = Column(String(64), nullable=False, index=True)
    scenarios_json = Column(Text, nullable=False)
    forecasts_json = Column(Text, nullable=False)
    risk_score_pct = Column(Float, nullable=False)
    risk_category = Column(String(32), nullable=False)
    decision_verdict = Column(String(64), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


def persist_analysis_if_enabled(
    analysis_id: str,
    pov: str,
    business_title: str,
    locality: str,
    lat: float,
    lng: float,
    parameters: dict[str, Any],
    competitors: list[dict[str, Any]],
    provider: str,
    scenarios: list[dict[str, Any]],
    forecasts: list[dict[str, Any]],
    risk_score: float,
    risk_category: str,
    verdict: str,
    requested: bool,
) -> tuple[bool, str]:
    settings = get_settings()
    if not requested:
        return False, "Persistence skipped (MVP stateless session mode)."
    if not settings.database_url.strip():
        return False, "DATABASE_URL not configured — running stateless MVP mode without PostgreSQL persistence."

    try:
        engine = create_engine(settings.database_url, pool_pre_ping=True)
        Base.metadata.create_all(engine)
        SessionLocal = sessionmaker(bind=engine)
        with SessionLocal() as session:
            session.add(
                ActualBusinessRecord(
                    id=analysis_id,
                    pov=pov,
                    business_title=business_title,
                    locality=locality,
                    lat=lat,
                    lng=lng,
                    parameters_json=json.dumps(parameters, default=str),
                )
            )
            session.add(
                ActualCompetitorCache(
                    analysis_id=analysis_id,
                    provider=provider,
                    total_discovered=len(competitors),
                    competitors_json=json.dumps(competitors[:100], default=str),
                )
            )
            session.add(
                HypotheticalSimulationResult(
                    analysis_id=analysis_id,
                    scenarios_json=json.dumps(scenarios, default=str),
                    forecasts_json=json.dumps(forecasts, default=str),
                    risk_score_pct=risk_score,
                    risk_category=risk_category,
                    decision_verdict=verdict,
                )
            )
            session.commit()
        return True, "Persisted actual business/geo records and hypothetical simulation outputs into separated PostgreSQL tables."
    except Exception as exc:
        return False, f"Optional database persistence failed cleanly without interrupting analysis: {exc}"
