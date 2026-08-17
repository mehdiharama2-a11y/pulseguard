from typing import Literal
from pydantic import BaseModel, Field

class AnalysisRequest(BaseModel):
    eventId: str
    organizationId: str
    latencyMs: float = Field(ge=0)
    statusCode: int | None = None
    eventType: Literal["transaction", "error", "latency", "system"]

class AnalysisResult(BaseModel):
    eventId: str
    zScore: float
    isAnomaly: bool
    riskLevel: Literal["low", "medium", "high", "critical"]
    mean: float
    standardDeviation: float
    p50: float
    p95: float
    p99: float
    sampleSize: int
