from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_and_analysis_contract():
    assert client.get("/health").json() == {"status": "ok"}
    response = client.post("/analyze", json={
        "eventId": "integration-1", "organizationId": "tenant-integration",
        "latencyMs": 123.4, "statusCode": 200, "eventType": "transaction",
    })
    assert response.status_code == 200
    payload = response.json()
    assert payload["eventId"] == "integration-1"
    assert payload["sampleSize"] == 1
    assert set(("p50", "p95", "p99", "zScore", "riskLevel")) <= payload.keys()
