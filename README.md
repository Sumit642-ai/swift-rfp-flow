# RIFTO - RFP Automation Platform

Complete full-stack application for automating RFP (Request for Proposal) processes with AI-powered discovery and analysis.

## Project Structure

```
swift-rfp-flow/
├── backend/               # Python FastAPI backend
│   ├── main.py           # FastAPI application
│   ├── routers/          # API endpoints
│   ├── models/           # Pydantic models
│   ├── services/         # Business logic & web scraping
│   └── requirements.txt  # Python dependencies
└── src/                  # React frontend
    ├── components/       # React components
    ├── pages/           # Page components (Login, SignUp, RFPDiscovery, etc.)
    └── ...
```

## Features

### 🔍 RFP Discovery & Upload Module
- **Web Scraping**: Automated scanning of public procurement portals
- **Relevance Scoring**: AI-powered keyword matching (0.0-1.0 scale)
- **Modern UI**: Enterprise-grade table with color-coded badges
- **RESTful API**: FastAPI backend with BeautifulSoup4

### 🔐 Authentication
- Login and Sign-up pages with form validation
- Demo mode for testing
- SSO integration (placeholder)

## Quick Start

### Prerequisites
- **Python 3.9+** for backend
- **Node.js 18+** and **npm** (or Bun) for frontend

### 1. Backend Setup (FastAPI)

```bash
# Navigate to backend directory
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Start the FastAPI server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

✅ Backend API: **http://localhost:8000**  
📚 API Docs: http://localhost:8000/docs

### 2. Frontend Setup (React + Vite)

```bash
# From project root
npm install

# Start the development server
npm run dev
```

✅ Frontend: **http://localhost:5173**

### 3. Using the Application

1. Open browser to **http://localhost:5173**
2. Click **"Continue as Demo"** or Sign Up/Login
3. From Dashboard, click **"Scan public portals"**
4. On RFP Discovery page, click **"Scan public portals"** to fetch data
5. View discovered RFPs with relevance scores
6. Click **"Analyze"** button (gold) to process an RFP

## API Endpoints

### `GET /api/scan-portals`
Triggers web scraper to fetch RFP opportunities.

**Response Example:**
```json
[
  {
    "id": "1",
    "client": "State Power Authority",
    "title": "Grid Upgrade — Transmission Infrastructure",
    "sector": "Infrastructure",
    "deadline": "2026-02-28",
    "relevance_score": 0.92,
    "relevance_label": "High"
  }
]
```

## Technology Stack

### Backend
- **FastAPI** - Modern Python web framework
- **BeautifulSoup4** - HTML parsing and web scraping
- **Pydantic** - Data validation
- **Uvicorn** - ASGI server

### Frontend
- **React 18** with TypeScript
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **shadcn/ui** - Component library
- **React Router** - Navigation
- **TanStack Query** - Server state management

## Development

### Running Both Services

**Terminal 1 - Backend:**
```bash
cd backend
uvicorn main:app --reload
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### Key Files

#### Backend
- `backend/main.py` - FastAPI app
- `backend/routers/scraper.py` - API endpoints
- `backend/services/scraper_service.py` - Web scraping
- `backend/services/relevance_engine.py` - Scoring algorithm

#### Frontend
- `src/pages/RFPDiscovery.tsx` - Discovery interface
- `src/pages/Dashboard.tsx` - Main dashboard
- `src/pages/Login.tsx` & `SignUp.tsx` - Auth pages
- `src/App.tsx` - Routing configuration

## Relevance Scoring Algorithm

Scores RFPs from 0.0 to 1.0 based on:
- **High Priority Keywords** (40%): construction, software, electrical, infrastructure
- **Medium Priority Keywords** (30%): installation, development, upgrade
- **Sector Matching** (20%): grid, power, energy, technology
- **Sector Bonus** (10%): Preferred sectors

**Labels:**
- **High** (>0.8): Green badge
- **Medium** (>0.5): Yellow/orange badge
- **Low** (<0.5): Gray badge

## UI Design

- **Enterprise Clean**: Plenty of whitespace, subtle shadows
- **Sector Badges**: Light gray pill tags
- **Relevance Badges**: Color-coded (green/yellow/gray)
- **Analyze Button**: Custom gold/mustard yellow (#EAB308)
- **Loading States**: Smooth transitions with spinner

## Troubleshooting

### CORS Issues
Ensure backend runs on port 8000 and frontend on 5173. CORS is configured in `backend/main.py`.

### Backend Connection Failed
```bash
# Test backend health
curl http://localhost:8000/health
```

### Missing Dependencies
```bash
# Backend
pip install -r backend/requirements.txt

# Frontend
npm install
```

## Future Enhancements
- Real procurement portal scraping
- Database integration (PostgreSQL)
- User authentication with JWT
- Advanced AI analysis with LLMs
- Document parsing (PDF extraction)
- Automated proposal generation
- Team collaboration features

## License
Prototype for demonstration purposes.
