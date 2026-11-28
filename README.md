# WHATIF – A 360° Business Simulator

**Simulate. Analyse. Predict. Decide.**

> **Core Principle:** *Ask Less From The User. Analyse More Through The System.*

WHATIF is a full-stack AI-powered business decision simulator and geospatial competitor intelligence system supporting both **POV 1 (Start a New Business)** and **POV 2 (Analyse Existing Business)** without mandatory user accounts or login.

## Deliverables in This Workspace

1. **Editable System Architecture Diagrams**
   - [whatif-system-architecture.drawio](./whatif-system-architecture.drawio) — Editable Draw.io / diagrams.net XML diagram
   - [whatif-system-architecture.svg](./whatif-system-architecture.svg) — Layered editable vector SVG diagram
2. **Backend (`backend/`) — Python + FastAPI + Pandas + NumPy + Scikit-learn + Statsmodels**
   - Core Simulation & Decision APIs: `/api/validate-followup`, `/api/upload-sheet`, `/api/analyze`, `/api/report/pdf`
   - All 8 Map & Competitor Intelligence Endpoints:
     - `POST /api/location/geocode`
     - `POST /api/location/nearby-businesses`
     - `POST /api/location/competitor-search`
     - `POST /api/location/market-analysis`
     - `POST /api/location/compare`
     - `POST /api/location/competitor-details`
     - `POST /api/location/risk-analysis`
     - `POST /api/location/ai-insights`
3. **Frontend (`frontend/`) — React + TypeScript + Tailwind CSS + Recharts + Interactive Leaflet Map**
   - Landing Perspective Selector, 6-Question Minimum Input + Dynamic Follow-Up Engine, Interactive Location Picker, **Market and Competitor Map Analysis** page (clustering, 5 marker types, radius control, synced list, location comparison, 8-point AI insights), 13-Lever WhatIf Simulator, Central Weighted Risk Score (%), and Unified Results + PDF Export.

## Local Setup

### Backend
```bash
cd backend
cp .env.example .env
uvicorn app.main:app --reload --port 8010
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Map & AI Configuration
- **Default Map Provider:** `MAP_PROVIDER=osm` (OpenStreetMap + Nominatim + Overpass API — works out-of-the-box without API keys).
- **Google Maps Option:** Set `MAP_PROVIDER=google` and `GOOGLE_MAPS_API_KEY=...` in `backend/.env`.
- **Google Gemini AI:** Set `GEMINI_API_KEY=...` in `backend/.env` (uses a grounded deterministic fallback when blank).
- **Database (Optional for MVP):** Set `DATABASE_URL=...` for PostgreSQL / Supabase persistence with separated actual vs. hypothetical simulation tables.
