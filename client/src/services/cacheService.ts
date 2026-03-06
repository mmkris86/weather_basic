import type { WeatherData } from '../types/weather';

const CURRENT_TTL = 10 * 60 * 1000;
const HOURLY_TTL = 30 * 60 * 1000;

function cacheKey(lat: number, lon: number, units: string): string {
  return `localcast:${lat.toFixed(4)}:${lon.toFixed(4)}:${units}`;
}

export function saveWeatherCache(lat: number, lon: number, units: string, data: WeatherData): void {
  const key = cacheKey(lat, lon, units);
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, fetchedAt: Date.now() }));
  } catch {
    // localStorage might be full or unavailable
  }
}

export function loadWeatherCache(lat: number, lon: number, units: string): (WeatherData & { isStale: boolean }) | null {
  const key = cacheKey(lat, lon, units);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw) as WeatherData;
    const age = Date.now() - data.fetchedAt;
    const isStale = age > HOURLY_TTL;
    return { ...data, isStale };
  } catch {
    return null;
  }
}

export function saveUnits(units: string): void {
  localStorage.setItem('localcast:units', units);
}

export function loadUnits(): 'metric' | 'imperial' {
  const saved = localStorage.getItem('localcast:units');
  return saved === 'imperial' ? 'imperial' : 'metric';
}

export function saveLocationMode(mode: string): void {
  localStorage.setItem('localcast:locationMode', mode);
}

export function loadLocationMode(): string {
  return localStorage.getItem('localcast:locationMode') ?? 'auto';
}

export function saveLastLocation(location: object): void {
  try {
    localStorage.setItem('localcast:lastLocation', JSON.stringify(location));
  } catch {
    // ignore
  }
}

export function loadLastLocation(): unknown {
  try {
    const raw = localStorage.getItem('localcast:lastLocation');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export { CURRENT_TTL };
