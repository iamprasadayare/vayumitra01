export type Language = 'en' | 'hi';

export type CpcbBandKey =
  | 'good'
  | 'satisfactory'
  | 'moderate'
  | 'poor'
  | 'very_poor'
  | 'severe';

export interface CityLocation {
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  country?: string;
}

export type SensitivityLevel = 'standard' | 'mild_respiratory' | 'asthma_or_high';
export type CommuteMode = 'car_cab' | 'two_wheeler' | 'metro_bus' | 'walk_cycle' | 'work_from_home';
export type CookingSetup = 'lpg_with_exhaust' | 'lpg_no_exhaust' | 'electric_induction';

export interface HouseholdProfile {
  id: string;
  presetName?: string;
  presetNameHi?: string;
  presetTagline?: string;
  presetTaglineHi?: string;
  city: CityLocation;
  householdSummary: string;
  hasYoungChildren: boolean;
  hasSeniors: boolean;
  sensitivity: SensitivityLevel;
  commuteMode: CommuteMode;
  commuteKmPerDay: number;
  hasPurifier: boolean;
  cookingSetup: CookingSetup;
  outdoorRoutine: string;
}

export interface PollutantSubIndex {
  code: 'PM2.5' | 'PM10' | 'NO2' | 'O3' | 'CO' | 'SO2';
  label: string;
  value: number | null;
  unit: 'µg/m³' | 'mg/m³';
  subIndex: number | null;
}

export interface HourlyPoint {
  timeIso: string;
  hourLabel: string;
  pm2_5: number | null;
  pm10: number | null;
  usAqi: number | null;
  cpcbNaqi: number;
  band: CpcbBandKey;
}

export interface TimeWindowSummary {
  startIso: string;
  endIso: string;
  label: string;
  avgNaqi: number;
  avgPm25: number;
  startIndex: number;
  endIndex: number;
}

export interface DailyHistoryPoint {
  dateIso: string;
  dayLabel: string;
  fullDateLabel: string;
  avgCpcbNaqi: number;
  peakCpcbNaqi: number;
  avgPm25: number | null;
  avgUsAqi: number | null;
  band: CpcbBandKey;
}

export interface LiveAqiSnapshot {
  location: CityLocation;
  source: string;
  fetchedAtIst: string;
  measurementTimeIst: string;
  cpcbNaqi: number;
  band: CpcbBandKey;
  prominentPollutant: string;
  usAqi: number | null;
  uvIndex: number | null;
  dust: number | null;
  pollutants: {
    pm2_5: number | null;
    pm10: number | null;
    no2: number | null;
    so2: number | null;
    coMgM3: number | null;
    o3: number | null;
  };
  subIndices: PollutantSubIndex[];
  hourly24h: HourlyPoint[];
  weeklyHistory7d: DailyHistoryPoint[];
  cleanestWindow: TimeWindowSummary | null;
  peakSmogWindow: TimeWindowSummary | null;
}

export type RoutineVerdict = 'Safe' | 'Caution' | 'Avoid Outdoors';

export interface RoutineBlock {
  verdict: RoutineVerdict;
  action: string;
  whyItMatters: string;
  tailoredFor: string;
}

export interface IndoorHack {
  title: string;
  steps: string;
  costTier: 'Free' | 'Low-Cost' | 'Purifier-Owner';
  directImpact: string;
}

export interface SustainableAlternative {
  currentHabit: string;
  sustainableSwap: string;
  personalBenefit: string;
  communityImpact: string;
  explanation: string;
}

export interface GeminiGuidancePlan {
  summary: string;
  aqiInterpretation: string;
  routine: {
    morning: RoutineBlock;
    afternoon: RoutineBlock;
    evening: RoutineBlock;
  };
  indoorHacks: IndoorHack[];
  sustainableAlternatives: SustainableAlternative[];
  disclaimer: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
