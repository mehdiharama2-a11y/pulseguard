from collections import defaultdict, deque
from math import sqrt
from threading import Lock
from .models import AnalysisRequest, AnalysisResult

class StreamingAnalyzer:
    """Thread-safe rolling latency analyzer; state is isolated by tenant."""
    def __init__(self, window_size: int = 1000, min_samples: int = 10, threshold: float = 3.0):
        self.windows: dict[str, deque[float]] = defaultdict(lambda: deque(maxlen=window_size))
        self.min_samples = min_samples
        self.threshold = threshold
        self.lock = Lock()

    def analyze(self, request: AnalysisRequest) -> AnalysisResult:
        with self.lock:
            window = self.windows[request.organizationId]
            historical = list(window)
            mean = sum(historical) / len(historical) if historical else request.latencyMs
            std = self._std(historical)
            z_score = (request.latencyMs - mean) / std if std > 1e-9 else 0.0
            enough_data = len(historical) >= self.min_samples
            status_risk = request.eventType == "error" or (request.statusCode or 0) >= 500
            is_anomaly = enough_data and abs(z_score) >= self.threshold
            risk = self._risk(abs(z_score), is_anomaly, status_risk)
            window.append(request.latencyMs)
            values = list(window)
            p50, p95, p99 = (self._percentile(values, p) for p in (50, 95, 99))
            return AnalysisResult(eventId=request.eventId, zScore=round(z_score, 4), isAnomaly=is_anomaly,
                riskLevel=risk, mean=round(sum(values) / len(values), 2), standardDeviation=round(self._std(values), 2),
                p50=round(float(p50), 2), p95=round(float(p95), 2), p99=round(float(p99), 2), sampleSize=len(values))

    @staticmethod
    def _std(values: list[float]) -> float:
        if len(values) < 2: return 0.0
        mean = sum(values) / len(values)
        return sqrt(sum((value - mean) ** 2 for value in values) / len(values))

    @staticmethod
    def _percentile(values: list[float], percentile: float) -> float:
        ordered = sorted(values)
        position = (len(ordered) - 1) * percentile / 100
        lower, upper = int(position), min(int(position) + 1, len(ordered) - 1)
        fraction = position - lower
        return ordered[lower] * (1 - fraction) + ordered[upper] * fraction

    @staticmethod
    def _risk(z: float, anomaly: bool, status_risk: bool) -> str:
        if (anomaly and z >= 5) or (status_risk and z >= 3): return "critical"
        if anomaly or status_risk: return "high"
        if z >= 2: return "medium"
        return "low"
