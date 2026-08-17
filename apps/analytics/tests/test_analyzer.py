from app.analyzer import StreamingAnalyzer
from app.models import AnalysisRequest

def event(latency: float, org: str = "org-a", event_type: str = "latency") -> AnalysisRequest:
    return AnalysisRequest(eventId=str(latency), organizationId=org, latencyMs=latency, eventType=event_type)

def test_flags_latency_outlier_after_warmup():
    analyzer = StreamingAnalyzer(min_samples=5, threshold=2.0)
    for latency in [99, 100, 101, 100, 99]: analyzer.analyze(event(latency))
    result = analyzer.analyze(event(500))
    assert result.isAnomaly is True
    assert result.riskLevel in ("high", "critical")

def test_tenant_windows_are_isolated():
    analyzer = StreamingAnalyzer(min_samples=2)
    analyzer.analyze(event(10, "org-a")); analyzer.analyze(event(20, "org-a"))
    result = analyzer.analyze(event(500, "org-b"))
    assert result.sampleSize == 1
    assert result.isAnomaly is False

def test_error_event_has_high_risk():
    analyzer = StreamingAnalyzer()
    result = analyzer.analyze(event(100, event_type="error"))
    assert result.riskLevel == "high"
