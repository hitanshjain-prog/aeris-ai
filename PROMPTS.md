# AERIS AI — Prompt Engineering & Validation

## Copilot System Prompt Design
AERIS Copilot uses a structured JSON response contract:
- **Context Injected**: Active location, `dataOrigin`, CPCB AQI, PM2.5, PM10, NO2, wind speed, household size, commute mode/distance, home filtration, and today's completed LifeSync items.
- **Hard Constraints**:
  1. Never invent environmental readings or claim indoor air is measured without a sensor.
  2. Never provide medical diagnoses; prioritize official CPCB/WHO advisories.
  3. Return structured JSON (`answer`, `recommendations[]`, `dataCitations[]`, `uncertaintyNote`).

## Validation & Safety Pipeline
1. **Schema Validation**: AI outputs are parsed and validated with Zod (`StructuredRecSchema`). Invalid items are discarded rather than crashing the UI.
2. **Deterministic Safety Override**: `enforceSafetyOnRecommendations()` inspects every recommendation and overrides unsafe outdoor exercise or ozone-purification suggestions.
3. **Graceful Fallback**: If `GEMINI_API_KEY` / `OPENAI_API_KEY` is absent or the upstream LLM times out, `generateCopilotReply()` seamlessly executes a context-aware deterministic reasoning path citing live/demo telemetry.
