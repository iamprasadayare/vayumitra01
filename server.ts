import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  buildFallbackChatReply,
  buildFallbackGuidance,
  buildFallbackImpactExplanation,
} from './src/lib/fallbackGuidance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets to attach a Gemini API key.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 10000, headers?: Record<string, string>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    });
    if (!res.ok) {
      throw new Error(`Upstream request failed (${res.status} ${res.statusText})`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

// 1. Open-Meteo Indian City Search Proxy
app.get('/api/cities', async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2 || q.length > 80) {
    res.status(400).json({ error: 'Search query must be between 2 and 80 characters.' });
    return;
  }

  try {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', q);
    url.searchParams.set('count', '6');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    url.searchParams.set('countryCode', 'IN');

    const data = await fetchJsonWithTimeout<{
      results?: Array<{
        name: string;
        admin1?: string;
        latitude: number;
        longitude: number;
        country?: string;
      }>;
    }>(url.toString());

    const cities = (data.results ?? []).map((item) => ({
      name: item.name,
      state: item.admin1 || 'India',
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country || 'India',
    }));

    res.json({ cities });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach Open-Meteo Geocoding API.';
    res.status(502).json({ error: message });
  }
});

// 2. Reverse Geocoding for "Use My Location"
app.get('/api/reverse-geocode', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1`;
    const data = await fetchJsonWithTimeout<{
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state_district?: string;
        county?: string;
        state?: string;
        country?: string;
      };
    }>(url, 8000, {
      'User-Agent': 'VayuMitra-AirQualityAssistant/1.0',
    });

    const addr = data.address ?? {};
    const name =
      addr.city || addr.town || addr.village || addr.state_district || addr.county || 'Current Location';
    const state = addr.state || 'India';

    res.json({
      city: {
        name,
        state,
        latitude: lat,
        longitude: lon,
        country: addr.country || 'India',
      },
    });
  } catch {
    res.json({
      city: {
        name: `Location (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`,
        state: 'India',
        latitude: lat,
        longitude: lon,
        country: 'India',
      },
    });
  }
});

// 3. Open-Meteo Live Air Quality Proxy (Asia/Kolkata)
app.get('/api/aqi', async (req: Request, res: Response) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    return;
  }

  try {
    const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lon));
    url.searchParams.set(
      'current',
      'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,uv_index',
    );
    url.searchParams.set('hourly', 'us_aqi,pm2_5,pm10');
    url.searchParams.set('past_days', '7');
    url.searchParams.set('forecast_days', '2');
    url.searchParams.set('timezone', 'Asia/Kolkata');

    const data = await fetchJsonWithTimeout<Record<string, unknown>>(url.toString(), 12000);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to fetch live AQI from Open-Meteo.';
    res.status(502).json({ error: message });
  }
});

// 4. Gemini Structured Guidance Endpoint
const routineBlockSchema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Must be exactly one of: "Safe", "Caution", or "Avoid Outdoors".',
    },
    action: {
      type: Type.STRING,
      description: 'Specific, practical action for this time block referencing exact live numbers or windows.',
    },
    whyItMatters: {
      type: Type.STRING,
      description: 'Clear mechanism explaining the direct health or emission impact.',
    },
    tailoredFor: {
      type: Type.STRING,
      description: 'Short label like "Child Safety · School Drop" or "Commute · N95 Mask".',
    },
  },
  required: ['verdict', 'action', 'whyItMatters', 'tailoredFor'],
};

const guidanceResponseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: '2-sentence empathetic, data-grounded overview for the user city and household.',
    },
    aqiInterpretation: {
      type: Type.STRING,
      description: 'Plain-language explanation of what today prominent pollutant and CPCB NAQI mean for this specific household.',
    },
    routine: {
      type: Type.OBJECT,
      properties: {
        morning: routineBlockSchema,
        afternoon: routineBlockSchema,
        evening: routineBlockSchema,
      },
      required: ['morning', 'afternoon', 'evening'],
    },
    indoorHacks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          steps: { type: Type.STRING },
          costTier: {
            type: Type.STRING,
            description: 'Must be exactly one of: "Free", "Low-Cost", or "Purifier-Owner".',
          },
          directImpact: { type: Type.STRING },
        },
        required: ['title', 'steps', 'costTier', 'directImpact'],
      },
    },
    sustainableAlternatives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          currentHabit: { type: Type.STRING },
          sustainableSwap: { type: Type.STRING },
          personalBenefit: { type: Type.STRING },
          communityImpact: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: [
          'currentHabit',
          'sustainableSwap',
          'personalBenefit',
          'communityImpact',
          'explanation',
        ],
      },
    },
    disclaimer: {
      type: Type.STRING,
      description: 'Concise non-medical wellness disclaimer.',
    },
  },
  required: [
    'summary',
    'aqiInterpretation',
    'routine',
    'indoorHacks',
    'sustainableAlternatives',
    'disclaimer',
  ],
};

app.post('/api/guidance', async (req: Request, res: Response) => {
  const { aqiSnapshot, profile, language } = req.body ?? {};
  if (!aqiSnapshot || !profile) {
    res.status(400).json({ error: 'Both live aqiSnapshot and household profile are required.' });
    return;
  }

  const lang = language === 'hi' ? 'hi' : 'en';
  const languageDirective =
    lang === 'hi'
      ? 'Respond in clear, natural Hindi (Devanagari script, हिंदी) for all prose fields. Keep "verdict" strictly one of "Safe", "Caution", or "Avoid Outdoors" and "costTier" strictly one of "Free", "Low-Cost", or "Purifier-Owner" so UI styling remains consistent.'
      : 'Respond in clear, empathetic Indian English. Keep "verdict" strictly one of "Safe", "Caution", or "Avoid Outdoors" and "costTier" strictly one of "Free", "Low-Cost", or "Purifier-Owner".';

  const systemInstruction = `You are VayuMitra, an expert urban air quality & winter smog decision coach for Indian households.
STRICT GROUNDING RULES:
1. NEVER invent, guess, or alter any AQI, PM2.5, PM10, NO2, O3, CO, or SO2 values. Only cite numbers present in the provided live JSON snapshot.
2. Personalize deeply to the household composition (young children, seniors, respiratory sensitivity, commute mode, commute distance, purifier ownership, cooking exhaust setup, and outdoor routine).
3. For Pillar 1 (routine):
   - Morning (6 AM – 11 AM): Address commute swap, school-drop / outdoor exercise verdict, and mask grade (recommend well-fitted N95/FFP2 when CPCB NAQI > 200).
   - Afternoon (12 PM – 4 PM): Address cross-ventilation strictly referencing the cleanest 2-hour window from the forecast, and errand bundling.
   - Evening & Night (5 PM – 11 PM): Address kids' play / senior walk / practice verdict, indoor shift triggers, and overnight bedroom prep.
4. For Pillar 2 (indoorHacks): Provide 4 crisp, practical hacks tailored to Indian homes.
   - If hasPurifier is true: focus on optimal bedroom placement, door/window sealing, fan-speed schedule synced to the peak smog window, pre-filter/HEPA maintenance, plus Indian cooking smoke control.
   - If hasPurifier is false: focus on zero/low-cost DIY Indian household hacks — wet mopping instead of dry jhadu sweeping, kitchen exhaust & lid-covered tadka/frying, damp cloth/draft stoppers on window gaps, avoiding agarbatti/dhoop/mosquito coils indoors, and honest context on indoor plants (helpful for comfort, not a substitute for HEPA filtration during high smog).
5. For Pillar 3 (sustainableAlternatives): Provide 3 realistic swaps specific to this household's commute, errands, and home habits explaining both personal PM2.5 benefit and neighborhood emission impact.
6. Include a brief non-medical wellness disclaimer.
7. ${languageDirective}`;

  const promptPayload = {
    city: `${aqiSnapshot.location?.name ?? ''}, ${aqiSnapshot.location?.state ?? ''}`,
    measuredAtIst: aqiSnapshot.measurementTimeIst,
    source: aqiSnapshot.source,
    cpcbNaqi: aqiSnapshot.cpcbNaqi,
    cpcbBand: aqiSnapshot.band,
    prominentPollutant: aqiSnapshot.prominentPollutant,
    usAqiReference: aqiSnapshot.usAqi,
    pollutants: aqiSnapshot.pollutants,
    cleanestWindow24h: aqiSnapshot.cleanestWindow,
    peakSmogWindow24h: aqiSnapshot.peakSmogWindow,
    householdProfile: {
      householdSummary: profile.householdSummary,
      hasYoungChildren: profile.hasYoungChildren,
      hasSeniors: profile.hasSeniors,
      sensitivity: profile.sensitivity,
      commuteMode: profile.commuteMode,
      commuteKmPerDay: profile.commuteKmPerDay,
      hasPurifier: profile.hasPurifier,
      cookingSetup: profile.cookingSetup,
      outdoorRoutine: profile.outdoorRoutine,
    },
  };

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a structured, personalized daily air quality action plan grounded exclusively in this live snapshot and household profile:\n\n${JSON.stringify(promptPayload, null, 2)}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: guidanceResponseSchema,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('Empty Gemini response');
    }

    const parsed = JSON.parse(rawText);
    res.json({ guidance: parsed, mode: 'gemini' });
  } catch {
    const fallback = buildFallbackGuidance(aqiSnapshot, profile, lang);
    res.json({ guidance: fallback, mode: 'prebuilt' });
  }
});

// 5. Gemini "What If I Switch?" Explanation Endpoint
app.post('/api/impact-explain', async (req: Request, res: Response) => {
  const { aqiSnapshot, profile, selectedSwitches, estimatedExposureReductionPct, dailyCo2SavedKg, dailyNoxPmSavedG, language } =
    req.body ?? {};

  if (!aqiSnapshot || !profile || !Array.isArray(selectedSwitches) || selectedSwitches.length === 0) {
    res.status(400).json({ error: 'Select at least one switch to generate an impact explanation.' });
    return;
  }

  const lang = language === 'hi' ? 'hi' : 'en';
  const systemInstruction = `You are VayuMitra, explaining the exact physical and health mechanism connecting an Indian household's daily low-emission choices to cleaner indoor/personal air and lower neighborhood pollution.
- Use ONLY the live AQI data and estimated reduction figures provided; never invent new AQI measurements.
- Keep it concise (3–4 sentences max), warm, practical, and directly tied to the user's city and household members.
- Explicitly note that percentage reductions are educational estimates.
- ${lang === 'hi' ? 'Respond strictly in natural Hindi (Devanagari script, हिंदी).' : 'Respond in clear Indian English.'}`;

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: JSON.stringify({
        city: `${aqiSnapshot.location?.name}, ${aqiSnapshot.location?.state}`,
        cpcbNaqi: aqiSnapshot.cpcbNaqi,
        pm25: aqiSnapshot.pollutants?.pm2_5,
        prominentPollutant: aqiSnapshot.prominentPollutant,
        cleanestWindow: aqiSnapshot.cleanestWindow?.label,
        peakSmogWindow: aqiSnapshot.peakSmogWindow?.label,
        household: profile.householdSummary,
        selectedSwitches,
        estimatedExposureReductionPct,
        dailyCo2SavedKg,
        dailyNoxPmSavedG,
      }),
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const text = (response.text ?? '').trim();
    if (!text) {
      throw new Error('Empty Gemini impact explanation');
    }
    res.json({ explanation: text, mode: 'gemini' });
  } catch {
    const explanation = buildFallbackImpactExplanation({
      snapshot: aqiSnapshot,
      profile,
      selectedSwitches,
      estimatedExposureReductionPct: Number(estimatedExposureReductionPct) || 0,
      dailyCo2SavedKg: Number(dailyCo2SavedKg) || 0,
      dailyNoxPmSavedG: Number(dailyNoxPmSavedG) || 0,
      language: lang,
    });
    res.json({ explanation, mode: 'prebuilt' });
  }
});

// 6. Grounded "Ask VayuMitra" Chat Endpoint
app.post('/api/chat', async (req: Request, res: Response) => {
  const { messages, aqiSnapshot, profile, language } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length === 0 || !aqiSnapshot || !profile) {
    res.status(400).json({ error: 'Chat messages, live AQI snapshot, and profile are required.' });
    return;
  }

  const lang = language === 'hi' ? 'hi' : 'en';
  const lastUserMessage = String(messages[messages.length - 1]?.content || '');
  const systemInstruction = `You are VayuMitra, a calm, high-trust Urban Air Quality & Winter Smog Assistant for Indian families.
RULES:
1. Ground EVERY answer strictly in the live Open-Meteo / CPCB NAQI snapshot and user household profile provided below. Never invent or guess different AQI numbers.
2. Give direct, actionable answers tailored to the user's city (${aqiSnapshot.location?.name}, ${aqiSnapshot.location?.state}), household (${profile.householdSummary}), purifier status (${profile.hasPurifier ? 'Has HEPA air purifier' : 'No air purifier — suggest budget/DIY Indian home steps'}), and commute (${profile.commuteMode}, ${profile.commuteKmPerDay} km/day).
3. Reference the live CPCB NAQI (${aqiSnapshot.cpcbNaqi}), prominent pollutant (${aqiSnapshot.prominentPollutant}), PM2.5 (${aqiSnapshot.pollutants?.pm2_5} µg/m³), cleanest window (${aqiSnapshot.cleanestWindow?.label ?? 'N/A'}), and peak smog window (${aqiSnapshot.peakSmogWindow?.label ?? 'N/A'}) whenever relevant.
4. Keep answers clear, structured in short paragraphs or concise bullets (under 140 words), and include a brief non-medical reminder if the user asks about health symptoms.
5. ${lang === 'hi' ? 'Respond strictly in natural, empathetic Hindi (Devanagari script, हिंदी).' : 'Respond in clear, empathetic Indian English.'}`;

  const recentMessages = messages.slice(-8).map((m: { role: string; content: string }) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '').slice(0, 1000) }],
  }));

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: recentMessages,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const reply = (response.text ?? '').trim();
    if (!reply) {
      throw new Error('Empty Gemini chat reply');
    }
    res.json({ reply, mode: 'gemini' });
  } catch {
    const reply = buildFallbackChatReply(lastUserMessage, aqiSnapshot, profile, lang);
    res.json({ reply, mode: 'prebuilt' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VayuMitra server running at http://localhost:${PORT}`);
  });
}

startServer();
