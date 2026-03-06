import { Router, Request, Response } from 'express';
import { OpenMeteoProvider } from '../providers/OpenMeteoProvider.js';
import { weatherCurrentCache, weatherHourlyCache } from '../cache.js';

const router = Router();
const provider = new OpenMeteoProvider();

const CURRENT_TTL = 10 * 60 * 1000;  // 10 min
const HOURLY_TTL = 30 * 60 * 1000;   // 30 min

// GET /v1/weather?lat=&lon=&units=metric|imperial&hours=48
router.get('/', async (req: Request, res: Response) => {
  const lat = parseFloat(req.query.lat as string);
  const lon = parseFloat(req.query.lon as string);
  const units = (req.query.units as string) === 'imperial' ? 'imperial' : 'metric';
  const hours = Math.min(parseInt(req.query.hours as string) || 48, 48);

  if (isNaN(lat) || isNaN(lon)) {
    res.status(400).json({ error: 'Invalid lat/lon parameters', code: 'INVALID_COORDS' });
    return;
  }

  const cacheKey = `${lat.toFixed(4)}:${lon.toFixed(4)}:${units}`;

  const cachedCurrent = weatherCurrentCache.get(cacheKey);
  const cachedHourly = weatherHourlyCache.get(cacheKey);

  // Both caches are fresh — return immediately
  if (cachedCurrent && !cachedCurrent.isStale && cachedHourly && !cachedHourly.isStale) {
    res.json({
      current: cachedCurrent.data,
      hourly: cachedHourly.data,
      attribution: provider.getAttribution(),
      cached: true,
    });
    return;
  }

  try {
    const [current, hourly] = await Promise.all([
      provider.getCurrent(lat, lon, units),
      provider.getHourlyForecast(lat, lon, hours, units),
    ]);

    weatherCurrentCache.set(cacheKey, current, CURRENT_TTL);
    weatherHourlyCache.set(cacheKey, hourly, HOURLY_TTL);

    res.json({
      current,
      hourly,
      attribution: provider.getAttribution(),
      cached: false,
    });
  } catch (err) {
    // Return stale cache if available
    if (cachedCurrent && cachedHourly) {
      res.json({
        current: cachedCurrent.data,
        hourly: cachedHourly.data,
        attribution: provider.getAttribution(),
        cached: true,
        stale: true,
        error: 'Weather provider unavailable; showing cached data',
      });
      return;
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(502).json({ error: `Weather provider error: ${message}`, code: 'WEATHER_ERROR' });
  }
});

export default router;
