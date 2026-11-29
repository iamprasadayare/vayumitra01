import {
  AlertOctagon,
  AlertTriangle,
  Clock,
  Flame,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { CPCB_BAND_META } from '../lib/cpcbAqi';
import { UI_COPY } from '../lib/presets';
import type {
  CpcbBandKey,
  GeminiGuidancePlan,
  HouseholdProfile,
  Language,
  LiveAqiSnapshot,
} from '../types';
import { HourlyTrendChart } from './HourlyTrendChart';
import { WeeklyAqiTrendChart } from './WeeklyAqiTrendChart';

interface AqiOverviewSectionProps {
  snapshot: LiveAqiSnapshot | null;
  guidance: GeminiGuidancePlan | null;
  profile: HouseholdProfile;
  language: Language;
  isLoadingAqi: boolean;
  isLoadingGuidance: boolean;
  aqiError: string | null;
  guidanceError: string | null;
  onRetryAqi: () => void;
  onRetryGuidance: () => void;
}

function BandIcon({ band, className }: { band: CpcbBandKey; className?: string }) {
  switch (band) {
    case 'good':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'satisfactory':
      return <Wind className={className} aria-hidden="true" />;
    case 'moderate':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'poor':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'very_poor':
      return <Flame className={className} aria-hidden="true" />;
    case 'severe':
      return <AlertOctagon className={className} aria-hidden="true" />;
  }
}

export function AqiOverviewSection({
  snapshot,
  guidance,
  profile,
  language,
  isLoadingAqi,
  isLoadingGuidance,
  aqiError,
  guidanceError,
  onRetryAqi,
  onRetryGuidance,
}: AqiOverviewSectionProps) {
  const copy = UI_COPY[language];

  if (aqiError) {
    return (
      <section
        id="overview"
        className="rounded-xl border border-red-200 bg-white p-8 text-center space-y-4"
        role="alert"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-700">
          <AlertOctagon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h2 className="text-base font-semibold text-slate-900">
            {language === 'hi'
              ? 'लाइव AQI डेटा लोड नहीं हो सका'
              : 'Unable to Load Live Air Quality Data'}
          </h2>
          <p className="text-sm text-slate-600">{aqiError}</p>
        </div>
        <button
          type="button"
          onClick={onRetryAqi}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.retry}</span>
        </button>
      </section>
    );
  }

  if (isLoadingAqi || !snapshot) {
    return (
      <section id="overview" className="space-y-6" aria-busy="true">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6 animate-pulse">
          <div className="flex flex-wrap justify-between gap-4">
            <div className="space-y-2">
              <div className="h-4 w-48 rounded bg-slate-200" />
              <div className="h-9 w-64 rounded bg-slate-200" />
            </div>
            <div className="h-16 w-40 rounded bg-slate-100" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 border-t border-slate-100">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-3 w-16 rounded bg-slate-200" />
                <div className="h-6 w-20 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const bandMeta = CPCB_BAND_META[snapshot.band];

  return (
    <section id="overview" className="space-y-6" aria-live="polite">
      {/* Live Air Quality Command Header Card */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Atmospheric Severity Accent Band */}
        <div className={`${bandMeta.bannerBg} border-b ${bandMeta.bannerBorder} px-6 py-5 transition-colors duration-300`}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 min-w-0">
              {/* Quiet Unboxed Source & Timestamp Metadata */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                <span className="font-medium text-slate-800">{snapshot.source}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{snapshot.measurementTimeIst}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {copy.usAqiRef}:{' '}
                  <strong className="font-mono tabular-nums text-slate-900">
                    {snapshot.usAqi ?? '—'}
                  </strong>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                {snapshot.location.name},{' '}
                <span className="font-medium text-slate-600">{snapshot.location.state}</span>
              </h1>

              <p className="text-sm text-slate-700 max-w-2xl">
                {language === 'hi' ? bandMeta.healthNoteHi : bandMeta.healthNoteEn}
              </p>
            </div>

            {/* Primary Focal Anchor: Official Indian CPCB NAQI Readout */}
            <div className="flex items-center gap-5 shrink-0">
              <div className="text-left lg:text-right">
                <p className="text-xs font-medium text-slate-600">{copy.cpcbLabel}</p>
                <div className="mt-0.5 flex items-baseline gap-2.5 lg:justify-end">
                  <span
                    className={`text-5xl font-extrabold font-mono tabular-nums tracking-tight ${bandMeta.scoreColor}`}
                  >
                    {snapshot.cpcbNaqi}
                  </span>
                  <span className="text-xs font-mono text-slate-500">/ 500</span>
                </div>
                <div className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${bandMeta.accentText}`}>
                  <BandIcon band={snapshot.band} className="h-4 w-4 shrink-0" />
                  <span>{language === 'hi' ? bandMeta.labelHi : bandMeta.labelEn}</span>
                  <span className="text-xs font-mono font-normal opacity-75">
                    ({bandMeta.range})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Windows + Prominent Pollutant Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 border-b border-slate-100">
          <div className="px-6 py-4">
            <p className="text-xs text-slate-500">{copy.prominentPollutant}</p>
            <p className="mt-1 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {snapshot.prominentPollutant}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {language === 'hi'
                ? 'आज CPCB NAQI को निर्धारित करने वाला मुख्य प्रदूषक'
                : 'Primary driver of today’s CPCB NAQI score'}
            </p>
          </div>

          <div className="px-6 py-4">
            <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.cleanestWindow}</span>
            </div>
            <p className="mt-1 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {snapshot.cleanestWindow?.label ?? '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {snapshot.cleanestWindow
                ? `${language === 'hi' ? 'औसत' : 'Avg'} NAQI ${snapshot.cleanestWindow.avgNaqi} · PM2.5 ${snapshot.cleanestWindow.avgPm25} µg/m³`
                : '—'}
            </p>
          </div>

          <div className="px-6 py-4">
            <div className="flex items-center gap-1.5 text-xs text-rose-800 font-medium">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.peakSmogWindow}</span>
            </div>
            <p className="mt-1 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {snapshot.peakSmogWindow?.label ?? '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {snapshot.peakSmogWindow
                ? `${language === 'hi' ? 'औसत' : 'Avg'} NAQI ${snapshot.peakSmogWindow.avgNaqi} · PM2.5 ${snapshot.peakSmogWindow.avgPm25} µg/m³`
                : '—'}
            </p>
          </div>
        </div>

        {/* Live 6-Pollutant Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {snapshot.subIndices.map((item) => {
            const isDriver = item.code === snapshot.prominentPollutant;
            return (
              <div key={item.code} className="px-5 py-4">
                <div className="flex items-center justify-between gap-1 text-xs text-slate-500">
                  <span className={isDriver ? 'font-semibold text-slate-900' : ''}>
                    {item.code}
                  </span>
                  {item.subIndex !== null && (
                    <span className="font-mono tabular-nums text-[11px] text-slate-400">
                      SI {item.subIndex}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-lg font-semibold text-slate-900 font-mono tabular-nums">
                  {item.value !== null ? item.value : '—'}
                  <span className="ml-1 text-[11px] font-normal text-slate-500">{item.unit}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2-Column Asymmetric Grid: 24-Hour Trend Chart + Gemini Personalized Household Briefing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{copy.trendTitle}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{copy.trendSubtitle}</p>
          </div>
          <div className="mt-5">
            <HourlyTrendChart
              hourly24h={snapshot.hourly24h}
              cleanestWindow={snapshot.cleanestWindow}
              peakSmogWindow={snapshot.peakSmogWindow}
              language={language}
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{copy.coachSummaryTitle}</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {profile.householdSummary}
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                {profile.hasPurifier
                  ? language === 'hi'
                    ? 'HEPA प्यूरीफायर'
                    : 'HEPA Purifier'
                  : language === 'hi'
                    ? 'प्यूरीफायर नहीं'
                    : 'No Purifier'}
              </p>
            </div>

            {guidanceError ? (
              <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 space-y-3" role="alert">
                <p className="text-xs text-red-900">{guidanceError}</p>
                <button
                  type="button"
                  onClick={onRetryGuidance}
                  className="inline-flex items-center gap-1.5 rounded-md bg-red-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-900 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.retry}</span>
                </button>
              </div>
            ) : isLoadingGuidance || !guidance ? (
              <div className="space-y-3 animate-pulse" aria-busy="true">
                <div className="h-4 w-full rounded bg-slate-200" />
                <div className="h-4 w-5/6 rounded bg-slate-200" />
                <div className="h-4 w-4/6 rounded bg-slate-100" />
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="h-3.5 w-full rounded bg-slate-100" />
                  <div className="h-3.5 w-11/12 rounded bg-slate-100" />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-slate-800">{guidance.summary}</p>
                <div className="pt-4 border-t border-slate-100 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-900">
                    {language === 'hi'
                      ? 'आज के आंकड़ों का आपके घर के लिए अर्थ'
                      : 'What Today’s Numbers Mean for Your Household'}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {guidance.aqiInterpretation}
                  </p>
                </div>
              </div>
            )}
          </div>

          <p className="pt-4 border-t border-slate-100 text-[11px] leading-relaxed text-slate-500">
            {guidance?.disclaimer ??
              (language === 'hi'
                ? 'यह केवल सामान्य वायु-गुणवत्ता मार्गदर्शन है; चिकित्सकीय या श्वसन समस्याओं के लिए डॉक्टर से परामर्श लें।'
                : 'Informational air-quality guidance only; consult a physician for medical or respiratory conditions.')}
          </p>
        </div>
      </div>

      {/* 7-Day Historical AQI Evolution Line Chart (Recharts) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <WeeklyAqiTrendChart
          weeklyHistory7d={snapshot.weeklyHistory7d}
          language={language}
        />
      </div>
    </section>
  );
}
