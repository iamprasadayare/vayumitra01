import {
  AlertTriangle,
  Moon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Sunrise,
} from 'lucide-react';
import { UI_COPY } from '../lib/presets';
import type { GeminiGuidancePlan, Language, RoutineBlock, RoutineVerdict } from '../types';

interface RoutinePlannerSectionProps {
  guidance: GeminiGuidancePlan | null;
  language: Language;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getVerdictStyle(verdict: RoutineVerdict, language: Language) {
  switch (verdict) {
    case 'Safe':
      return {
        label: language === 'hi' ? 'सुरक्षित' : 'Safe',
        textClass: 'text-emerald-800',
        surfaceClass: 'bg-emerald-50/70 border-emerald-200',
        Icon: ShieldCheck,
      };
    case 'Avoid Outdoors':
      return {
        label: language === 'hi' ? 'बाहर न जाएं' : 'Avoid Outdoors',
        textClass: 'text-rose-800',
        surfaceClass: 'bg-rose-50/70 border-rose-200',
        Icon: ShieldAlert,
      };
    default:
      return {
        label: language === 'hi' ? 'सावधानी बरतें' : 'Caution',
        textClass: 'text-amber-900',
        surfaceClass: 'bg-amber-50/70 border-amber-200',
        Icon: AlertTriangle,
      };
  }
}

export function RoutinePlannerSection({
  guidance,
  language,
  isLoading,
  error,
  onRetry,
}: RoutinePlannerSectionProps) {
  const copy = UI_COPY[language];

  const blocks: Array<{
    key: 'morning' | 'afternoon' | 'evening';
    title: string;
    hours: string;
    Icon: typeof Sunrise;
    data?: RoutineBlock;
  }> = [
    {
      key: 'morning',
      title: language === 'hi' ? 'सुबह' : 'Morning',
      hours: '6:00 AM – 11:00 AM IST',
      Icon: Sunrise,
      data: guidance?.routine?.morning,
    },
    {
      key: 'afternoon',
      title: language === 'hi' ? 'दोपहर' : 'Afternoon',
      hours: '12:00 PM – 4:00 PM IST',
      Icon: Sun,
      data: guidance?.routine?.afternoon,
    },
    {
      key: 'evening',
      title: language === 'hi' ? 'शाम और रात' : 'Evening & Night',
      hours: '5:00 PM – 11:00 PM IST',
      Icon: Moon,
      data: guidance?.routine?.evening,
    },
  ];

  return (
    <section id="routine" className="space-y-4" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-800">
            {language === 'hi' ? 'स्तंभ 01 · दैनिक योजना' : '01. Daily Routine'}
          </p>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-950">
            {copy.pillar1Title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{copy.pillar1Subtitle}</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-red-800">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.retry}</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            {blocks.map(({ key, title, hours, Icon, data }) => {
              if (isLoading || !data) {
                return (
                  <div key={key} className="p-6 space-y-4 animate-pulse" aria-busy="true">
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                      <div className="h-4 w-20 rounded bg-slate-100" />
                    </div>
                    <div className="h-4 w-full rounded bg-slate-200" />
                    <div className="h-4 w-5/6 rounded bg-slate-200" />
                    <div className="pt-4 border-t border-slate-100 space-y-2">
                      <div className="h-3.5 w-full rounded bg-slate-100" />
                      <div className="h-3.5 w-4/5 rounded bg-slate-100" />
                    </div>
                  </div>
                );
              }

              const verdict = getVerdictStyle(data.verdict, language);
              const VerdictIcon = verdict.Icon;

              return (
                <article key={key} className="p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    {/* Header Row: Time Block & Verdict (Icon + Text + Color) */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 text-slate-900">
                          <Icon className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                          <h3 className="text-base font-semibold">{title}</h3>
                        </div>
                        <p className="text-xs font-mono tabular-nums text-slate-500">{hours}</p>
                      </div>

                      <div
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${verdict.surfaceClass} ${verdict.textClass}`}
                      >
                        <VerdictIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{verdict.label}</span>
                      </div>
                    </div>

                    {/* Recommended Action */}
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-slate-500">
                        {language === 'hi' ? 'सुझाई गई कार्रवाई' : 'Recommended Action'}
                      </p>
                      <p className="text-sm leading-relaxed text-slate-900">{data.action}</p>
                    </div>

                    {/* Why This Matters */}
                    <div className="pt-3.5 border-t border-slate-100 space-y-1">
                      <p className="text-xs font-medium text-slate-500">
                        {language === 'hi' ? 'यह क्यों मायने रखता है (सीधा प्रभाव)' : 'Why This Matters (Direct Impact)'}
                      </p>
                      <p className="text-sm leading-relaxed text-slate-600">{data.whyItMatters}</p>
                    </div>
                  </div>

                  {/* Clean Unboxed Tailored-For Metadata */}
                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                    <span>{language === 'hi' ? 'किसके लिए:' : 'Tailored for:'}</span>
                    <span className="font-medium text-slate-800">{data.tailoredFor}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
