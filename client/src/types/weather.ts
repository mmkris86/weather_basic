export type LocationSource = 'GPS' | 'IP' | 'MANUAL';
export type Units = 'metric' | 'imperial';

export interface Location {
  id: string;
  label: string;
  lat: number;
  lon: number;
  source: LocationSource;
  timezone?: string;
}

export interface CurrentConditions {
  temp: number;
  feels_like: number;
  condition_text: string;
  humidity: number;
  wind_speed: number;
  observed_at: string;
  provider_name: string;
}

export interface HourlyForecast {
  time: string;
  temp: number;
  condition_text: string;
  precip_probability: number;
  provider_name: string;
}

export interface WeatherData {
  current: CurrentConditions;
  hourly: HourlyForecast[];
  attribution: { name: string; url: string };
  cached: boolean;
  stale?: boolean;
  fetchedAt: number;
}

export type LocationMode = 'auto' | 'ip' | 'manual';
