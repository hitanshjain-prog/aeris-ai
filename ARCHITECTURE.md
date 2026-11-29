# AERIS AI — System Architecture & Methodology

## Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Leaflet, Lucide Icons.
- **Backend**: Node.js (v24+), Express, TypeScript, Zod validation, SQLite (`node:sqlite`).
- **AI Layer**: Configurable provider (`GEMINI_API_KEY` / `OPENAI_API_KEY`) with Zod schema validation, deterministic safety overrides, and a context-aware deterministic fallback engine.

## Data Integrity & Origin Separation
Every environmental snapshot carries an explicit `dataOrigin` tag:
- `measured`: Direct physical station measurement.
- `modelled_forecast`: Live atmospheric model output from Open-Meteo Air Quality & Weather APIs.
- `simulated_demo`: Calibrated hackathon demonstration scenarios (`delhi`, `pune`, `mumbai`, `bengaluru`) or offline fallback baselines.

## Deterministic Safety Guardrails (`backend/src/services/safetyRules.ts`)
Critical public-health thresholds are enforced deterministically before any AI recommendation reaches the UI:
- **AQI >= 301 or PM2.5 >= 150**: Outdoor exercise prohibited (`allowOutdoorExercise = false`), natural window ventilation blocked, N95/FFP2 mask advisory enforced.
- **AQI >= 201 or PM2.5 >= 90**: Vigorous outdoor exercise shifted indoors.
- **Indoor Safety**: Any recommendation mentioning ozone generators or ionizers is blocked.
- **Medical Disclaimer**: AERIS Copilot and AirShield Home never issue medical diagnoses and defer to official CPCB/WHO advisories.

## Emission Factors & Assumptions
- **Transport**: Petrol car `0.171 kg CO2e/km` vs urban metro/bus `0.035 kg CO2e/km` (DEFRA / India GHG Program baseline).
- **Electricity**: `0.71 kg CO2e/kWh` (CEA India Grid Baseline).
- **Attribution**: Individual ImpactX savings are tracked as personal estimates and are never claimed to directly reduce citywide AQI.
