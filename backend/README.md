# RIFTO Backend API

FastAPI-based backend service for the RIFTO RFP Automation Platform.

## Features

- **RFP Discovery**: Web scraping service to fetch tender data from procurement portals
- **Relevance Scoring**: AI-powered relevance calculation based on keywords and sectors
- **RESTful API**: Clean, documented endpoints for frontend integration

## Setup

### Prerequisites
- **Python 3.11+** (tested with Python 3.14)
- **pip** package manager

### 1. Install Dependencies

```bash
# Make sure you have the latest pip
python -m pip install --upgrade pip

# Install all dependencies
pip install -r requirements.txt
```

**Note for Python 3.14 users:** All packages will install successfully with pre-built wheels. No Rust compiler needed!

### 2. Run the Server

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at: `http://localhost:8000`

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Endpoints

### `GET /api/scan-portals`

Triggers the web scraper to fetch RFP opportunities from procurement portals.

**Response:**
```json
[
  {
    "id": "1",
    "client": "State Power Authority",
    "title": "Grid Upgrade — Transmission",
    "sector": "Infrastructure",
    "deadline": "2026-02-01",
    "relevance_score": 0.92,
    "relevance_label": "High"
  }
]
```

## Project Structure

```
backend/
├── main.py                 # FastAPI application entry point
├── requirements.txt        # Python dependencies
├── routers/
│   └── scraper.py         # API endpoints for scraper
├── models/
│   └── rfp.py            # Pydantic models
└── services/
    ├── scraper_service.py    # Web scraping logic
    └── relevance_engine.py   # Relevance scoring algorithm
```

## Development

- The service currently uses mock HTML data for demonstration
- In production, replace the mock data with actual HTTP requests to procurement portals
- CORS is configured for local development (ports 5173 and 3000)
