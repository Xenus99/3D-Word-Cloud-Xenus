from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl


app = FastAPI(title="3D Word Cloud API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    url: HttpUrl


class WordItem(BaseModel):
    text: str
    weight: int
    color: str | None = None


class AnalyzeResponse(BaseModel):
    words: list[WordItem]


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze_article(payload: AnalyzeRequest):
    url = str(payload.url)

    if not url:
        raise HTTPException(status_code=400, detail="A valid article URL is required.")

    mock_words = [
        {"text": "Breaking", "weight": 32, "color": "#3156d3"},
        {"text": "World", "weight": 28, "color": "#1d4ed8"},
        {"text": "Policy", "weight": 24, "color": "#0f766e"},
        {"text": "Economy", "weight": 22, "color": "#d97706"},
        {"text": "Analysis", "weight": 20, "color": "#7c3aed"},
        {"text": "Global", "weight": 18, "color": "#dc2626"},
        {"text": "Climate", "weight": 17, "color": "#059669"},
        {"text": "Market", "weight": 16, "color": "#0891b2"},
    ]

    return {"words": mock_words}
