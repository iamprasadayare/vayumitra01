import { useState } from 'react';
import { CPCB_BAND_META } from '../lib/cpcbAqi';
import type { HourlyPoint, Language, TimeWindowSummary } from '../types';

interface HourlyTrendChartProps {
  hourly24h: HourlyPoint[];
  cleanestWindow: TimeWindowSummary | null;
  peakSmogWindow: TimeWindowSummary | null;
  language: Language;
}

export function HourlyTrendChart({
  hourly24h,
  cleanestWindow,
  peakSmogWindow,
  language,
}: HourlyTrendChartProps) {
  const [metric, setMetric] = useState<'naqi' | 'pm25'>('naqi');
  const [activeIndex, setActiveIndex] = useState<number>(0);

  if (!hourly24h.length) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        {language === 'hi'
          ? 'अगले 24 घंटों का प्रति घंटा डेटा उपलब्ध नहीं है।'
          : 'Hourly 24-hour forecast data is unavailable for this coordinate.'}
      </div>
    );
  }

  const width = 760;
  const height = 220;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const values = hourly24h.map((h) => (metric === 'naqi' ? h.cpcbNaqi : h.pm2_5 ?? 0));
  const rawMax = Math.max(...values, metric === 'naqi' ? 120 : 65);
  const yMax =
    metric === 'naqi'
      ? Math.min(500, Math.ceil(rawMax / 50) * 50 + 25)
      : Math.ceil(rawMax / 25) * 25 + 15;

  const xFor = (idx: number) =>
    hourly24h.length <= 1
      ? padLeft
      : padLeft + (idx / (hourly24h.length - 1)) * innerW;
  const yFor = (val: number) => padTop + innerH - (Math.max(0, val) / yMax) * innerH;

  const linePath = values
    .map((v, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(v).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${xFor(values.length - 1).toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const selected = hourly24h[Math.min(activeIndex, hourly24h.length - 1)];
  const selectedBand = CPCB_BAND_META[selected.band];

  const yTicks = [0, Math.round(yMax * 0.33), Math.round(yMax * 0.66), Math.round(yMax)];

  const windowBox = (win: TimeWindowSummary | null) => {
    if (!win) return null;
    const x1 = xFor(Math.max(0, win.startIndex));
    const x2 = xFor(Math.min(hourly24h.length - 1, win.endIndex));
    return { x: Math.min(x1, x2) - 6, w: Math.max(18, Math.abs(x2 - x1) + 12) };
  };

  const cleanBox = windowBox(cleanestWindow);
  const peakBox = windowBox(peakSmogWindow);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500/25 border border-emerald-600" aria-hidden="true" />
            <span>{language === 'hi' ? 'सबसे स्वच्छ 2 घंटे' : 'Cleanest 2-hr window'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500/20 border border-rose-600" aria-hidden="true" />
            <span>{language === 'hi' ? 'पीक स्मॉग 2 घंटे' : 'Peak smog window'}</span>
          </span>
        </div>

        <div
          className="inline-flex items-center rounded-lg bg-slate-100 p-0.5"
          role="group"
          aria-label="Chart metric"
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

      {/* Selected Hour Inspector Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 py-2.5 text-xs"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700">
          <span className="font-semibold text-slate-900 font-mono tabular-nums">
            {selected.hourLabel} IST
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className={`font-semibold ${selectedBand.scoreColor}`}>
            {language === 'hi' ? selectedBand.labelHi : selectedBand.labelEn}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-800">
            NAQI {selected.cpcbNaqi}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-600">
            PM2.5 {selected.pm2_5 ?? '—'} µg/m³
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-600">
            PM10 {selected.pm10 ?? '—'} µg/m³
          </span>
        </div>
        <span className="text-slate-400">
          {language === 'hi' ? 'किसी भी घंटे पर क्लिक/होवर करें' : 'Hover or focus any hour'}
        </span>
      </div>

      {/* Responsive SVG Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label={
            language === 'hi'
              ? 'अगले 24 घंटों का वायु गुणवत्ता पूर्वानुमान चार्ट'
              : 'Next 24 hours air quality forecast chart'
          }
        >
          <defs>
            <linearGradient id="vayuAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Reference Line for CPCB Poor Threshold (NAQI 200) or PM2.5 60 µg/m³ */}
          {metric === 'naqi' && yMax >= 200 && (
            <g>
              <line
                x1={padLeft}
                y1={yFor(200)}
                x2={width - padRight}
                y2={yFor(200)}
                stroke="#c2410c"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.55"
              />
              <text
                x={width - padRight - 2}
                y={yFor(200) - 5}
                textAnchor="end"
                className="fill-orange-700 text-[9.5px] font-medium"
              >
                {language === 'hi' ? 'खराब सीमा (200)' : 'Poor threshold (200)'}
              </text>
            </g>
          )}

          {/* Cleanest Window Highlight */}
          {cleanBox && (
            <rect
              x={cleanBox.x}
              y={padTop}
              width={cleanBox.w}
              height={innerH}
              rx={4}
              fill="#10b981"
              fillOpacity={0.14}
              stroke="#059669"
              strokeOpacity={0.45}
              strokeWidth={1}
            />
          )}

          {/* Peak Smog Window Highlight */}
          {peakBox && (
            <rect
              x={peakBox.x}
              y={padTop}
              width={peakBox.w}
              height={innerH}
              rx={4}
              fill="#e11d48"
              fillOpacity={0.12}
              stroke="#be123c"
              strokeOpacity={0.45}
              strokeWidth={1}
            />
          )}

          {/* Area & Trend Line */}
          <path d={areaPath} fill="url(#vayuAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Interactive Hour Nodes */}
          {hourly24h.map((pt, idx) => {
            const cx = xFor(idx);
            const cy = yFor(values[idx]);
            const isSelected = idx === activeIndex;
            const bandHex = CPCB_BAND_META[pt.band].barHex;
            const showTick = idx % 3 === 0 || idx === hourly24h.length - 1;

            return (
              <g key={pt.timeIso}>
                {isSelected && (
                  <line
                    x1={cx}
                    y1={padTop}
                    x2={cx}
                    y2={padTop + innerH}
                    stroke="#0f766e"
                    strokeWidth="1.2"
                    strokeDasharray="2 2"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 5.5 : 3}
                  fill={isSelected ? bandHex : '#ffffff'}
                  stroke={bandHex}
                  strokeWidth={isSelected ? 2.5 : 1.75}
                />
                {/* Accessible Hit Target */}
                <rect
                  x={cx - innerW / Math.max(24, hourly24h.length) / 2}
                  y={padTop}
                  width={innerW / Math.max(12, hourly24h.length - 1)}
                  height={innerH + 22}
                  fill="transparent"
                  className="cursor-pointer focus:outline-none"
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.hourLabel} IST: CPCB NAQI ${pt.cpcbNaqi}, PM2.5 ${pt.pm2_5 ?? 0} µg/m³`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' && idx < hourly24h.length - 1) {
                      setActiveIndex(idx + 1);
                    } else if (e.key === 'ArrowLeft' && idx > 0) {
                      setActiveIndex(idx - 1);
                    }
                  }}
                />
                {showTick && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    {pt.hourLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
