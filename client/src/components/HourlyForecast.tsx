import type { HourlyForecast as HourlyForecastType, Units } from '../types/weather';

interface Props {
  forecasts: HourlyForecastType[];
  units: Units;
}

function formatHour(isoTime: string): string {
  try {
    const date = new Date(isoTime);
    return date.toLocaleTimeString([], { hour: 'numeric', hour12: true });
  } catch {
    return isoTime;
  }
}

function formatDay(isoTime: string): string {
  try {
    const date = new Date(isoTime);
    return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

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

function conditionEmoji(text: string): string {
  return CONDITION_EMOJI[text] ?? '🌡️';
}

const unitSymbol = (u: Units) => u === 'imperial' ? '°F' : '°C';

export default function HourlyForecast({ forecasts, units }: Props) {
  if (!forecasts.length) return null;

  let lastDay = '';

  return (
    <div className="mt-4">
      <h2 className="text-lg font-semibold text-gray-700 mb-2">48-Hour Forecast</h2>
      <div className="overflow-x-auto pb-2">
        <div className="flex gap-3 w-max">
          {forecasts.map((f, i) => {
            const day = formatDay(f.time);
            const showDay = day !== lastDay;
            lastDay = day;
            return (
              <div key={i} className="flex flex-col items-center">
                {showDay && (
                  <div className="text-xs font-medium text-blue-600 mb-1 whitespace-nowrap">{day}</div>
                )}
                {!showDay && <div className="text-xs mb-1 opacity-0">-</div>}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 flex flex-col items-center gap-1 min-w-[72px]">
                  <span className="text-xs text-gray-500">{formatHour(f.time)}</span>
                  <span className="text-2xl">{conditionEmoji(f.condition_text)}</span>
                  <span className="text-sm font-semibold text-gray-800">
                    {Math.round(f.temp)}{unitSymbol(units)}
                  </span>
                  {f.precip_probability > 0 && (
                    <span className="text-xs text-blue-500">
                      💧{f.precip_probability}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
