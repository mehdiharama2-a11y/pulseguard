#!/usr/bin/env python3
"""Generate synthetic PulseGuard traffic. No production data is read."""
import argparse, asyncio, os, random, time, uuid
from datetime import datetime, timezone
import httpx

SOURCES = ["checkout", "payments", "market-data", "risk-engine", "notifications"]

def make_event(anomaly_rate: float) -> dict:
    anomalous = random.random() < anomaly_rate
    event_type = random.choices(["transaction", "latency", "system", "error"], [55, 25, 15, 5])[0]
    latency = max(1, random.gauss(110, 25)) * (random.uniform(5, 12) if anomalous else 1)
    is_error = event_type == "error" or (anomalous and random.random() < .35)
    return {"idempotencyKey": str(uuid.uuid4()), "type": "error" if is_error else event_type,
        "source": random.choice(SOURCES), "latencyMs": round(latency, 2), "statusCode": random.choice([500, 502, 503]) if is_error else 200,
        "message": "synthetic failure" if is_error else "synthetic event", "metadata": {"synthetic": True, "region": random.choice(["eu-west", "us-east", "ap-south"])},
        "occurredAt": datetime.now(timezone.utc).isoformat()}

async def run(url: str, api_key: str, rate: float, anomaly_rate: float):
    async with httpx.AsyncClient(timeout=5) as client:
        print(f"Sending synthetic events to {url} at {rate}/s (Ctrl+C to stop)")
        while True:
            started = time.monotonic()
            try:
                response = await client.post(url, headers={"x-api-key": api_key}, json=make_event(anomaly_rate))
                print(response.status_code, response.json().get("id", response.text[:80]))
            except httpx.HTTPError as exc: print(f"API unavailable: {exc}")
            await asyncio.sleep(max(0, 1 / rate - (time.monotonic() - started)))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(); parser.add_argument("--url", default="http://localhost:3001/api/events")
    parser.add_argument("--rate", type=float, default=2); parser.add_argument("--anomaly-rate", type=float, default=.03)
    args = parser.parse_args(); asyncio.run(run(args.url, os.getenv("GENERATOR_API_KEY", "pg_demo_ingest_key"), args.rate, args.anomaly_rate))
