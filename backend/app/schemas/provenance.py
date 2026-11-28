from enum import Enum
from typing import Any
from pydantic import BaseModel, Field


class DataProvenance(str, Enum):
    USER_PROVIDED = "user_provided"
    VERIFIED_EXTERNAL = "verified_external"
    INDUSTRY_BENCHMARK = "industry_benchmark"
    SYSTEM_ESTIMATE = "system_estimate"
    ASSUMPTION_UNAVAILABLE = "assumption_unavailable"


class TrackedValue(BaseModel):
    """Explicitly tags every data point with its provenance and caveats."""

    label: str
    value: Any = None
    unit: str | None = None
    provenance: DataProvenance
    source: str
    note: str | None = None
    is_available: bool = True


class ProvenanceSummary(BaseModel):
    user_provided_count: int = 0
    verified_external_count: int = 0
    industry_benchmark_count: int = 0
    system_estimate_count: int = 0
    unavailable_or_assumed_count: int = 0
    disclosures: list[str] = Field(default_factory=list)
