import type { WeatherProvider, CurrentConditions, HourlyForecast, ProviderAttribution } from './WeatherProvider.js';

const WMO_CODES: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy fog',
  51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  56: 'Freezing drizzle', 57: 'Heavy freezing drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  66: 'Freezing rain', 67: 'Heavy freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Light showers', 81: 'Showers', 82: 'Heavy showers',
  85: 'Snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail',
};

async function fetchWithRetry(url: string, maxRetries = 3): Promise<Response> {
  let delay = 500;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) return res;
      if (res.status === 429 && attempt < maxRetries - 1) {
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;
        continue;
      }
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    } catch (err) {
      if (attempt === maxRetries - 1) throw err;
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw new Error('Max retries exceeded');
}

export class OpenMeteoProvider implements WeatherProvider {
  getAttribution(): ProviderAttribution {
    return { name: 'Open-Meteo', url: 'https://open-meteo.com/' };
  }

  async getCurrent(lat: number, lon: number, units: 'metric' | 'imperial'): Promise<CurrentConditions> {
    const tempUnit = units === 'imperial' ? 'fahrenheit' : 'celsius';
    const windUnit = units === 'imperial' ? 'mph' : 'kmh';

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
      `&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&timezone=auto`;

    const res = await fetchWithRetry(url);
    const data = await res.json() as OpenMeteoCurrentResponse;

    const c = data.current;
    return {
      temp: c.temperature_2m,
      feels_like: c.apparent_temperature,
      condition_text: WMO_CODES[c.weather_code] ?? 'Unknown',
      humidity: c.relative_humidity_2m,
      wind_speed: c.wind_speed_10m,
      observed_at: c.time,
      provider_name: 'Open-Meteo',
    };
  }

  async getHourlyForecast(lat: number, lon: number, hours: number, units: 'metric' | 'imperial'): Promise<HourlyForecast[]> {
    const tempUnit = units === 'imperial' ? 'fahrenheit' : 'celsius';
    const windUnit = units === 'imperial' ? 'mph' : 'kmh';

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&hourly=temperature_2m,weather_code,precipitation_probability` +
      `&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&timezone=auto&forecast_hours=${hours}`;

    const res = await fetchWithRetry(url);
    const data = await res.json() as OpenMeteoHourlyResponse;

    const h = data.hourly;
    return h.time.slice(0, hours).map((time, i) => ({
      time,
      temp: h.temperature_2m[i],
      condition_text: WMO_CODES[h.weather_code[i]] ?? 'Unknown',
      precip_probability: h.precipitation_probability[i] ?? 0,
      provider_name: 'Open-Meteo',
    }));
  }
}

interface OpenMeteoCurrentResponse {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
}

interface OpenMeteoHourlyResponse {
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: number[];
  };
}
