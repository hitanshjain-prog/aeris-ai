# AERIS AI — Environmental Intelligence Platform

> **Understand Your Air. Adapt Your Life. Protect Your Tomorrow.**

AERIS AI is a GenAI-powered environmental decision-making platform designed to help individuals, families, and communities navigate severe winter smog and urban air pollution. Rather than merely displaying AQI numbers, AERIS AI connects environmental intelligence with personal schedules, indoor conditions, and sustainable alternatives.

## Core Modules

1. **Real-Time Environmental Intelligence & SmogSense AI**: Live Open-Meteo Air Quality & Weather integration (with 10-minute SQLite caching), India CPCB AQI calculation, 24-hour trajectory charts, interactive Leaflet pollution map, and explicit separation of `measured`, `modelled_forecast`, and `simulated_demo` data.
2. **LifeSync AI (Smart Daily Life Autopilot)**: Morning-to-Night personalised routine with structured reasoning, deterministic CPCB/WHO safety guardrails, completion/skip tracking, custom activity creation, and adaptive preference learning.
3. **AirShield Home**: Room-by-room indoor air intelligence (Bedroom, Living Room, Kitchen, Study Room, Children's Room) and a Smart Ventilation Advisor with explicit sensor/estimation disclaimers.
4. **EcoSwitch AI**: Green alternative comparison (commute, errands, energy, reusables) with transparent emission factors (DEFRA / CEA India Grid / India GHG Program), cost deltas, and 1-click logging to ImpactX.
5. **AERIS Copilot**: Context-aware conversational assistant grounded in the user's profile, active readings, and planner progress, with graceful deterministic fallback when no LLM key is configured.
6. **ImpactX & Community Pulse**: Personal/family CO2e & energy ledger separated from citywide AQI claims, plus privacy-preserving neighbourhood challenges.

## Quick Start

### 1. Configure Environment
```bash
cp .env.example .env
# Optional: Add GEMINI_API_KEY or OPENAI_API_KEY. Works 100% in fallback mode without keys.
```

### 2. Run Backend
```bash
cd backend
npm install
npm run dev
# Runs on http://localhost:4000
```

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

## Verification
```bash
cd backend && npm run build && npm test
cd frontend && npm run build
```

## Hackathon Demonstration Mode
Use the top-bar scenario switcher (**Delhi Smog**, **Pune Urban**, **Mumbai Traffic**, **Bengaluru**, or **Live Open-Meteo**) or click **Hackathon Demo Guide** in the sidebar for a 6-step interactive walkthrough.
