import { CheckSquare, RefreshCw, ShieldCheck, Square } from 'lucide-react';
import { INDOOR_AUDIT_ITEMS, UI_COPY } from '../lib/presets';
import type { GeminiGuidancePlan, HouseholdProfile, Language } from '../types';

interface IndoorCoachSectionProps {
  guidance: GeminiGuidancePlan | null;
  profile: HouseholdProfile;
  language: Language;
  checkedAuditIds: string[];
  onToggleAuditItem: (id: string) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function IndoorCoachSection({
  guidance,
  profile,
  language,
  checkedAuditIds,
  onToggleAuditItem,
  isLoading,
  error,
  onRetry,
}: IndoorCoachSectionProps) {
  const copy = UI_COPY[language];

  const totalWeight = INDOOR_AUDIT_ITEMS.reduce((sum, item) => sum + item.weight, 0);
  const earnedWeight = INDOOR_AUDIT_ITEMS.reduce(
    (sum, item) => (checkedAuditIds.includes(item.id) ? sum + item.weight : sum),
    0,
  );
  const readinessScore = Math.round((earnedWeight / totalWeight) * 100);

  const readinessStatus =
    readinessScore >= 80
      ? {
          labelEn: 'Strong Indoor Shield',
          labelHi: 'मज़बूत इनडोर सुरक्षा',
          barClass: 'bg-emerald-600',
          textClass: 'text-emerald-800',
        }
      : readinessScore >= 45
        ? {
            labelEn: 'Moderate Protection',
            labelHi: 'मध्यम सुरक्षा',
            barClass: 'bg-amber-600',
            textClass: 'text-amber-800',
          }
        : {
            labelEn: 'High Indoor Exposure Risk',
            labelHi: 'उच्च इनडोर जोखिम',
            barClass: 'bg-rose-600',
            textClass: 'text-rose-800',
          };

  const tierLabel = (tier: string) => {
    if (language === 'hi') {
      if (tier === 'Free') return 'निःशुल्क';
      if (tier === 'Low-Cost') return 'कम लागत';
      if (tier === 'Purifier-Owner') return 'प्यूरीफायर गाइड';
    }
    return tier;
  };

  return (
    <section id="indoor" className="space-y-4" aria-live="polite">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-800">
            {language === 'hi' ? 'स्तंभ 02 · इनडोर वायु गुणवत्ता' : '02. Indoor Air Quality Coach'}
          </p>
          <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-950">
            {copy.pillar2Title}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{copy.pillar2Subtitle}</p>
        </div>

        <p className="text-xs text-slate-500">
          {language === 'hi' ? 'मोड:' : 'Mode:'}{' '}
          <strong className="font-semibold text-slate-900">
            {profile.hasPurifier
              ? language === 'hi'
                ? 'HEPA प्यूरीफायर अनुकूलन'
                : 'HEPA Purifier Optimization'
              : language === 'hi'
                ? 'बिना प्यूरीफायर बजट व DIY उपाय'
                : 'Zero-Purifier Budget & DIY Hacks'}
          </strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Tailored Gemini Indoor Hacks */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {profile.hasPurifier
                ? language === 'hi'
                  ? 'प्यूरीफायर संचालन और कमरे की सीलिंग योजना'
                  : 'Purifier Schedule & Room Sealing Playbook'
                : language === 'hi'
                  ? 'कम लागत व व्यावहारिक भारतीय घरेलू उपाय'
                  : 'Practical Zero-Purifier Indian Home Hacks'}
            </h3>
            <span className="text-xs text-slate-500">
              {language === 'hi' ? 'आपकी रसोई व घर के अनुसार' : 'Adapted to your home setup'}
            </span>
          </div>

          {error ? (
            <div className="p-6 flex flex-wrap items-center justify-between gap-4">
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
          ) : isLoading || !guidance ? (
            <div className="divide-y divide-slate-100 animate-pulse" aria-busy="true">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="p-6 space-y-2.5">
                  <div className="h-4 w-56 rounded bg-slate-200" />
                  <div className="h-3.5 w-full rounded bg-slate-100" />
                  <div className="h-3.5 w-4/5 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {guidance.indoorHacks.map((hack, idx) => (
                <article key={`${hack.title}-${idx}`} className="p-6 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      <span className="font-mono text-slate-400 mr-2">0{idx + 1}.</span>
                      {hack.title}
                    </h4>
                    <span className="text-xs font-medium text-teal-800">
                      {tierLabel(hack.costTier)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">{hack.steps}</p>
                  <p className="text-xs text-slate-500 pt-1">
                    <strong className="font-medium text-slate-700">
                      {language === 'hi' ? 'प्रत्यक्ष प्रभाव:' : 'Direct impact:'}
                    </strong>{' '}
                    {hack.directImpact}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right 5 Columns: Interactive Indoor Quick-Audit Checklist & Live Readiness Score */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{copy.readinessTitle}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {language === 'hi'
                      ? 'अपने घर की वर्तमान स्थिति पर टिक करें'
                      : 'Check off steps active in your home today'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-950">
                    {readinessScore}%
                  </span>
                </div>
              </div>

              {/* Clean Progress Bar + Non-Color-Only Status Label */}
              <div className="space-y-1.5">
                <div
                  className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={readinessScore}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={copy.readinessTitle}
                >
                  <div
                    className={`h-full transition-all duration-300 ${readinessStatus.barClass}`}
                    style={{ width: `${readinessScore}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className={`inline-flex items-center gap-1.5 font-medium ${readinessStatus.textClass}`}>
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {language === 'hi' ? readinessStatus.labelHi : readinessStatus.labelEn}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {checkedAuditIds.length} / {INDOOR_AUDIT_ITEMS.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Checklist Rows */}
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {INDOOR_AUDIT_ITEMS.map((item) => {
                const isChecked = checkedAuditIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => onToggleAuditItem(item.id)}
                    className="w-full py-3.5 text-left flex items-start gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    {isChecked ? (
                      <CheckSquare
                        className="h-4.5 w-4.5 text-teal-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="h-4.5 w-4.5 text-slate-300 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-xs font-medium ${
                            isChecked ? 'text-slate-900' : 'text-slate-700'
                          }`}
                        >
                          {language === 'hi' ? item.labelHi : item.labelEn}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                          +{item.weight}%
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-500">
                        {language === 'hi' ? item.detailHi : item.detailEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            {language === 'hi'
              ? 'नोट: इनडोर पौधे आराम और हल्के VOC के लिए अच्छे हैं, लेकिन गंभीर स्मॉग (AQI > 250) में वे HEPA फ़िल्ट्रेशन या वेट मॉपिंग का विकल्प नहीं हैं।'
              : 'Honest note on indoor plants: helpful for comfort and trace VOCs, but they cannot replace HEPA filtration or source control during severe smog.'}
          </p>
        </div>
      </div>
    </section>
  );
}
