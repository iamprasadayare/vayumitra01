# Prompt 1 — Google AI Studio (Prototype & Core App Generator)

> **How to use:** Upload or paste this entire file into **Google AI Studio** (Build / App Generator) to generate the interactive prototype and Gemini-powered recommendation engine for **PromptWars Virtual — Challenge 6 (Urban Air Quality Assistant)**. Once the UI and flows look right, export/clone into **Antigravity** and run Prompt 2 (`VayuMitra_02_Antigravity_Build_Prompt.md`) for production hardening, server-side security, automated tests, and submission checks.

---

## Role & Objective

You are a senior product engineer and UX designer building **VayuMitra**, a GenAI-powered **Urban Air Quality & Winter Smog Assistant** designed specifically for **Indian families and urban households** navigating severe post-Diwali and winter air pollution.

Build a clean, responsive, high-trust web application (React + TypeScript + Tailwind CSS) that combines **live, real-time Indian air quality data** with **Gemini-powered personalized guidance**. This is NOT a generic AQI display or basic chatbot — it must act as an actionable daily decision coach that adapts to the user's exact Indian city, household composition, and daily lifestyle while clearly explaining the direct impact of every recommended choice.

---

## Core Non-Negotiable Rules

1. **Real-Time AQI Only (Zero Hardcoded or LLM-Invented Numbers):**
   - Never ask Gemini to guess, estimate, or generate AQI, PM2.5, or PM10 values.
   - Always fetch live measurements from the [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (`https://air-quality-api.open-meteo.com/v1/air-quality`) paired with the [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) (`https://geocoding-api.open-meteo.com/v1/search`, filtered with `countryCode=IN`). Both are free and require no API key, ensuring zero token-expiration failures during evaluation.
   - Always display the **exact data source** (`Open-Meteo / Copernicus CAMS`), **resolved location name + state**, and **live IST timestamp** (`Asia/Kolkata`) prominently in the header.
2. **India-Wide Coverage & Official CPCB NAQI:**
   - Support any city or town in India via search autocomplete and browser Geolocation ("Use My Location").
   - Compute the official **Indian CPCB National Air Quality Index (NAQI)** (`0–500`, 6 bands: *Good 0–50*, *Satisfactory 51–100*, *Moderate 101–200*, *Poor 201–300*, *Very Poor 301–400*, *Severe 401–500*) from the live PM2.5, PM10, NO₂, SO₂, CO, and O₃ concentrations using standard linear interpolation ([CPCB NAQI Reference](https://www.in-air.in/blog/indian-aqi-explained/)), identify the **prominent pollutant**, and also display the live US AQI as a secondary reference.
3. **Strict Personalization & Grounding:**
   - Two users in the same city must receive meaningfully different plans based on their household profile (e.g., young kids, senior citizens, asthma/respiratory sensitivity, commute mode, home air purifier availability).
   - Gemini must ONLY interpret the live AQI JSON + user profile passed in the prompt and explain *why* each recommendation matters. Include a concise non-medical wellness disclaimer.

---

## Target Vertical & Evaluator Quick-Test Presets

- **Primary Vertical:** Urban Indian Families (with children and senior citizens), supported by a **Multi-Persona Household Switcher** so evaluators can test personalization across India in one click.
- **One-Click Sample Profiles Bar** (visible near the top for instant testing):
  1. **Delhi NCR Family (Severe Smog Test):** New Delhi · Family with 6-year-old child & 68-year-old senior · Car commute · Has 1 HEPA purifier · Evening outdoor play routine.
  2. **Mumbai Daily Commuter:** Mumbai · Working professional · 18 km daily commute (car/cab) · No home purifier · Morning jogger.
  3. **Kolkata Student Athlete:** Kolkata · College student · Daily outdoor cricket practice · Public transit / two-wheeler · Shared hostel/flat.
  4. **Bengaluru Senior Household:** Bengaluru · Retired couple (65+) · Mild respiratory sensitivity · Morning park walk · No purifier.
- Users can also customize their own profile at any time (City, Household Members, Sensitivity Level, Commute Mode, Home Purifier Yes/No, Cooking Fuel/Exhaust, Language: **English / हिंदी**).

---

## Live Data Integration Specification

1. **City Search (`GET https://geocoding-api.open-meteo.com/v1/search`):**
   - Query params: `name=<query>&count=6&language=en&format=json&countryCode=IN`
   - Return city name, `admin1` (state), `latitude`, `longitude`.
2. **Air Quality Fetch (`GET https://air-quality-api.open-meteo.com/v1/air-quality`):**
   - Query params:
     `latitude=<lat>&longitude=<lon>&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,uv_index&hourly=us_aqi,pm2_5,pm10&forecast_days=2&timezone=Asia/Kolkata`
3. **Derived Local Analytics (Deterministic Code, Not LLM):**
   - Compute **Indian CPCB NAQI** + category + color-blind-safe badge + prominent pollutant.
   - Analyze the next **24 hours of hourly PM2.5 / AQI** to identify:
     - **Cleanest 2-hour Window** (best time for brief cross-ventilation or essential outdoor errands).
     - **Peak Smog Window** (strictly avoid outdoor exertion / keep windows sealed).
   - Render a clean 24-hour interactive **Hourly AQI & PM2.5 Trend Chart** highlighting the safest and peak-smog windows.

---

## Feature Modules (Aligned to All 3 Challenge Pillars)

### 1. Live Air Quality Command Header
- Displays resolved city & state, live **Indian CPCB NAQI** score + band badge (icon + label + color), prominent pollutant, PM2.5 (`µg/m³`), PM10 (`µg/m³`), NO₂, O₃, secondary US AQI, **Cleanest Window Today**, and **Source + IST Timestamp** badge.
- Includes City Search, "Use My Location", Language Toggle (**English / हिंदी**), and the 4 **Sample Profile** preset chips.

### 2. Pillar 1 — Low-Emission Daily Routine Planner (Morning / Afternoon / Evening)
- Powered by Gemini using the live AQI data, 24-hour forecast windows, and user profile.
- Outputs structured time-blocked cards:
  - **Morning (6 AM – 11 AM):** Commute swap advice, school-drop/outdoor-exercise verdict, mask grade (N95/FFP2 when AQI > 200).
  - **Afternoon (12 PM – 4 PM):** Ventilation check (e.g., brief cross-ventilation only if afternoon dispersion drops AQI), errand bundling to cut trips.
  - **Evening & Night (5 PM – 11 PM):** Kids' play / senior walk verdict, indoor shift triggers, overnight bedroom prep.
- Every card shows: **Action**, **Risk Level**, **Why This Matters (Direct Impact)**, and **Tailored For** tag (e.g., *Child Safety*, *Commute*, *Senior Care*).

### 3. Pillar 2 — Indoor Air Quality (IAQ) Coach & Hacks
- Adapts automatically to whether the user owns an air purifier or not:
  - **If Purifier = Yes:** Optimal room placement, door/window sealing, fan-speed schedule synced to outdoor smog peaks, filter maintenance reminder.
  - **If Purifier = No (Budget & DIY Hacks):** Wet mopping vs. dry sweeping (prevents resuspending settled PM2.5/PM10), kitchen exhaust / lid-covered cooking during Indian tadka/frying, sealing window gaps with damp cloth/draft stoppers, avoiding agarbatti/dhoop/mosquito coils indoors, honest context on indoor plants (helpful for comfort/VOCs, not a substitute for filtration during severe smog).
- Interactive **Indoor Quick-Audit Checklist** (e.g., "Exhaust fan on while cooking", "Wet mopped floors", "Windows sealed during peak smog", "No indoor smoke/incense") that updates a live **Indoor Readiness Score (0–100%)**.

### 4. Pillar 3 — Sustainable Alternatives & Direct Choice Impact Simulator
- An interactive **"What If I Switch?"** panel where users toggle realistic daily low-emission choices:
  - Switch solo car/cab commute to Metro / Bus / Carpool.
  - Bundle 2–3 neighborhood errands into one trip or walk/cycle during the cleanest window.
  - Run kitchen exhaust + avoid indoor incense/dhoop during high-AQI evenings.
  - Shift children's evening play indoors + wear N95 during peak-smog commute.
- For every toggled choice, display:
  - **Personal Exposure Impact** (e.g., estimated % reduction in inhaled PM2.5 during peak hours, clearly labeled as an educational estimate).
  - **Community Emission Impact** (e.g., estimated daily CO₂ and tailpipe NOₓ/PM avoided).
  - **Plain-Language Explanation** generated by Gemini explaining the exact mechanism connecting the user's choice to cleaner air for their family and neighborhood.

### 5. "Ask VayuMitra" — Grounded Conversational Assistant
- Context-aware chat drawer/panel pre-loaded with quick prompt chips (e.g., *"Can my 6-year-old play outside at 5 PM today?"*, *"What's the cheapest way to clean bedroom air tonight?"*, *"Is it safe to open windows right now?"*).
- Responds in the selected language (**English** or **हिंदी**) using ONLY the live AQI snapshot and user profile.

---

## Gemini Structured Output Schema (Use `responseMimeType: "application/json"`)

```json
{
  "summary": "2-sentence empathetic, data-grounded overview for the user's city and household.",
  "aqiInterpretation": "Plain-language explanation of what today's prominent pollutant and CPCB NAQI mean for this specific household.",
  "routine": {
    "morning": { "verdict": "Caution | Safe | Avoid Outdoors", "action": "", "whyItMatters": "", "tailoredFor": "" },
    "afternoon": { "verdict": "Caution | Safe | Avoid Outdoors", "action": "", "whyItMatters": "", "tailoredFor": "" },
    "evening": { "verdict": "Caution | Safe | Avoid Outdoors", "action": "", "whyItMatters": "", "tailoredFor": "" }
  },
  "indoorHacks": [
    { "title": "", "steps": "", "costTier": "Free | Low-Cost | Purifier-Owner", "directImpact": "" }
  ],
  "sustainableAlternatives": [
    { "currentHabit": "", "sustainableSwap": "", "personalBenefit": "", "communityImpact": "", "explanation": "" }
  ],
  "disclaimer": "Informational air-quality guidance only; consult a physician for medical or respiratory conditions."
}
```

---

## Visual Design & Accessibility Direction

- **Aesthetic:** Clean, calm, editorial health-and-environment dashboard (soft slate/off-white background, crisp white cards, subtle border hierarchy, atmospheric AQI accent banner that shifts smoothly with CPCB severity).
- **Accessibility:** WCAG AA contrast (≥4.5:1), never convey AQI severity by color alone (always pair color + icon + text label), full keyboard navigation, `aria-live="polite"` on live AQI updates and AI responses, responsive layout across desktop and mobile.
- **Error & Loading States:** Clear skeleton loaders while fetching live AQI or generating Gemini plans, plus graceful retry buttons if a network call fails (never show blank screens or fake fallback AQI numbers).
