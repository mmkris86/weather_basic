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

export interface ProviderAttribution {
  name: string;
  url: string;
}

export interface WeatherProvider {
  getCurrent(lat: number, lon: number, units: 'metric' | 'imperial'): Promise<CurrentConditions>;
  getHourlyForecast(lat: number, lon: number, hours: number, units: 'metric' | 'imperial'): Promise<HourlyForecast[]>;
  getAttribution(): ProviderAttribution;
}
