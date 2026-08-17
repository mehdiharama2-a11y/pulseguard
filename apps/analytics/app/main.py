from fastapi import FastAPI
from .analyzer import StreamingAnalyzer
from .models import AnalysisRequest, AnalysisResult

app = FastAPI(title="PulseGuard Analytics", version="1.0.0")
analyzer = StreamingAnalyzer()

@app.get("/health")
def health() -> dict[str, str]: return {"status": "ok"}

@app.post("/analyze", response_model=AnalysisResult)
def analyze(request: AnalysisRequest) -> AnalysisResult: return analyzer.analyze(request)
