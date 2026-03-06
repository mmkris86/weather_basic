import type { Location, WeatherData, Units } from '../types/weather';
import HourlyForecast from './HourlyForecast';

interface Props {
  location: Location;
  weather: WeatherData & { isStale: boolean };
  units: Units;
  loading: boolean;
  onRefresh: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
}

const SOURCE_BADGE: Record<string, string> = {
  GPS: '📍 GPS',
  IP: '🌐 Approx',
  MANUAL: '🔍 Manual',
};

function timeAgo(fetchedAt: number): string {
  const mins = Math.floor((Date.now() - fetchedAt) / 60000);
  if (mins < 1) return 'Just now';
  if (mins === 1) return '1 min ago';
  return `${mins} min ago`;
}

const unitSymbol = (u: Units) => u === 'imperial' ? '°F' : '°C';
const windUnit = (u: Units) => u === 'imperial' ? 'mph' : 'km/h';

const CONDITION_EMOJI: Record<string, string> = {
  'Clear sky': '☀️',
  'Mainly clear': '🌤️',
  'Partly cloudy': '⛅',
  'Overcast': '☁️',
  'Foggy': '🌫️',
  'Icy fog': '🌫️',
  'Light drizzle': '🌦️',
  'Drizzle': '🌧️',
  'Heavy drizzle': '🌧️',
  'Freezing drizzle': '🌨️',
  'Heavy freezing drizzle': '🌨️',
  'Light rain': '🌦️',
  'Rain': '🌧️',
  'Heavy rain': '🌧️',
  'Freezing rain': '🌨️',
  'Heavy freezing rain': '🌨️',
  'Light snow': '🌨️',
  'Snow': '❄️',
  'Heavy snow': '❄️',
  'Snow grains': '🌨️',
  'Light showers': '🌦️',
  'Showers': '🌧️',
  'Heavy showers': '🌧️',
  'Snow showers': '🌨️',
  'Heavy snow showers': '🌨️',
  'Thunderstorm': '⛈️',
  'Thunderstorm with hail': '⛈️',
  'Thunderstorm with heavy hail': '⛈️',
};

export default function HomeScreen({ location, weather, units, loading, onRefresh, onOpenSearch, onOpenSettings }: Props) {
  const c = weather.current;
  const condEmoji = CONDITION_EMOJI[c.condition_text] ?? '🌡️';

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 to-blue-600 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 pt-4 pb-2">
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white rounded-full px-3 py-1.5 text-sm font-medium transition-colors"
        >
          <span>{SOURCE_BADGE[location.source]}</span>
          <span className="max-w-[180px] truncate">{location.label}</span>
          <span className="opacity-70">›</span>
        </button>
        <button
          onClick={onOpenSettings}
          className="bg-white/20 hover:bg-white/30 text-white rounded-full w-9 h-9 flex items-center justify-center text-lg transition-colors"
        >
          ⚙️
        </button>
      </header>

      {/* Status bar */}
      {(weather.isStale || weather.stale) && (
        <div className="mx-4 bg-yellow-400/90 text-yellow-900 text-xs rounded-lg px-3 py-1.5 flex items-center gap-1.5">
          <span>⚠️</span>
          <span>Cached data — Last updated {timeAgo(weather.fetchedAt)}</span>
        </div>
      )}

      {/* Current conditions */}
      <main className="flex-1 px-4 pt-6">
        <div className="text-center mb-6">
          <div className="text-8xl mb-2">{condEmoji}</div>
          <div className="text-7xl font-thin text-white">
            {Math.round(c.temp)}{unitSymbol(units)}
          </div>
          <div className="text-xl text-white/80 mt-1">{c.condition_text}</div>
          <div className="text-sm text-white/60 mt-1">
            Feels like {Math.round(c.feels_like)}{unitSymbol(units)}
          </div>
        </div>

        {/* Details row */}
        <div className="flex justify-center gap-6 mb-6">
          <div className="text-center text-white/80">
            <div className="text-lg">💧</div>
            <div className="text-sm font-medium">{c.humidity}%</div>
            <div className="text-xs opacity-70">Humidity</div>
          </div>
          <div className="text-center text-white/80">
            <div className="text-lg">💨</div>
            <div className="text-sm font-medium">{Math.round(c.wind_speed)} {windUnit(units)}</div>
            <div className="text-xs opacity-70">Wind</div>
          </div>
          <div className="text-center text-white/80">
            <div className="text-lg">🕐</div>
            <div className="text-sm font-medium">{timeAgo(weather.fetchedAt)}</div>
            <div className="text-xs opacity-70">Updated</div>
          </div>
        </div>

        {/* Refresh button */}
        <div className="flex justify-center mb-4">
          <button
            onClick={onRefresh}
            disabled={loading}
            className="bg-white/20 hover:bg-white/30 disabled:opacity-50 text-white rounded-full px-5 py-2 text-sm font-medium transition-colors flex items-center gap-2"
          >
            {loading ? (
              <span className="animate-spin">↻</span>
            ) : (
              <span>↻</span>
            )}
            Refresh
          </button>
        </div>

        {/* Hourly forecast — white card */}
        <div className="bg-white/95 rounded-2xl p-4 mb-6 shadow-lg">
          <HourlyForecast forecasts={weather.hourly} units={units} />
          <p className="text-xs text-gray-400 mt-3 text-center">
            Data: <a href={weather.attribution.url} target="_blank" rel="noreferrer" className="underline">{weather.attribution.name}</a>
          </p>
        </div>
      </main>
    </div>
  );
}
