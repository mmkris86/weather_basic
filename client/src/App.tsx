import { useState, useEffect, useCallback, useRef } from 'react';
import type { Location, WeatherData, Units, LocationMode } from './types/weather';
import { fetchWeather, reverseGeocode, getIpLocation } from './services/api';
import { detectLocation } from './services/locationService';
import {
  loadUnits, saveUnits,
  loadLocationMode, saveLocationMode,
  loadLastLocation, saveLastLocation,
} from './services/cacheService';
import HomeScreen from './components/HomeScreen';
import LocationSearch from './components/LocationSearch';
import Settings from './components/Settings';

type AppState =
  | { phase: 'detecting' }
  | { phase: 'no-location'; error?: string }
  | { phase: 'loading'; location: Location }
  | { phase: 'ready'; location: Location; weather: WeatherData & { isStale: boolean } }
  | { phase: 'error'; location: Location; message: string };

const AUTO_REFRESH_MS = 10 * 60 * 1000;

export default function App() {
  const [state, setState] = useState<AppState>({ phase: 'detecting' });
  const [units, setUnits] = useState<Units>(loadUnits);
  const [locationMode, setLocationMode] = useState<LocationMode>(loadLocationMode as () => LocationMode);
  const [showSearch, setShowSearch] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadWeather = useCallback(async (location: Location, currentUnits: Units) => {
    setState({ phase: 'loading', location });
    try {
      const weather = await fetchWeather(location.lat, location.lon, currentUnits);
      setState({ phase: 'ready', location, weather });
      saveLastLocation(location);

      // Schedule auto-refresh
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(() => {
        loadWeather(location, currentUnits);
      }, AUTO_REFRESH_MS);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load weather';
      setState({ phase: 'error', location, message });
    }
  }, []);

  // Enrich GPS location with reverse geocode label
  async function enrichLocation(loc: Location): Promise<Location> {
    if (loc.source === 'GPS' && loc.label === 'Current location') {
      try {
        const named = await reverseGeocode(loc.lat, loc.lon);
        return { ...named, source: 'GPS' };
      } catch {
        return loc;
      }
    }
    return loc;
  }

  const detectAndLoad = useCallback(async (mode: LocationMode, currentUnits: Units) => {
    setState({ phase: 'detecting' });

    if (mode === 'manual') {
      // Check for saved location
      const saved = loadLastLocation() as Location | null;
      if (saved) {
        loadWeather(saved, currentUnits);
      } else {
        setState({ phase: 'no-location' });
      }
      return;
    }

    try {
      let location: Location | null = null;

      if (mode === 'auto') {
        const result = await detectLocation();
        location = result.location;
      } else if (mode === 'ip') {
        try {
          location = await getIpLocation();
        } catch {
          location = null;
        }
      }

      if (!location) {
        // Fallback to saved location
        const saved = loadLastLocation() as Location | null;
        if (saved) {
          loadWeather(saved, currentUnits);
          return;
        }
        setState({ phase: 'no-location', error: 'Could not detect location automatically.' });
        return;
      }

      const enriched = await enrichLocation(location);
      loadWeather(enriched, currentUnits);
    } catch {
      const saved = loadLastLocation() as Location | null;
      if (saved) {
        loadWeather(saved, currentUnits);
        return;
      }
      setState({ phase: 'no-location', error: 'Location detection failed.' });
    }
  }, [loadWeather]);

  // Initial load
  useEffect(() => {
    detectAndLoad(locationMode, units);
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleLocationSelect(location: Location) {
    setShowSearch(false);
    loadWeather(location, units);
  }

  function handleUnitsChange(newUnits: Units) {
    setUnits(newUnits);
    saveUnits(newUnits);
    const loc = state.phase === 'ready' || state.phase === 'error' || state.phase === 'loading'
      ? state.location : null;
    if (loc) loadWeather(loc, newUnits);
  }

  function handleLocationModeChange(mode: LocationMode) {
    setLocationMode(mode);
    saveLocationMode(mode);
    detectAndLoad(mode, units);
  }

  function handleRefresh() {
    const loc = state.phase === 'ready' || state.phase === 'error' || state.phase === 'loading'
      ? state.location : null;
    if (loc) loadWeather(loc, units);
  }

  // Render
  if (state.phase === 'detecting') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="text-5xl mb-4 animate-bounce">📍</div>
          <p className="text-lg font-medium">Detecting location…</p>
        </div>
      </div>
    );
  }

  if (state.phase === 'no-location') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center px-6">
        <div className="text-center text-white max-w-sm">
          <div className="text-6xl mb-4">🌍</div>
          <h1 className="text-2xl font-semibold mb-2">LocalCast</h1>
          {state.error && <p className="text-white/70 text-sm mb-4">{state.error}</p>}
          <p className="text-white/80 mb-6">Search for a location to get started.</p>
          <button
            onClick={() => setShowSearch(true)}
            className="bg-white text-blue-600 rounded-full px-6 py-3 font-semibold text-sm hover:bg-blue-50 transition-colors"
          >
            Search Location
          </button>
          {showSearch && (
            <LocationSearch
              onSelect={handleLocationSelect}
              onClose={() => setShowSearch(false)}
            />
          )}
        </div>
      </div>
    );
  }

  if (state.phase === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="text-5xl mb-4">🌤️</div>
          <p className="text-lg font-medium">Loading weather…</p>
          <p className="text-sm text-white/70 mt-1">{state.location.label}</p>
        </div>
      </div>
    );
  }

  if (state.phase === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center px-6">
        <div className="text-center text-white max-w-sm">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold mb-2">Couldn't load weather</h2>
          <p className="text-white/70 text-sm mb-6">{state.message}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={handleRefresh}
              className="bg-white text-blue-600 rounded-full px-5 py-2.5 font-semibold text-sm hover:bg-blue-50"
            >
              Retry
            </button>
            <button
              onClick={() => setShowSearch(true)}
              className="bg-white/20 text-white rounded-full px-5 py-2.5 font-semibold text-sm hover:bg-white/30"
            >
              Change Location
            </button>
          </div>
        </div>
        {showSearch && (
          <LocationSearch onSelect={handleLocationSelect} onClose={() => setShowSearch(false)} />
        )}
      </div>
    );
  }

  // phase === 'ready'
  return (
    <>
      <HomeScreen
        location={state.location}
        weather={state.weather}
        units={units}
        loading={false}
        onRefresh={handleRefresh}
        onOpenSearch={() => setShowSearch(true)}
        onOpenSettings={() => setShowSettings(true)}
      />
      {showSearch && (
        <LocationSearch onSelect={handleLocationSelect} onClose={() => setShowSearch(false)} />
      )}
      {showSettings && (
        <Settings
          units={units}
          locationMode={locationMode}
          onUnitsChange={handleUnitsChange}
          onLocationModeChange={handleLocationModeChange}
          onClose={() => setShowSettings(false)}
        />
      )}
    </>
  );
}
