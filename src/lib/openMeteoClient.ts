import type { CityLocation } from '../types';
import type { OpenMeteoAirQualityRaw } from './cpcbAqi';

async function fetchJsonSafe<T>(url: string, headers?: Record<string, string>): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Fetches live + 7-day historical air quality data.
 * Tries the Express proxy (/api/aqi) first; if hosted statically (e.g. Netlify where /api/* returns HTML),
 * transparently falls back to Open-Meteo's CORS-enabled public Air Quality API directly.
 */
export async function fetchLiveAirQualityRaw(
  latitude: number,
  longitude: number,
): Promise<OpenMeteoAirQualityRaw> {
  const proxyUrl = `/api/aqi?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`;
  const fromProxy = await fetchJsonSafe<OpenMeteoAirQualityRaw>(proxyUrl);
  if (fromProxy && (fromProxy.current || fromProxy.hourly)) {
    return fromProxy;
  }

  // Direct CORS-enabled Open-Meteo Air Quality API fallback for static deployments (Netlify, Vercel, etc.)
  const directUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  directUrl.searchParams.set('latitude', String(latitude));
  directUrl.searchParams.set('longitude', String(longitude));
  directUrl.searchParams.set(
    'current',
    'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,uv_index',
  );
  directUrl.searchParams.set('hourly', 'us_aqi,pm2_5,pm10');
  directUrl.searchParams.set('past_days', '7');
  directUrl.searchParams.set('forecast_days', '2');
  directUrl.searchParams.set('timezone', 'Asia/Kolkata');

  const res = await fetch(directUrl.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo Air Quality request failed (${res.status}).`);
  }
  return (await res.json()) as OpenMeteoAirQualityRaw;
}

/**
 * Searches Indian cities via Express proxy (/api/cities) or directly via Open-Meteo Geocoding API on static hosts.
 */
export async function searchIndianCities(query: string): Promise<CityLocation[]> {
  const fromProxy = await fetchJsonSafe<{ cities?: CityLocation[] }>(
    `/api/cities?q=${encodeURIComponent(query)}`,
  );
  if (fromProxy && Array.isArray(fromProxy.cities)) {
    return fromProxy.cities;
  }

  const directUrl = new URL('https://geocoding-api.open-meteo.com/v1/search');
  directUrl.searchParams.set('name', query);
  directUrl.searchParams.set('count', '6');
  directUrl.searchParams.set('language', 'en');
  directUrl.searchParams.set('format', 'json');
  directUrl.searchParams.set('countryCode', 'IN');

  const res = await fetch(directUrl.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`City search failed (${res.status}).`);
  }
  const data = (await res.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      latitude: number;
      longitude: number;
      country?: string;
    }>;
  };

  return (data.results ?? []).map((item) => ({
    name: item.name,
    state: item.admin1 || 'India',
    latitude: item.latitude,
    longitude: item.longitude,
    country: item.country || 'India',
  }));
}

/**
 * Resolves coordinates to an Indian city/state name via Express proxy or Nominatim directly on static hosts.
 */
export async function reverseGeocodeIndia(
  latitude: number,
  longitude: number,
): Promise<CityLocation> {
  const fromProxy = await fetchJsonSafe<{ city?: CityLocation }>(
    `/api/reverse-geocode?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
  );
  if (fromProxy?.city) {
    return fromProxy.city;
  }

  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&zoom=10&addressdetails=1`;
    const data = await fetchJsonSafe<{
      address?: {
        city?: string;
        town?: string;
        village?: string;
        state_district?: string;
        county?: string;
        state?: string;
        country?: string;
      };
    }>(nominatimUrl);

    const addr = data?.address;
    if (addr) {
      return {
        name:
          addr.city ||
          addr.town ||
          addr.village ||
          addr.state_district ||
          addr.county ||
          'Current Location',
        state: addr.state || 'India',
        latitude,
        longitude,
        country: addr.country || 'India',
      };
    }
  } catch {
    // Fall through to coordinate label
  }

  return {
    name: `Location (${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E)`,
    state: 'India',
    latitude,
    longitude,
    country: 'India',
  };
}
