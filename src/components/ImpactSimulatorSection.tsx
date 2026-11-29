import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Leaf,
  Loader2,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { buildFallbackImpactExplanation } from '../lib/fallbackGuidance';
import { UI_COPY, WHAT_IF_SWITCHES } from '../lib/presets';
import type {
  GeminiGuidancePlan,
  HouseholdProfile,
  Language,
  LiveAqiSnapshot,
} from '../types';

interface ImpactSimulatorSectionProps {
  snapshot: LiveAqiSnapshot | null;
  guidance: GeminiGuidancePlan | null;
  profile: HouseholdProfile;
  language: Language;
  isLoadingGuidance: boolean;
  guidanceError: string | null;
  onRetryGuidance: () => void;
}

export function ImpactSimulatorSection({
  snapshot,
  guidance,
  profile,
  language,
  isLoadingGuidance,
  guidanceError,
  onRetryGuidance,
}: ImpactSimulatorSectionProps) {
  const copy = UI_COPY[language];
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'metro_carpool',
    'clean_indoor_evening',
  ]);
  const [customExplanation, setCustomExplanation] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const toggleSwitch = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setCustomExplanation(null);
    setExplainError(null);
  };

  // Scale commute emissions cleanly to the user's actual commute distance
  const commuteScale = Math.max(0.4, Math.min(2.5, (profile.commuteKmPerDay || 12) / 18));

  const activeSwitches = WHAT_IF_SWITCHES.filter((s) => selectedIds.includes(s.id));

  // Diminishing-returns combination for personal inhaled PM2.5 exposure reduction (capped at 75%)
  const rawExposureReduction = activeSwitches.reduce((acc, s) => {
    const remaining = 100 - acc;
    return acc + remaining * (s.personalExposureReductionPct / 100);
  }, 0);
  const estimatedExposureReductionPct = Math.min(75, Math.round(rawExposureReduction));

  const dailyCo2SavedKg = Number(
    activeSwitches
      .reduce((sum, s) => sum + (s.category === 'commute' ? s.dailyCo2SavedKg * commuteScale : s.dailyCo2SavedKg), 0)
      .toFixed(1),
  );

  const dailyNoxPmSavedG = Number(
    activeSwitches
      .reduce((sum, s) => sum + (s.category === 'commute' ? s.dailyNoxPmSavedG * commuteScale : s.dailyNoxPmSavedG), 0)
      .toFixed(1),
  );

  const prebuiltExplanation =
    snapshot && activeSwitches.length > 0
      ? buildFallbackImpactExplanation({
          snapshot,
          profile,
          selectedSwitches: activeSwitches.map((s) =>
            language === 'hi' ? s.titleHi : s.titleEn,
          ),
          estimatedExposureReductionPct,
          dailyCo2SavedKg,
          dailyNoxPmSavedG,
          language,
        })
      : null;

  const displayedExplanation = customExplanation || prebuiltExplanation;

  const handleExplainSwitches = async () => {
    if (!snapshot || activeSwitches.length === 0) return;
    setIsExplaining(true);
    setExplainError(null);
    try {
      const res = await fetch('/api/impact-explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aqiSnapshot: snapshot,
          profile,
          selectedSwitches: activeSwitches.map((s) =>
            language === 'hi' ? s.titleHi : s.titleEn,
          ),
          estimatedExposureReductionPct,
          dailyCo2SavedKg,
          dailyNoxPmSavedG,
          language,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data?.explanation) {
          setCustomExplanation(data.explanation);
        } else if (prebuiltExplanation) {
          setCustomExplanation(prebuiltExplanation);
        }
      } else if (prebuiltExplanation) {
        setCustomExplanation(prebuiltExplanation);
      }
    } catch {
      if (prebuiltExplanation) {
        setCustomExplanation(prebuiltExplanation);
      }
    } finally {
      setIsExplaining(false);
    }
  };

  return (
    <section id="impact" className="space-y-6" aria-live="polite">
      <div>
        <p className="text-xs font-medium text-teal-800">
          {language === 'hi' ? 'स्तंभ 03 · टिकाऊ विकल्प और प्रभाव' : '03. Sustainable Alternatives & Choice Impact'}
        </p>
        <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-950">
          {copy.pillar3Title}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{copy.pillar3Subtitle}</p>
      </div>

      {/* Interactive "What If I Switch?" Simulator */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left 7 Cols: Toggleable Choices */}
          <div className="lg:col-span-7 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">{copy.whatIfTitle}</h3>
              <span className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'प्रभाव देखने के लिए बदलाव चुनें'
                  : 'Toggle realistic daily choices'}
              </span>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {WHAT_IF_SWITCHES.map((option) => {
                const isOn = selectedIds.includes(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="switch"
                    aria-checked={isOn}
                    onClick={() => toggleSwitch(option.id)}
                    className="w-full py-4 text-left flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        {language === 'hi' ? option.titleHi : option.titleEn}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-500">
                        {language === 'hi' ? option.subtitleHi : option.subtitleEn}
                      </p>
                    </div>

                    <span
                      className={`mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        isOn ? 'bg-teal-700' : 'bg-slate-200'
                      }`}
                      aria-hidden="true"
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-xs transition-transform ${
                          isOn ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      >
                        {isOn && <Check className="h-3 w-3 text-teal-700" />}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Real-Time Personal + Community Impact Readout & Gemini Explainer */}
          <div className="lg:col-span-5 p-6 bg-slate-50/40 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {language === 'hi' ? 'व्यक्तिगत PM2.5 बचाव' : 'Personal PM2.5 Cut'}
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold font-mono tabular-nums text-slate-950">
                    −{estimatedExposureReductionPct}%
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {language === 'hi'
                      ? 'पीक घंटों में सांस द्वारा PM2.5 में कमी'
                      : 'Peak-hour inhaled PM2.5 reduction'}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                    <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {language === 'hi' ? 'सामुदायिक उत्सर्जन बचत' : 'Community Emissions'}
                    </span>
                  </div>
                  <p className="text-3xl font-extrabold font-mono tabular-nums text-slate-950">
                    {dailyCo2SavedKg}
                    <span className="ml-1 text-sm font-medium text-slate-500">kg CO₂</span>
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500">
                    −{dailyNoxPmSavedG} g NOₓ / PM {language === 'hi' ? 'प्रतिदिन' : 'per day'}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 border-t border-slate-200/80 pt-3">
                {copy.educationalEstimateNote}
              </p>

              {/* Live Gemini Mechanism Explanation for Selected Switches */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleExplainSwitches}
                  disabled={isExplaining || activeSwitches.length === 0 || !snapshot}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isExplaining ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copy.explainSwitchesBtn}</span>
                </button>

                {explainError && (
                  <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                    {explainError}
                  </p>
                )}

                {displayedExplanation && (
                  <div className="rounded-lg border border-teal-200 bg-white p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-teal-900">
                      {language === 'hi'
                        ? 'आपके चुने बदलावों का वैज्ञानिक प्रभाव'
                        : 'How Your Selected Choices Protect Your Air'}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {displayedExplanation}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {activeSwitches.length === 0 && (
              <p className="text-xs text-slate-500">
                {language === 'hi'
                  ? 'प्रभाव की गणना के लिए बाईं ओर से कम से कम एक विकल्प चुनें।'
                  : 'Select at least one switch on the left to calculate exposure and emission savings.'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Gemini Tailored Sustainable Alternatives Table/List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            {language === 'hi'
              ? 'आपके परिवार के लिए व्यक्तिगत कम-उत्सर्जन विकल्प'
              : 'Personalized Low-Emission Swaps for Your Household'}
          </h3>
          <span className="text-xs text-slate-500">
            {language === 'hi' ? 'आज के AQI और आदतों पर आधारित' : 'Tailored to today’s AQI & commute'}
          </span>
        </div>

        {guidanceError ? (
          <div className="p-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-red-800">{guidanceError}</p>
            <button
              type="button"
              onClick={onRetryGuidance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.retry}</span>
            </button>
          </div>
        ) : isLoadingGuidance || !guidance ? (
          <div className="divide-y divide-slate-100 animate-pulse" aria-busy="true">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-6 space-y-2.5">
                <div className="h-4 w-72 rounded bg-slate-200" />
                <div className="h-3.5 w-full rounded bg-slate-100" />
                <div className="h-3.5 w-2/3 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {guidance.sustainableAlternatives.map((alt, idx) => (
              <article key={`${alt.sustainableSwap}-${idx}`} className="p-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-slate-500 line-through decoration-slate-300">
                    {alt.currentHabit}
                  </span>
                  <ArrowRight className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-slate-950">{alt.sustainableSwap}</span>
                </div>

                <p className="text-sm leading-relaxed text-slate-600">{alt.explanation}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                  <span>
                    <strong className="font-medium text-teal-900">
                      {language === 'hi' ? 'व्यक्तिगत लाभ:' : 'Personal benefit:'}
                    </strong>{' '}
                    {alt.personalBenefit}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span>
                    <strong className="font-medium text-emerald-900">
                      {language === 'hi' ? 'सामुदायिक प्रभाव:' : 'Community impact:'}
                    </strong>{' '}
                    {alt.communityImpact}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
