import type { Units, LocationMode } from '../types/weather';

interface Props {
  units: Units;
  locationMode: LocationMode;
  onUnitsChange: (u: Units) => void;
  onLocationModeChange: (m: LocationMode) => void;
  onClose: () => void;
}

export default function Settings({ units, locationMode, onUnitsChange, onLocationModeChange, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center pt-16 z-50" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <div className="p-4 space-y-5">
          {/* Units toggle */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Temperature Units</p>
            <div className="flex rounded-lg border border-gray-200 overflow-hidden">
              <button
                onClick={() => onUnitsChange('metric')}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  units === 'metric' ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                °C (Metric)
              </button>
              <button
                onClick={() => onUnitsChange('imperial')}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  units === 'imperial' ? 'bg-blue-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                °F (Imperial)
              </button>
            </div>
          </div>

          {/* Location mode */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Location Mode</p>
            <div className="space-y-2">
              {[
                { value: 'auto', label: 'Auto (GPS first, then IP)', icon: '📍' },
                { value: 'ip', label: 'IP only (approximate)', icon: '🌐' },
                { value: 'manual', label: 'Manual search only', icon: '🔍' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => onLocationModeChange(opt.value as LocationMode)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                    locationMode === opt.value
                      ? 'border-blue-400 bg-blue-50 text-blue-700'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <span>{opt.icon}</span>
                  <span>{opt.label}</span>
                  {locationMode === opt.value && <span className="ml-auto text-blue-500">✓</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
