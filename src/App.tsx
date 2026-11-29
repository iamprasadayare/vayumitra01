import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { AqiOverviewSection } from './components/AqiOverviewSection';
import { AskVayuMitraDrawer } from './components/AskVayuMitraDrawer';
import { ImpactSimulatorSection } from './components/ImpactSimulatorSection';
import { IndoorCoachSection } from './components/IndoorCoachSection';
import { ProfileControls } from './components/ProfileControls';
import { RoutinePlannerSection } from './components/RoutinePlannerSection';
import { buildLiveAqiSnapshot, type OpenMeteoAirQualityRaw } from './lib/cpcbAqi';
import { buildFallbackGuidance } from './lib/fallbackGuidance';
import { SAMPLE_PROFILES, UI_COPY } from './lib/presets';
import type {
  CityLocation,
  GeminiGuidancePlan,
  HouseholdProfile,
  Language,
  LiveAqiSnapshot,
} from './types';

export default function App() {
  const [profile, setProfile] = useState<HouseholdProfile>(SAMPLE_PROFILES[0]);
  const [language, setLanguage] = useState<Language>('en');

  const [snapshot, setSnapshot] = useState<LiveAqiSnapshot | null>(null);
  const [isLoadingAqi, setIsLoadingAqi] = useState<boolean>(true);
  const [aqiError, setAqiError] = useState<string | null>(null);

  const [guidance, setGuidance] = useState<GeminiGuidancePlan | null>(null);
  const [isLoadingGuidance, setIsLoadingGuidance] = useState<boolean>(false);
  const [guidanceError, setGuidanceError] = useState<string | null>(null);

  const [checkedAuditIds, setCheckedAuditIds] = useState<string[]>([
    'kitchen_exhaust',
    'wet_mopping',
    'no_indoor_smoke',
  ]);

  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const aqiRequestIdRef = useRef(0);
  const guidanceRequestIdRef = useRef(0);

  const copy = UI_COPY[language];

  const fetchLiveAqi = useCallback(async (city: CityLocation) => {
    const reqId = ++aqiRequestIdRef.current;
    setIsLoadingAqi(true);
    setAqiError(null);

    try {
      const res = await fetch(
        `/api/aqi?lat=${encodeURIComponent(city.latitude)}&lon=${encodeURIComponent(city.longitude)}`,
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch live air quality data from Open-Meteo.');
      }
      if (reqId !== aqiRequestIdRef.current) return;

      const built = buildLiveAqiSnapshot(city, data as OpenMeteoAirQualityRaw);
      setSnapshot(built);
    } catch (err) {
      if (reqId !== aqiRequestIdRef.current) return;
      setSnapshot(null);
      setAqiError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch live Open-Meteo air quality measurements.',
      );
    } finally {
      if (reqId === aqiRequestIdRef.current) {
        setIsLoadingAqi(false);
      }
    }
  }, []);

  const fetchGuidance = useCallback(
    async (liveSnap: LiveAqiSnapshot, currentProfile: HouseholdProfile, lang: Language) => {
      const reqId = ++guidanceRequestIdRef.current;
      // Immediately populate grounded pre-built guidance so no section is ever blank
      const prebuilt = buildFallbackGuidance(liveSnap, currentProfile, lang);
      setGuidance(prebuilt);
      setGuidanceError(null);
      setIsLoadingGuidance(true);

      try {
        const res = await fetch('/api/guidance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            aqiSnapshot: liveSnap,
            profile: currentProfile,
            language: lang,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.guidance) {
          if (reqId !== guidanceRequestIdRef.current) return;
          setGuidance(data.guidance as GeminiGuidancePlan);
        }
      } catch {
        // Keep the grounded pre-built guidance so UI never breaks or shows empty error cards
        if (reqId === guidanceRequestIdRef.current) {
          setGuidance(prebuilt);
          setGuidanceError(null);
        }
      } finally {
        if (reqId === guidanceRequestIdRef.current) {
          setIsLoadingGuidance(false);
        }
      }
    },
    [],
  );

  // Fetch live AQI whenever resolved city coordinates change
  useEffect(() => {
    fetchLiveAqi(profile.city);
  }, [profile.city.latitude, profile.city.longitude, profile.city.name, fetchLiveAqi]);

  // Regenerate personalized Gemini guidance whenever live snapshot, household details, or language change
  useEffect(() => {
    if (!snapshot) return;
    fetchGuidance(snapshot, profile, language);
  }, [
    snapshot,
    profile.id,
    profile.hasYoungChildren,
    profile.hasSeniors,
    profile.sensitivity,
    profile.commuteMode,
    profile.commuteKmPerDay,
    profile.hasPurifier,
    profile.cookingSetup,
    profile.outdoorRoutine,
    language,
    fetchGuidance,
  ]);

  const handleSelectPreset = (preset: HouseholdProfile) => {
    setProfile(preset);
    setCheckedAuditIds(
      preset.hasPurifier
        ? ['kitchen_exhaust', 'wet_mopping', 'no_indoor_smoke', 'bedroom_protection']
        : ['kitchen_exhaust', 'wet_mopping'],
    );
  };

  const handleSelectCity = (city: CityLocation) => {
    setProfile((prev) => ({
      ...prev,
      city,
    }));
  };

  const handleToggleAuditItem = (id: string) => {
    setCheckedAuditIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navigation Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#overview"
            className="font-display text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            VayuMitra
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navOverview}
            </a>
            <a
              href="#routine"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navRoutine}
            </a>
            <a
              href="#indoor"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navIndoor}
            </a>
            <a
              href="#impact"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navImpact}
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-800 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.askCta}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
        {/* Workspace Control Bar: City Search, Geolocation, 4 Indian Household Presets, Language, Customizer */}
        <ProfileControls
          profile={profile}
          language={language}
          isLoadingAqi={isLoadingAqi}
          onSelectPreset={handleSelectPreset}
          onSelectCity={handleSelectCity}
          onUpdateProfile={setProfile}
          onChangeLanguage={setLanguage}
          onRefresh={() => fetchLiveAqi(profile.city)}
        />

        {/* Module 1: Live Air Quality Command Header, CPCB NAQI, 24h Trend & Personalized Briefing */}
        <AqiOverviewSection
          snapshot={snapshot}
          guidance={guidance}
          profile={profile}
          language={language}
          isLoadingAqi={isLoadingAqi}
          isLoadingGuidance={isLoadingGuidance && !guidance}
          aqiError={aqiError}
          guidanceError={guidanceError}
          onRetryAqi={() => fetchLiveAqi(profile.city)}
          onRetryGuidance={() => snapshot && fetchGuidance(snapshot, profile, language)}
        />

        {/* Module 2 (Pillar 1): Low-Emission Daily Routine Planner */}
        <RoutinePlannerSection
          guidance={guidance}
          language={language}
          isLoading={isLoadingAqi || (isLoadingGuidance && !guidance)}
          error={guidanceError}
          onRetry={() => snapshot && fetchGuidance(snapshot, profile, language)}
        />

        {/* Module 3 (Pillar 2): Indoor Air Quality Coach & Interactive Readiness Audit */}
        <IndoorCoachSection
          guidance={guidance}
          profile={profile}
          language={language}
          checkedAuditIds={checkedAuditIds}
          onToggleAuditItem={handleToggleAuditItem}
          isLoading={isLoadingAqi || (isLoadingGuidance && !guidance)}
          error={guidanceError}
          onRetry={() => snapshot && fetchGuidance(snapshot, profile, language)}
        />

        {/* Module 4 (Pillar 3): Sustainable Alternatives & What-If Choice Impact Simulator */}
        <ImpactSimulatorSection
          snapshot={snapshot}
          guidance={guidance}
          profile={profile}
          language={language}
          isLoadingGuidance={isLoadingAqi || (isLoadingGuidance && !guidance)}
          guidanceError={guidanceError}
          onRetryGuidance={() => snapshot && fetchGuidance(snapshot, profile, language)}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            VayuMitra ·{' '}
            {language === 'hi'
              ? 'भारतीय शहरी परिवारों के लिए लाइव वायु गुणवत्ता और दैनिक निर्णय मार्गदर्शक'
              : 'Urban Air Quality & Winter Smog Decision Coach for Indian Households'}
          </p>
          <p>
            {language === 'hi'
              ? 'डेटा स्रोत: Open-Meteo / Copernicus CAMS · CPCB NAQI मानक'
              : 'Live Data: Open-Meteo / Copernicus CAMS · Official CPCB NAQI Scale'}
          </p>
        </div>
      </footer>

      {/* Module 5: Grounded "Ask VayuMitra" Conversational Drawer */}
      <AskVayuMitraDrawer
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        snapshot={snapshot}
        profile={profile}
        language={language}
      />
    </div>
  );
}
