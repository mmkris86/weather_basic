import type { Location, WeatherData, Units } from '../types/weather';
import { loadWeatherCache, saveWeatherCache } from './cacheService';

const TIMEOUT_MS = 5000;

async function fetchWithTimeout(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res;
}

export async function geocode(query: string): Promise<Location[]> {
  const res = await fetchWithTimeout(`/v1/location/geocode?q=${encodeURIComponent(query)}`);
  const data = await res.json() as { results: Array<{ id: string; label: string; lat: number; lon: number; timezone?: string }> };
  return data.results.map(r => ({ ...r, source: 'MANUAL' as const }));
}

export async function reverseGeocode(lat: number, lon: number): Promise<Location> {
  const res = await fetchWithTimeout(`/v1/location/reverse?lat=${lat}&lon=${lon}`);
  const data = await res.json() as { id: string; label: string; lat: number; lon: number };
  return { ...data, source: 'GPS' };
}

export async function getIpLocation(): Promise<Location> {
  const res = await fetchWithTimeout('/v1/location/ip');
  const data = await res.json() as Location;
  return data;
}

export async function fetchWeather(
  lat: number,
  lon: number,
  units: Units,
  hours = 48
): Promise<WeatherData & { isStale: boolean }> {
  try {
    const res = await fetchWithTimeout(
      `/v1/weather?lat=${lat}&lon=${lon}&units=${units}&hours=${hours}`
    );
    const raw = await res.json() as Omit<WeatherData, 'fetchedAt'>;
    const data: WeatherData = { ...raw, fetchedAt: Date.now() };
    saveWeatherCache(lat, lon, units, data);
    return { ...data, isStale: false };
  } catch (err) {
    // Attempt to return cached data on network failure
    const cached = loadWeatherCache(lat, lon, units);
    if (cached) return cached;
    throw err;
  }
}
