import { useState } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CPCB_BAND_META, getCpcbBand } from '../lib/cpcbAqi';
import type { DailyHistoryPoint, Language } from '../types';

interface WeeklyAqiTrendChartProps {
  weeklyHistory7d: DailyHistoryPoint[];
  language: Language;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyHistoryPoint }>;
  language: Language;
}

function WeeklyTooltip({ active, payload, language }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const bandMeta = CPCB_BAND_META[point.band];

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-md text-xs space-y-1.5 min-w-[190px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-semibold text-slate-900">{point.fullDateLabel}</span>
        <span className={`font-semibold ${bandMeta.scoreColor}`}>
          {language === 'hi' ? bandMeta.labelHi : bandMeta.labelEn}
        </span>
      </div>
      <div className="space-y-1 font-mono tabular-nums text-slate-700">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-500">
            {language === 'hi' ? 'दैनिक औसत NAQI' : 'Daily Avg NAQI'}
          </span>
          <span className="font-semibold text-slate-900">{point.avgCpcbNaqi}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-500">
            {language === 'hi' ? 'दैनिक पीक NAQI' : 'Daily Peak NAQI'}
          </span>
          <span className="font-semibold text-amber-800">{point.peakCpcbNaqi}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-500">
            {language === 'hi' ? 'औसत PM2.5' : 'Avg PM2.5'}
          </span>
          <span>{point.avgPm25 !== null ? `${point.avgPm25} µg/m³` : '—'}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-500">
            {language === 'hi' ? 'औसत US AQI' : 'Avg US AQI'}
          </span>
          <span>{point.avgUsAqi ?? '—'}</span>
        </div>
      </div>
    </div>
  );
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: DailyHistoryPoint;
}

function BandColoredDot({ cx, cy, payload }: CustomDotProps) {
  if (typeof cx !== 'number' || typeof cy !== 'number' || !payload) return null;
  const strokeHex = CPCB_BAND_META[payload.band].barHex;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={4.5}
      fill="#ffffff"
      stroke={strokeHex}
      strokeWidth={2.5}
    />
  );
}

export function WeeklyAqiTrendChart({
  weeklyHistory7d,
  language,
}: WeeklyAqiTrendChartProps) {
  const [metric, setMetric] = useState<'naqi' | 'pm25'>('naqi');

  if (weeklyHistory7d.length < 2) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        {language === 'hi'
          ? 'पिछले 7 दिनों का ऐतिहासिक वायु गुणवत्ता डेटा उपलब्ध नहीं है।'
          : 'Last 7 days historical air quality data is unavailable for this location.'}
      </div>
    );
  }

  const weekAvgNaqi = Math.round(
    weeklyHistory7d.reduce((sum, d) => sum + d.avgCpcbNaqi, 0) / weeklyHistory7d.length,
  );
  const weekAvgBand = CPCB_BAND_META[getCpcbBand(weekAvgNaqi)];
  const cleanestDay = weeklyHistory7d.reduce((best, cur) =>
    cur.avgCpcbNaqi < best.avgCpcbNaqi ? cur : best,
  );
  const worstDay = weeklyHistory7d.reduce((worst, cur) =>
    cur.avgCpcbNaqi > worst.avgCpcbNaqi ? cur : worst,
  );

  const firstDay = weeklyHistory7d[0];
  const latestDay = weeklyHistory7d[weeklyHistory7d.length - 1];
  const deltaNaqi = latestDay.avgCpcbNaqi - firstDay.avgCpcbNaqi;

  const trend =
    deltaNaqi <= -15
      ? {
          label: language === 'hi' ? 'सुधार हो रहा है' : 'Improving',
          textClass: 'text-emerald-800',
          Icon: TrendingDown,
        }
      : deltaNaqi >= 15
        ? {
            label: language === 'hi' ? 'प्रदूषण बढ़ा है' : 'Worsening',
            textClass: 'text-rose-800',
            Icon: TrendingUp,
          }
        : {
            label: language === 'hi' ? 'स्थिर स्तर' : 'Steady',
            textClass: 'text-slate-700',
            Icon: Minus,
          };
  const TrendIcon = trend.Icon;

  const maxDataVal =
    metric === 'naqi'
      ? Math.max(...weeklyHistory7d.map((d) => d.peakCpcbNaqi), 120)
      : Math.max(...weeklyHistory7d.map((d) => d.avgPm25 ?? 0), 65);
  const yDomainMax =
    metric === 'naqi'
      ? Math.min(500, Math.ceil(maxDataVal / 50) * 50 + 25)
      : Math.ceil(maxDataVal / 25) * 25 + 15;

  return (
    <div className="space-y-5">
      {/* Header + Metric Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {language === 'hi'
              ? 'पिछले 7 दिनों का वायु गुणवत्ता रुझान'
              : 'Last 7 Days Air Quality Evolution'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {language === 'hi'
              ? 'Open-Meteo ऐतिहासिक प्रति घंटा डेटा से दैनिक औसत और पीक CPCB NAQI'
              : 'Daily average and peak CPCB NAQI computed from live Open-Meteo 7-day history'}
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 shrink-0"
          role="group"
          aria-label="Weekly chart metric"
        >
          <button
            type="button"
            onClick={() => setMetric('naqi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metric === 'naqi'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            CPCB NAQI
          </button>
          <button
            type="button"
            onClick={() => setMetric('pm25')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metric === 'pm25'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PM2.5 (µg/m³)
          </button>
        </div>
      </div>

      {/* Weekly Summary Strip (Clean Unboxed Metrics with Dividers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-slate-100 border-y border-slate-100">
        <div className="py-3 pr-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'साप्ताहिक रुझान' : '7-Day Trajectory'}
          </p>
          <div className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${trend.textClass}`}>
            <TrendIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{trend.label}</span>
            <span className="font-mono tabular-nums text-xs font-medium opacity-80">
              ({deltaNaqi > 0 ? `+${deltaNaqi}` : deltaNaqi})
            </span>
          </div>
        </div>

        <div className="py-3 sm:px-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? '7-दिवसीय औसत NAQI' : '7-Day Avg NAQI'}
          </p>
          <p className="mt-1 text-sm font-semibold font-mono tabular-nums text-slate-900">
            {weekAvgNaqi}{' '}
            <span className="font-sans text-xs font-normal text-slate-500">
              · {language === 'hi' ? weekAvgBand.labelHi : weekAvgBand.labelEn}
            </span>
          </p>
        </div>

        <div className="py-3 pr-4 lg:px-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'सप्ताह का सबसे स्वच्छ दिन' : 'Cleanest Day'}
          </p>
          <p className="mt-1 text-sm font-semibold text-emerald-800 font-mono tabular-nums">
            {cleanestDay.fullDateLabel}{' '}
            <span className="text-xs font-normal text-slate-500">
              (NAQI {cleanestDay.avgCpcbNaqi})
            </span>
          </p>
        </div>

        <div className="py-3 sm:pl-4">
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'सप्ताह का सबसे प्रदूषित दिन' : 'Worst Day'}
          </p>
          <p className="mt-1 text-sm font-semibold text-rose-800 font-mono tabular-nums">
            {worstDay.fullDateLabel}{' '}
            <span className="text-xs font-normal text-slate-500">
              (NAQI {worstDay.avgCpcbNaqi})
            </span>
          </p>
        </div>
      </div>

      {/* Legend Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
        {metric === 'naqi' ? (
          <>
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-4 bg-teal-700 inline-block" aria-hidden="true" />
              <span>{language === 'hi' ? 'दैनिक औसत CPCB NAQI' : 'Daily Avg CPCB NAQI'}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="h-0 w-4 border-t-2 border-dashed border-amber-700 inline-block"
                aria-hidden="true"
              />
              <span>{language === 'hi' ? 'दैनिक पीक CPCB NAQI' : 'Daily Peak CPCB NAQI'}</span>
            </span>
          </>
        ) : (
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-4 bg-teal-700 inline-block" aria-hidden="true" />
            <span>{language === 'hi' ? 'दैनिक औसत PM2.5 (µg/m³)' : 'Daily Avg PM2.5 (µg/m³)'}</span>
          </span>
        )}
      </div>

      {/* Recharts Responsive Line Chart */}
      <div className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={weeklyHistory7d}
            margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="dayLabel"
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
              dy={6}
            />
            <YAxis
              domain={[0, yDomainMax]}
              tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<WeeklyTooltip language={language} />}
              cursor={{ stroke: '#0f766e', strokeWidth: 1, strokeDasharray: '3 3' }}
            />

            {metric === 'naqi' && yDomainMax >= 200 && (
              <ReferenceLine
                y={200}
                stroke="#c2410c"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
                label={{
                  value: language === 'hi' ? 'खराब सीमा (200)' : 'Poor (200)',
                  position: 'insideTopRight',
                  fill: '#c2410c',
                  fontSize: 10,
                }}
              />
            )}

            {metric === 'naqi' ? (
              <>
                <Line
                  type="monotone"
                  dataKey="peakCpcbNaqi"
                  name={language === 'hi' ? 'दैनिक पीक NAQI' : 'Daily Peak NAQI'}
                  stroke="#b45309"
                  strokeWidth={1.75}
                  strokeDasharray="5 4"
                  dot={{ r: 3, fill: '#fffbeb', stroke: '#b45309', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#b45309', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="avgCpcbNaqi"
                  name={language === 'hi' ? 'दैनिक औसत NAQI' : 'Daily Avg NAQI'}
                  stroke="#0f766e"
                  strokeWidth={2.5}
                  dot={<BandColoredDot />}
                  activeDot={{ r: 6, fill: '#0f766e', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </>
            ) : (
              <Line
                type="monotone"
                dataKey="avgPm25"
                name={language === 'hi' ? 'दैनिक औसत PM2.5' : 'Daily Avg PM2.5'}
                stroke="#0f766e"
                strokeWidth={2.5}
                dot={<BandColoredDot />}
                activeDot={{ r: 6, fill: '#0f766e', stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
