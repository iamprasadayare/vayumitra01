import type {
  CityLocation,
  CpcbBandKey,
  DailyHistoryPoint,
  HourlyPoint,
  LiveAqiSnapshot,
  PollutantSubIndex,
  TimeWindowSummary,
} from '../types';

interface Breakpoint {
  bpLo: number;
  bpHi: number;
  iLo: number;
  iHi: number;
}

// Official CPCB National Air Quality Index (NAQI) linear interpolation breakpoints
const CPCB_BREAKPOINTS: Record<'PM2.5' | 'PM10' | 'NO2' | 'O3' | 'CO' | 'SO2', Breakpoint[]> = {
  'PM2.5': [
    { bpLo: 0, bpHi: 30, iLo: 0, iHi: 50 },
    { bpLo: 30, bpHi: 60, iLo: 51, iHi: 100 },
    { bpLo: 60, bpHi: 90, iLo: 101, iHi: 200 },
    { bpLo: 90, bpHi: 120, iLo: 201, iHi: 300 },
    { bpLo: 120, bpHi: 250, iLo: 301, iHi: 400 },
    { bpLo: 250, bpHi: 380, iLo: 401, iHi: 500 },
  ],
  PM10: [
    { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
    { bpLo: 50, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 100, bpHi: 250, iLo: 101, iHi: 200 },
    { bpLo: 250, bpHi: 350, iLo: 201, iHi: 300 },
    { bpLo: 350, bpHi: 430, iLo: 301, iHi: 400 },
    { bpLo: 430, bpHi: 550, iLo: 401, iHi: 500 },
  ],
  NO2: [
    { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
    { bpLo: 40, bpHi: 80, iLo: 51, iHi: 100 },
    { bpLo: 80, bpHi: 180, iLo: 101, iHi: 200 },
    { bpLo: 180, bpHi: 280, iLo: 201, iHi: 300 },
    { bpLo: 280, bpHi: 400, iLo: 301, iHi: 400 },
    { bpLo: 400, bpHi: 520, iLo: 401, iHi: 500 },
  ],
  O3: [
    { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
    { bpLo: 50, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 100, bpHi: 168, iLo: 101, iHi: 200 },
    { bpLo: 168, bpHi: 208, iLo: 201, iHi: 300 },
    { bpLo: 208, bpHi: 748, iLo: 301, iHi: 400 },
    { bpLo: 748, bpHi: 1000, iLo: 401, iHi: 500 },
  ],
  // CO is in mg/m³ (Open-Meteo returns µg/m³, divided by 1000 before lookup)
  CO: [
    { bpLo: 0, bpHi: 1.0, iLo: 0, iHi: 50 },
    { bpLo: 1.0, bpHi: 2.0, iLo: 51, iHi: 100 },
    { bpLo: 2.0, bpHi: 10.0, iLo: 101, iHi: 200 },
    { bpLo: 10.0, bpHi: 17.0, iLo: 201, iHi: 300 },
    { bpLo: 17.0, bpHi: 34.0, iLo: 301, iHi: 400 },
    { bpLo: 34.0, bpHi: 46.0, iLo: 401, iHi: 500 },
  ],
  SO2: [
    { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
    { bpLo: 40, bpHi: 80, iLo: 51, iHi: 100 },
    { bpLo: 80, bpHi: 380, iLo: 101, iHi: 200 },
    { bpLo: 380, bpHi: 800, iLo: 201, iHi: 300 },
    { bpLo: 800, bpHi: 1600, iLo: 301, iHi: 400 },
    { bpLo: 1600, bpHi: 2100, iLo: 401, iHi: 500 },
  ],
};

export interface CpcbBandMeta {
  key: CpcbBandKey;
  labelEn: string;
  labelHi: string;
  range: string;
  healthNoteEn: string;
  healthNoteHi: string;
  // WCAG AA accessible color tokens
  bannerBg: string;
  bannerBorder: string;
  accentText: string;
  scoreColor: string;
  barHex: string;
  surfaceTint: string;
}

export const CPCB_BAND_META: Record<CpcbBandKey, CpcbBandMeta> = {
  good: {
    key: 'good',
    labelEn: 'Good',
    labelHi: 'अच्छा',
    range: '0–50',
    healthNoteEn: 'Minimal impact — safe for outdoor activity and natural cross-ventilation.',
    healthNoteHi: 'न्यूनतम प्रभाव — बाहरी गतिविधियों और खिड़कियाँ खोलने के लिए सुरक्षित।',
    bannerBg: 'bg-emerald-50/80',
    bannerBorder: 'border-emerald-200',
    accentText: 'text-emerald-900',
    scoreColor: 'text-emerald-800',
    barHex: '#15803d',
    surfaceTint: '#ecfdf5',
  },
  satisfactory: {
    key: 'satisfactory',
    labelEn: 'Satisfactory',
    labelHi: 'संतोषजनक',
    range: '51–100',
    healthNoteEn: 'Minor breathing discomfort possible for very sensitive individuals.',
    healthNoteHi: 'अत्यधिक संवेदनशील लोगों को हल्की सांस की असुविधा हो सकती है।',
    bannerBg: 'bg-teal-50/80',
    bannerBorder: 'border-teal-200',
    accentText: 'text-teal-900',
    scoreColor: 'text-teal-800',
    barHex: '#0f766e',
    surfaceTint: '#f0fdfa',
  },
  moderate: {
    key: 'moderate',
    labelEn: 'Moderate',
    labelHi: 'मध्यम',
    range: '101–200',
    healthNoteEn: 'Breathing discomfort for people with asthma, children, and older adults.',
    healthNoteHi: 'अस्थमा, बच्चों और बुजुर्गों को सांस लेने में असुविधा हो सकती है।',
    bannerBg: 'bg-amber-50/85',
    bannerBorder: 'border-amber-200',
    accentText: 'text-amber-950',
    scoreColor: 'text-amber-800',
    barHex: '#b45309',
    surfaceTint: '#fffbeb',
  },
  poor: {
    key: 'poor',
    labelEn: 'Poor',
    labelHi: 'खराब',
    range: '201–300',
    healthNoteEn: 'Prolonged exposure causes breathing discomfort; N95 recommended outdoors.',
    healthNoteHi: 'लंबे समय तक बाहर रहने से सांस में तकलीफ; बाहर N95 मास्क पहनें।',
    bannerBg: 'bg-orange-50/85',
    bannerBorder: 'border-orange-200',
    accentText: 'text-orange-950',
    scoreColor: 'text-orange-800',
    barHex: '#c2410c',
    surfaceTint: '#fff7ed',
  },
  very_poor: {
    key: 'very_poor',
    labelEn: 'Very Poor',
    labelHi: 'बहुत खराब',
    range: '301–400',
    healthNoteEn: 'Respiratory illness risk on prolonged exposure; keep children & seniors indoors.',
    healthNoteHi: 'लंबे संपर्क से श्वसन रोग का खतरा; बच्चों और बुजुर्गों को घर के अंदर रखें।',
    bannerBg: 'bg-red-50/85',
    bannerBorder: 'border-red-200',
    accentText: 'text-red-950',
    scoreColor: 'text-red-800',
    barHex: '#b91c1c',
    surfaceTint: '#fef2f2',
  },
  severe: {
    key: 'severe',
    labelEn: 'Severe',
    labelHi: 'गंभीर',
    range: '401–500',
    healthNoteEn: 'Health emergency for healthy people and serious impact on vulnerable groups.',
    healthNoteHi: 'स्वस्थ लोगों पर भी गंभीर प्रभाव; बाहर निकलने से पूरी तरह बचें।',
    bannerBg: 'bg-rose-100/80',
    bannerBorder: 'border-rose-300',
    accentText: 'text-rose-950',
    scoreColor: 'text-rose-900',
    barHex: '#881337',
    surfaceTint: '#ffe4e6',
  },
};

export function computeSubIndex(
  pollutant: 'PM2.5' | 'PM10' | 'NO2' | 'O3' | 'CO' | 'SO2',
  concentration: number | null | undefined,
): number | null {
  if (concentration === null || concentration === undefined || Number.isNaN(concentration)) {
    return null;
  }
  const c = Math.max(0, concentration);
  const table = CPCB_BREAKPOINTS[pollutant];
  for (const row of table) {
    if (c <= row.bpHi) {
      const value = ((row.iHi - row.iLo) / (row.bpHi - row.bpLo)) * (c - row.bpLo) + row.iLo;
      return Math.min(500, Math.max(0, Math.round(value)));
    }
  }
  // Above upper breakpoint: extrapolate gently, capped at 500 per CPCB scale
  const last = table[table.length - 1];
  const extrapolated =
    ((last.iHi - last.iLo) / (last.bpHi - last.bpLo)) * (c - last.bpLo) + last.iLo;
  return Math.min(500, Math.round(extrapolated));
}

export function getCpcbBand(naqi: number): CpcbBandKey {
  if (naqi <= 50) return 'good';
  if (naqi <= 100) return 'satisfactory';
  if (naqi <= 200) return 'moderate';
  if (naqi <= 300) return 'poor';
  if (naqi <= 400) return 'very_poor';
  return 'severe';
}

export function formatIstHour(isoLocal: string): string {
  // Open-Meteo with timezone=Asia/Kolkata returns strings like "2026-11-29T18:00"
  const match = isoLocal.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoLocal;
  const hour24 = parseInt(match[1], 10);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12} ${period}`;
}

export function formatIstWindowRange(startIso: string, endIso: string): string {
  const startLabel = formatIstHour(startIso);
  // Add 1 hour to endIso to express a full 2-hour block [start, start+2h]
  const match = endIso.match(/T(\d{2}):(\d{2})/);
  if (!match) return `${startLabel} – ${formatIstHour(endIso)} IST`;
  const endHour24 = (parseInt(match[1], 10) + 1) % 24;
  const period = endHour24 >= 12 ? 'PM' : 'AM';
  const hour12 = endHour24 % 12 === 0 ? 12 : endHour24 % 12;
  return `${startLabel} – ${hour12} ${period} IST`;
}

export function formatCurrentIstTimestamp(isoLocal?: string): string {
  if (isoLocal) {
    const match = isoLocal.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (match) {
      const [, y, m, d, hh, mm] = match;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthLabel = months[Math.max(0, Math.min(11, parseInt(m, 10) - 1))];
      const h24 = parseInt(hh, 10);
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${parseInt(d, 10)} ${monthLabel} ${y}, ${h12}:${mm} ${period} IST`;
    }
  }
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date()) + ' IST';
}

function formatShortDayLabels(dateIso: string): { dayLabel: string; fullDateLabel: string } {
  const match = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return { dayLabel: dateIso, fullDateLabel: dateIso };
  const year = parseInt(match[1], 10);
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  const dt = new Date(Date.UTC(year, monthIdx, day));
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const weekday = weekdays[dt.getUTCDay()];
  const monthLabel = months[Math.max(0, Math.min(11, monthIdx))];
  return {
    dayLabel: `${weekday} ${day}`,
    fullDateLabel: `${day} ${monthLabel}`,
  };
}

export interface OpenMeteoAirQualityRaw {
  current?: {
    time?: string;
    us_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    dust?: number | null;
    uv_index?: number | null;
  };
  hourly?: {
    time?: string[];
    us_aqi?: (number | null)[];
    pm2_5?: (number | null)[];
    pm10?: (number | null)[];
  };
}

export function buildLiveAqiSnapshot(
  location: CityLocation,
  raw: OpenMeteoAirQualityRaw,
): LiveAqiSnapshot {
  const cur = raw.current ?? {};
  const pm25 = typeof cur.pm2_5 === 'number' ? cur.pm2_5 : null;
  const pm10 = typeof cur.pm10 === 'number' ? cur.pm10 : null;
  const no2 = typeof cur.nitrogen_dioxide === 'number' ? cur.nitrogen_dioxide : null;
  const so2 = typeof cur.sulphur_dioxide === 'number' ? cur.sulphur_dioxide : null;
  const o3 = typeof cur.ozone === 'number' ? cur.ozone : null;
  const coMgM3 =
    typeof cur.carbon_monoxide === 'number'
      ? Number((cur.carbon_monoxide / 1000).toFixed(2))
      : null;

  const subIndices: PollutantSubIndex[] = [
    {
      code: 'PM2.5',
      label: 'Fine Particles (PM2.5)',
      value: pm25 !== null ? Number(pm25.toFixed(1)) : null,
      unit: 'µg/m³',
      subIndex: computeSubIndex('PM2.5', pm25),
    },
    {
      code: 'PM10',
      label: 'Coarse Dust (PM10)',
      value: pm10 !== null ? Number(pm10.toFixed(1)) : null,
      unit: 'µg/m³',
      subIndex: computeSubIndex('PM10', pm10),
    },
    {
      code: 'NO2',
      label: 'Nitrogen Dioxide (NO₂)',
      value: no2 !== null ? Number(no2.toFixed(1)) : null,
      unit: 'µg/m³',
      subIndex: computeSubIndex('NO2', no2),
    },
    {
      code: 'O3',
      label: 'Ground-Level Ozone (O₃)',
      value: o3 !== null ? Number(o3.toFixed(1)) : null,
      unit: 'µg/m³',
      subIndex: computeSubIndex('O3', o3),
    },
    {
      code: 'CO',
      label: 'Carbon Monoxide (CO)',
      value: coMgM3,
      unit: 'mg/m³',
      subIndex: computeSubIndex('CO', coMgM3),
    },
    {
      code: 'SO2',
      label: 'Sulphur Dioxide (SO₂)',
      value: so2 !== null ? Number(so2.toFixed(1)) : null,
      unit: 'µg/m³',
      subIndex: computeSubIndex('SO2', so2),
    },
  ];

  const validSubs = subIndices.filter(
    (item): item is PollutantSubIndex & { subIndex: number } => item.subIndex !== null,
  );
  validSubs.sort((a, b) => b.subIndex - a.subIndex);

  const cpcbNaqi = validSubs.length > 0 ? validSubs[0].subIndex : 0;
  const prominentPollutant = validSubs.length > 0 ? validSubs[0].code : 'PM2.5';
  const band = getCpcbBand(cpcbNaqi);

  // Extract next 24 hours from current measurement hour
  const hourlyTimes = raw.hourly?.time ?? [];
  const hourlyPm25 = raw.hourly?.pm2_5 ?? [];
  const hourlyPm10 = raw.hourly?.pm10 ?? [];
  const hourlyUsAqi = raw.hourly?.us_aqi ?? [];

  const currentHourPrefix = cur.time ? cur.time.slice(0, 13) : '';
  let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIdx < 0) startIdx = 0;

  const hourly24h: HourlyPoint[] = [];
  for (let i = startIdx; i < Math.min(hourlyTimes.length, startIdx + 24); i++) {
    const t = hourlyTimes[i];
    const hPm25 = typeof hourlyPm25[i] === 'number' ? hourlyPm25[i]! : null;
    const hPm10 = typeof hourlyPm10[i] === 'number' ? hourlyPm10[i]! : null;
    const hUs = typeof hourlyUsAqi[i] === 'number' ? hourlyUsAqi[i]! : null;
    const s25 = computeSubIndex('PM2.5', hPm25) ?? 0;
    const s10 = computeSubIndex('PM10', hPm10) ?? 0;
    const hNaqi = Math.max(s25, s10);
    hourly24h.push({
      timeIso: t,
      hourLabel: formatIstHour(t),
      pm2_5: hPm25 !== null ? Number(hPm25.toFixed(1)) : null,
      pm10: hPm10 !== null ? Number(hPm10.toFixed(1)) : null,
      usAqi: hUs !== null ? Math.round(hUs) : null,
      cpcbNaqi: hNaqi,
      band: getCpcbBand(hNaqi),
    });
  }

  // Deterministic 2-hour window analysis (Cleanest 2h vs Peak Smog 2h)
  let cleanestWindow: TimeWindowSummary | null = null;
  let peakSmogWindow: TimeWindowSummary | null = null;

  if (hourly24h.length >= 2) {
    let minAvg = Infinity;
    let maxAvg = -Infinity;
    let minIdx = 0;
    let maxIdx = 0;

    for (let i = 0; i < hourly24h.length - 1; i++) {
      const pairAvgNaqi = (hourly24h[i].cpcbNaqi + hourly24h[i + 1].cpcbNaqi) / 2;
      if (pairAvgNaqi < minAvg) {
        minAvg = pairAvgNaqi;
        minIdx = i;
      }
      if (pairAvgNaqi > maxAvg) {
        maxAvg = pairAvgNaqi;
        maxIdx = i;
      }
    }

    const cleanPm25 =
      ((hourly24h[minIdx].pm2_5 ?? 0) + (hourly24h[minIdx + 1].pm2_5 ?? 0)) / 2;
    const peakPm25 =
      ((hourly24h[maxIdx].pm2_5 ?? 0) + (hourly24h[maxIdx + 1].pm2_5 ?? 0)) / 2;

    cleanestWindow = {
      startIso: hourly24h[minIdx].timeIso,
      endIso: hourly24h[minIdx + 1].timeIso,
      label: formatIstWindowRange(hourly24h[minIdx].timeIso, hourly24h[minIdx + 1].timeIso),
      avgNaqi: Math.round(minAvg),
      avgPm25: Number(cleanPm25.toFixed(1)),
      startIndex: minIdx,
      endIndex: minIdx + 1,
    };

    peakSmogWindow = {
      startIso: hourly24h[maxIdx].timeIso,
      endIso: hourly24h[maxIdx + 1].timeIso,
      label: formatIstWindowRange(hourly24h[maxIdx].timeIso, hourly24h[maxIdx + 1].timeIso),
      avgNaqi: Math.round(maxAvg),
      avgPm25: Number(peakPm25.toFixed(1)),
      startIndex: maxIdx,
      endIndex: maxIdx + 1,
    };
  }

  // Aggregate last 7 days of historical hourly observations (up to current hour)
  const todayDateStr = cur.time ? cur.time.slice(0, 10) : '';
  const currentIsoHour = cur.time ? cur.time.slice(0, 13) : '';
  const dayBuckets = new Map<
    string,
    { naqis: number[]; pm25s: number[]; usAqis: number[] }
  >();

  for (let i = 0; i < hourlyTimes.length; i++) {
    const t = hourlyTimes[i];
    const dateKey = t.slice(0, 10);
    // Include past days and hours up to the current measurement hour
    if (todayDateStr && dateKey > todayDateStr) continue;
    if (currentIsoHour && t.slice(0, 13) > currentIsoHour) continue;

    const hPm25 = typeof hourlyPm25[i] === 'number' ? hourlyPm25[i]! : null;
    const hPm10 = typeof hourlyPm10[i] === 'number' ? hourlyPm10[i]! : null;
    const hUs = typeof hourlyUsAqi[i] === 'number' ? hourlyUsAqi[i]! : null;

    if (hPm25 === null && hPm10 === null && hUs === null) continue;

    const s25 = computeSubIndex('PM2.5', hPm25);
    const s10 = computeSubIndex('PM10', hPm10);
    const valid = [s25, s10].filter((v): v is number => v !== null);
    if (valid.length === 0) continue;

    const hNaqi = Math.max(...valid);
    let bucket = dayBuckets.get(dateKey);
    if (!bucket) {
      bucket = { naqis: [], pm25s: [], usAqis: [] };
      dayBuckets.set(dateKey, bucket);
    }
    bucket.naqis.push(hNaqi);
    if (hPm25 !== null) bucket.pm25s.push(hPm25);
    if (hUs !== null) bucket.usAqis.push(hUs);
  }

  const sortedDates = Array.from(dayBuckets.keys()).sort().slice(-7);
  const weeklyHistory7d: DailyHistoryPoint[] = sortedDates.map((dateIso) => {
    const bucket = dayBuckets.get(dateIso)!;
    const avgCpcbNaqi = Math.round(
      bucket.naqis.reduce((s, v) => s + v, 0) / bucket.naqis.length,
    );
    const peakCpcbNaqi = Math.max(...bucket.naqis);
    const avgPm25 =
      bucket.pm25s.length > 0
        ? Number((bucket.pm25s.reduce((s, v) => s + v, 0) / bucket.pm25s.length).toFixed(1))
        : null;
    const avgUsAqi =
      bucket.usAqis.length > 0
        ? Math.round(bucket.usAqis.reduce((s, v) => s + v, 0) / bucket.usAqis.length)
        : null;
    const { dayLabel, fullDateLabel } = formatShortDayLabels(dateIso);
    return {
      dateIso,
      dayLabel,
      fullDateLabel,
      avgCpcbNaqi,
      peakCpcbNaqi,
      avgPm25,
      avgUsAqi,
      band: getCpcbBand(avgCpcbNaqi),
    };
  });

  return {
    location,
    source: 'Open-Meteo / Copernicus CAMS',
    fetchedAtIst: formatCurrentIstTimestamp(),
    measurementTimeIst: formatCurrentIstTimestamp(cur.time),
    cpcbNaqi,
    band,
    prominentPollutant,
    usAqi: typeof cur.us_aqi === 'number' ? Math.round(cur.us_aqi) : null,
    uvIndex: typeof cur.uv_index === 'number' ? Number(cur.uv_index.toFixed(1)) : null,
    dust: typeof cur.dust === 'number' ? Number(cur.dust.toFixed(1)) : null,
    pollutants: {
      pm2_5: pm25 !== null ? Number(pm25.toFixed(1)) : null,
      pm10: pm10 !== null ? Number(pm10.toFixed(1)) : null,
      no2: no2 !== null ? Number(no2.toFixed(1)) : null,
      so2: so2 !== null ? Number(so2.toFixed(1)) : null,
      coMgM3,
      o3: o3 !== null ? Number(o3.toFixed(1)) : null,
    },
    subIndices,
    hourly24h,
    weeklyHistory7d,
    cleanestWindow,
    peakSmogWindow,
  };
}
