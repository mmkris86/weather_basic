import type { Location } from '../types/weather';
import { getIpLocation } from './api';

export async function getGpsLocation(): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude: lat, longitude: lon } = pos.coords;
        resolve({
          id: `${lat.toFixed(4)}:${lon.toFixed(4)}`,
          label: 'Current location',
          lat,
          lon,
          source: 'GPS',
        });
      },
      err => reject(new Error(err.message)),
      { timeout: 10000, maximumAge: 60000 }
    );
  });
}

export async function detectLocation(): Promise<{ location: Location; method: 'GPS' | 'IP' | null }> {
  // 1. Try GPS
  try {
    const loc = await getGpsLocation();
    return { location: loc, method: 'GPS' };
  } catch {
    // GPS denied or unavailable
  }

  // 2. Try IP fallback
  try {
    const loc = await getIpLocation();
    return { location: loc, method: 'IP' };
  } catch {
    // IP geo unavailable
  }

  return { location: null as unknown as Location, method: null };
}
