import { useState, useRef } from 'react';
import type { Location, LocationSource } from '../types/weather';
import { geocode } from '../services/api';
import { detectLocation } from '../services/locationService';

interface Props {
  onSelect: (location: Location) => void;
  onClose: () => void;
}

const SOURCE_BADGE: Record<LocationSource, string> = {
  GPS: 'GPS',
  IP: 'Approx',
  MANUAL: 'Manual',
};

const SOURCE_COLOR: Record<LocationSource, string> = {
  GPS: 'bg-green-100 text-green-700',
  IP: 'bg-yellow-100 text-yellow-700',
  MANUAL: 'bg-blue-100 text-blue-700',
};

export default function LocationSearch({ onSelect, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Location[]>([]);
  const [searching, setSearching] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError(null);
    setResults([]);
    try {
      const locs = await geocode(query.trim());
      if (!locs.length) setError('No results found. Try a different search term.');
      setResults(locs);
    } catch {
      setError('Search failed. Please check your connection.');
    } finally {
      setSearching(false);
    }
  }

  async function handleDetect() {
    setDetecting(true);
    setError(null);
    try {
      const { location, method } = await detectLocation();
      if (!location) {
        setError('Could not detect location. Please search manually.');
        return;
      }
      onSelect({ ...location, source: method === 'GPS' ? 'GPS' : 'IP' });
    } catch {
      setError('Location detection failed.');
    } finally {
      setDetecting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center pt-16 z-50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">Change Location</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <div className="p-4">
          <form onSubmit={handleSearch} className="flex gap-2 mb-3">
            <input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="City, ZIP, or address…"
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-blue-600"
            >
              {searching ? '…' : 'Search'}
            </button>
          </form>

          <button
            onClick={handleDetect}
            disabled={detecting}
            className="w-full flex items-center justify-center gap-2 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            {detecting ? (
              <span>Detecting…</span>
            ) : (
              <>
                <span>📍</span>
                <span>Use my location</span>
              </>
            )}
          </button>

          {error && (
            <p className="mt-3 text-sm text-red-500">{error}</p>
          )}

          {results.length > 0 && (
            <ul className="mt-3 divide-y divide-gray-100">
              {results.map(loc => (
                <li key={loc.id}>
                  <button
                    onClick={() => onSelect(loc)}
                    className="w-full text-left px-2 py-3 hover:bg-gray-50 flex items-center justify-between gap-2"
                  >
                    <span className="text-sm text-gray-800">{loc.label}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${SOURCE_COLOR[loc.source]}`}>
                      {SOURCE_BADGE[loc.source]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
