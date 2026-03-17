import re
from collections import Counter

import requests
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS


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


COLOR_PALETTE = [
    "#3156d3",
    "#1d4ed8",
    "#0f766e",
    "#d97706",
    "#7c3aed",
    "#dc2626",
    "#059669",
    "#0891b2",
]

EXTRA_STOP_WORDS = {
    "said",
    "would",
    "could",
    "also",
    "like",
    "one",
    "two",
    "new",
    "news",
    "get",
    "may",
    "many",
    "still",
    "much",
    "made",
    "make",
    "says",
    "say",
    "according",
}

STOP_WORDS = ENGLISH_STOP_WORDS.union(EXTRA_STOP_WORDS)


@app.get("/health")
def health_check():
    return {"status": "ok"}


def fetch_article_html(url: str) -> str:
    try:
        response = requests.get(
            url,
            timeout=15,
            headers={
                "User-Agent": (
                    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/124.0.0.0 Safari/537.36"
                )
            },
        )
        response.raise_for_status()
    except requests.RequestException as exc:
        raise HTTPException(
            status_code=400,
            detail="Failed to fetch the article URL.",
        ) from exc

    print(f"Fetched article HTML from {url} (text: {response.text})")
    return response.text


def extract_article_text(html: str) -> str:
    soup = BeautifulSoup(html, "lxml")

    for tag in soup(["script", "style", "noscript", "header", "footer", "nav", "aside"]):
        tag.decompose()

    article = soup.find("article")
    if article:
        text = article.get_text(" ", strip=True)
    else:
        paragraphs = [p.get_text(" ", strip=True) for p in soup.find_all("p")]
        text = " ".join(paragraphs)

    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_keywords(text: str, limit: int = 30) -> list[dict[str, int | str]]:
    tokens = re.findall(r"[A-Za-z][A-Za-z'-]{2,}", text.lower())

    filtered_tokens = [
        token
        for token in tokens
        if token not in STOP_WORDS and not token.isnumeric()
    ]

    if not filtered_tokens:
        return []

    counts = Counter(filtered_tokens).most_common(limit)

    highest_count = counts[0][1]
    words: list[dict[str, int | str]] = []

    for index, (word, count) in enumerate(counts):
        normalized_weight = max(12, round((count / highest_count) * 40))
        words.append(
            {
                "text": word.capitalize(),
                "weight": normalized_weight,
                "color": COLOR_PALETTE[index % len(COLOR_PALETTE)],
            }
        )

    return words


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze_article(payload: AnalyzeRequest):
    html = fetch_article_html(str(payload.url))
    article_text = extract_article_text(html)

    if len(article_text) < 200:
        raise HTTPException(
            status_code=422,
            detail="Could not extract enough article text from that URL.",
        )

    words = extract_keywords(article_text)

    if not words:
        raise HTTPException(
            status_code=422,
            detail="Could not extract meaningful keywords from that article.",
        )

    return {"words": words}
