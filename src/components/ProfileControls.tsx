import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { SAMPLE_PROFILES, UI_COPY } from '../lib/presets';
import type {
  CityLocation,
  CommuteMode,
  CookingSetup,
  HouseholdProfile,
  Language,
  SensitivityLevel,
} from '../types';

interface ProfileControlsProps {
  profile: HouseholdProfile;
  language: Language;
  isLoadingAqi: boolean;
  onSelectPreset: (preset: HouseholdProfile) => void;
  onSelectCity: (city: CityLocation) => void;
  onUpdateProfile: (next: HouseholdProfile) => void;
  onChangeLanguage: (lang: Language) => void;
  onRefresh: () => void;
}

export function ProfileControls({
  profile,
  language,
  isLoadingAqi,
  onSelectPreset,
  onSelectCity,
  onUpdateProfile,
  onChangeLanguage,
  onRefresh,
}: ProfileControlsProps) {
  const copy = UI_COPY[language];
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'City lookup failed');
        }
        setResults(data.cities ?? []);
        setIsDropdownOpen(true);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Unable to search cities.');
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleUseMyLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError(
        language === 'hi'
          ? 'आपके ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है।'
          : 'Geolocation is not supported by your browser.',
      );
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `/api/reverse-geocode?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
          );
          const data = await res.json();
          if (data.city) {
            onSelectCity(data.city);
          } else {
            onSelectCity({
              name: `${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E`,
              state: 'India',
              latitude,
              longitude,
            });
          }
        } catch {
          onSelectCity({
            name: `${pos.coords.latitude.toFixed(2)}°N, ${pos.coords.longitude.toFixed(2)}°E`,
            state: 'India',
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setGeoError(
          language === 'hi'
            ? 'लोकेशन अनुमति अस्वीकृत हुई। कृपया ऊपर से शहर खोजें।'
            : 'Location permission declined. Search for any Indian city instead.',
        );
      },
      { enableHighAccuracy: false, timeout: 10000 },
    );
  };

  return (
    <section
      aria-label={language === 'hi' ? 'शहर और परिवार नियंत्रण' : 'City and household controls'}
      className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
    >
      {/* Row 1: City Search, Geolocation, Profile Customizer Toggle, Language Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div ref={searchBoxRef} className="relative flex-1 min-w-0">
          <label htmlFor="indian-city-search" className="sr-only">
            {copy.searchPlaceholder}
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="indian-city-search"
            type="text"
            value={query}
            onFocus={() => {
              if (results.length > 0) setIsDropdownOpen(true);
            }}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none transition-colors"
            autoComplete="off"
          />
          {isSearching ? (
            <Loader2
              className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 animate-spin"
              aria-hidden="true"
            />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setIsDropdownOpen(false);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )
          )}

          {isDropdownOpen && (results.length > 0 || searchError) && (
            <div
              role="listbox"
              aria-label="Matching Indian cities"
              className="absolute z-30 mt-1.5 w-full rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden"
            >
              {searchError ? (
                <p className="px-4 py-3 text-xs text-red-700">{searchError}</p>
              ) : (
                results.map((city) => (
                  <button
                    key={`${city.name}-${city.state}-${city.latitude}`}
                    type="button"
                    role="option"
                    onClick={() => {
                      onSelectCity(city);
                      setQuery('');
                      setIsDropdownOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                      <span className="font-medium text-slate-900 truncate">{city.name}</span>
                      <span className="text-slate-400 truncate">{city.state}</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {city.latitude.toFixed(2)}°N, {city.longitude.toFixed(2)}°E
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            )}
            <span>{copy.useMyLocation}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCustomizerOpen((v) => !v)}
            aria-expanded={isCustomizerOpen}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCustomizerOpen
                ? 'border-teal-700 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isCustomizerOpen ? copy.hideProfile : copy.customizeProfile}</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoadingAqi}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            title={copy.refreshData}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoadingAqi ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{copy.refreshData}</span>
          </button>

          {/* Bilingual English / Hindi Segmented Switch */}
          <div
            className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 shrink-0"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('hi')}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'hi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </div>

      {geoError && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
          {geoError}
        </p>
      )}

      {/* Row 2: One-Click Sample Profiles Bar (Evaluator Quick-Test Presets) */}
      <div className="pt-1 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-medium text-slate-500">{copy.presetsLabel}</p>
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'सक्रिय:' : 'Active:'}{' '}
            <span className="font-medium text-slate-800">{profile.city.name}</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span>
              {profile.hasPurifier
                ? language === 'hi'
                  ? 'HEPA प्यूरीफायर उपलब्ध'
                  : 'Has HEPA Purifier'
                : language === 'hi'
                  ? 'प्यूरीफायर नहीं'
                  : 'No Purifier'}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {SAMPLE_PROFILES.map((preset) => {
            const isActive = profile.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`group text-left rounded-lg border px-3.5 py-2.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-teal-700 bg-teal-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {language === 'hi' ? preset.presetNameHi : preset.presetName}
                  </span>
                  {isActive && (
                    <Check className="h-3.5 w-3.5 text-teal-700 shrink-0" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                  {language === 'hi' ? preset.presetTaglineHi : preset.presetTagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Household Customizer */}
      {isCustomizerOpen && (
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {language === 'hi'
                ? 'अपनी पारिवारिक प्रोफ़ाइल अनुकूलित करें'
                : 'Customize Your Household Profile'}
            </h3>
            <span className="text-xs text-slate-500">
              {language === 'hi'
                ? 'बदलाव तुरंत Gemini मार्गदर्शन को अपडेट करते हैं'
                : 'Changes immediately personalize your Gemini action plan'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Household Members */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                {language === 'hi' ? 'परिवार के सदस्य' : 'Household Members'}
              </label>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.hasYoungChildren}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        id: 'custom',
                        hasYoungChildren: e.target.checked,
                        householdSummary: buildCustomSummary({
                          ...profile,
                          hasYoungChildren: e.target.checked,
                        }),
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>{language === 'hi' ? 'छोटे बच्चे (12 वर्ष से कम)' : 'Young children (<12 yrs)'}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.hasSeniors}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        id: 'custom',
                        hasSeniors: e.target.checked,
                        householdSummary: buildCustomSummary({
                          ...profile,
                          hasSeniors: e.target.checked,
                        }),
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>{language === 'hi' ? 'वरिष्ठ नागरिक (60+)' : 'Senior citizens (60+)'}</span>
                </label>
              </div>
            </div>

            {/* Sensitivity Level */}
            <div className="space-y-1.5">
              <label htmlFor="sensitivity-select" className="block text-xs font-medium text-slate-700">
                {language === 'hi' ? 'श्वसन संवेदनशीलता' : 'Respiratory Sensitivity'}
              </label>
              <select
                id="sensitivity-select"
                value={profile.sensitivity}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    id: 'custom',
                    sensitivity: e.target.value as SensitivityLevel,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="standard">
                  {language === 'hi' ? 'सामान्य (कोई ज्ञात अस्थमा नहीं)' : 'Standard (no known condition)'}
                </option>
                <option value="mild_respiratory">
                  {language === 'hi' ? 'हल्की एलर्जी / संवेदनशीलता' : 'Mild allergies / sensitivity'}
                </option>
                <option value="asthma_or_high">
                  {language === 'hi' ? 'अस्थमा / उच्च संवेदनशीलता' : 'Asthma / high respiratory sensitivity'}
                </option>
              </select>
            </div>

            {/* Commute Mode & Distance */}
            <div className="space-y-1.5">
              <label htmlFor="commute-select" className="block text-xs font-medium text-slate-700">
                {language === 'hi' ? 'दैनिक आवागमन' : 'Primary Commute'}
              </label>
              <div className="flex gap-2">
                <select
                  id="commute-select"
                  value={profile.commuteMode}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      id: 'custom',
                      commuteMode: e.target.value as CommuteMode,
                    })
                  }
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="car_cab">{language === 'hi' ? 'कार / कैब' : 'Car / Cab'}</option>
                  <option value="two_wheeler">{language === 'hi' ? 'दोपहिया / ऑटो' : 'Two-Wheeler / Auto'}</option>
                  <option value="metro_bus">{language === 'hi' ? 'मेट्रो / बस' : 'Metro / Bus'}</option>
                  <option value="walk_cycle">{language === 'hi' ? 'पैदल / साइकिल' : 'Walk / Cycle'}</option>
                  <option value="work_from_home">{language === 'hi' ? 'घर से काम' : 'Work from Home'}</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={120}
                  aria-label="Daily commute kilometers"
                  value={profile.commuteKmPerDay}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      id: 'custom',
                      commuteKmPerDay: Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-mono tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                />
                <span className="self-center text-[11px] text-slate-500">km</span>
              </div>
            </div>

            {/* Purifier & Kitchen Setup */}
            <div className="space-y-1.5">
              <label htmlFor="cooking-select" className="block text-xs font-medium text-slate-700">
                {language === 'hi' ? 'प्यूरीफायर और रसोई' : 'Air Purifier & Kitchen'}
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile.hasPurifier}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        id: 'custom',
                        hasPurifier: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>{language === 'hi' ? 'घर में HEPA एयर प्यूरीफायर है' : 'Home has a HEPA air purifier'}</span>
                </label>
                <select
                  id="cooking-select"
                  value={profile.cookingSetup}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      id: 'custom',
                      cookingSetup: e.target.value as CookingSetup,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="lpg_with_exhaust">
                    {language === 'hi' ? 'LPG + किचन एग्जॉस्ट / चिमनी' : 'LPG + Kitchen Exhaust / Chimney'}
                  </option>
                  <option value="lpg_no_exhaust">
                    {language === 'hi' ? 'LPG (बिना एग्जॉस्ट फैन)' : 'LPG (No Exhaust Fan)'}
                  </option>
                  <option value="electric_induction">
                    {language === 'hi' ? 'इलेक्ट्रिक / इंडक्शन कुकिंग' : 'Electric / Induction Cooking'}
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function buildCustomSummary(p: HouseholdProfile): string {
  const parts: string[] = [];
  if (p.hasYoungChildren) parts.push('young children');
  if (p.hasSeniors) parts.push('senior citizens');
  if (parts.length === 0) return 'Urban Indian adult household';
  return `Urban Indian household with ${parts.join(' and ')}`;
}
