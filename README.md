# 3D-Word-Cloud-Xenus

Interactive news-topic visualization built with React Three Fiber on the frontend and FastAPI on the backend.

## Stack

- Frontend: React, TypeScript, Vite, Three.js, React Three Fiber, Drei
- Backend: Python, FastAPI, Requests, BeautifulSoup, scikit-learn

## Features

- Enter a news article URL or use one of the sample article buttons
- Send the URL to a FastAPI backend for article fetching and keyword extraction
- Render extracted keywords as an interactive 3D word scene
- Show loading, success, and error states in the UI

## Project Structure

```text
.
├── backend/
│   ├── main.py
│   └── requirements.txt
├── public/
├── src/
├── package.json
└── run.sh
```

## Frontend Setup

```bash
npm install
npm run dev
```

Frontend runs by default at `http://localhost:5173`.

## Backend Setup

Create and activate a Python virtual environment, then install backend dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```

Backend runs by default at `http://127.0.0.1:8000`.

## Run Both Servers On macOS

Use the root setup script:

```bash
chmod +x run.sh
./run.sh
```

The script:

- installs frontend dependencies with `npm install`
- creates `.venv` if needed
- installs backend dependencies
- starts FastAPI and Vite concurrently

## API

### `POST /analyze`

Request:

```json
{
  "url": "https://example.com/article"
}
```

Response:

```json
{
  "words": [
    { "text": "Economy", "weight": 40, "color": "#3156d3" }
  ]
}
```

## Notes

- Crawling is intentionally basic and does not handle every publisher edge case.
- Some sites may block server-side scraping and return `403 Forbidden`.
- Keyword extraction is currently frequency-based with stop-word filtering.
- The frontend remaps word appearance in the scene by size, color, and depth.
