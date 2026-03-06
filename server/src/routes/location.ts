import { Router, Request, Response } from 'express';

const router = Router();

// GET /v1/location/geocode?q=
router.get('/geocode', async (req: Request, res: Response) => {
  const q = req.query.q as string;
  if (!q?.trim()) {
    res.status(400).json({ error: 'Missing query parameter "q"', code: 'MISSING_QUERY' });
    return;
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=en&format=json`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) throw new Error(`Geocoding API error: ${resp.status}`);
    const data = await resp.json() as { results?: GeoResult[] };

    const results = (data.results ?? []).map(r => ({
      id: `${r.latitude.toFixed(4)}:${r.longitude.toFixed(4)}`,
      label: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
      lat: r.latitude,
      lon: r.longitude,
      timezone: r.timezone,
    }));

    res.json({ results });
  } catch (err) {
    res.status(502).json({ error: 'Geocoding service unavailable', code: 'GEOCODE_ERROR' });
  }
});

// GET /v1/location/reverse?lat=&lon=
router.get('/reverse', async (req: Request, res: Response) => {
  const lat = parseFloat(req.query.lat as string);
  const lon = parseFloat(req.query.lon as string);

  if (isNaN(lat) || isNaN(lon)) {
    res.status(400).json({ error: 'Invalid lat/lon parameters', code: 'INVALID_COORDS' });
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
    const resp = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { 'User-Agent': 'LocalCast/1.0 (weather app)' },
    });
    if (!resp.ok) throw new Error(`Nominatim error: ${resp.status}`);
    const data = await resp.json() as NominatimResponse;

    const addr = data.address;
    const label = [
      addr.city || addr.town || addr.village || addr.hamlet || addr.county,
      addr.state,
      addr.country_code?.toUpperCase(),
    ].filter(Boolean).join(', ');

    res.json({
      id: `${lat.toFixed(4)}:${lon.toFixed(4)}`,
      label: label || data.display_name,
      lat,
      lon,
    });
  } catch (err) {
    res.status(502).json({ error: 'Reverse geocoding service unavailable', code: 'REVERSE_ERROR' });
  }
});

// GET /v1/location/ip
router.get('/ip', async (req: Request, res: Response) => {
  try {
    // Use client IP, falling back to server IP for local dev
    const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || '';
    const isLocalhost = clientIp === '::1' || clientIp === '127.0.0.1' || clientIp === '';

    const url = isLocalhost ? 'http://ip-api.com/json' : `http://ip-api.com/json/${clientIp}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) throw new Error(`ip-api error: ${resp.status}`);
    const data = await resp.json() as IpApiResponse;

    if (data.status !== 'success') {
      throw new Error(`ip-api returned: ${data.message}`);
    }

    res.json({
      id: `${data.lat.toFixed(4)}:${data.lon.toFixed(4)}`,
      label: [data.city, data.regionName, data.countryCode].filter(Boolean).join(', '),
      lat: data.lat,
      lon: data.lon,
      source: 'IP',
      timezone: data.timezone,
    });
  } catch (err) {
    res.status(502).json({ error: 'IP geolocation service unavailable', code: 'IP_GEO_ERROR' });
  }
});

export default router;

interface GeoResult {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
  timezone?: string;
}

interface NominatimResponse {
  display_name: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    hamlet?: string;
    county?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

interface IpApiResponse {
  status: string;
  message?: string;
  lat: number;
  lon: number;
  city: string;
  regionName: string;
  countryCode: string;
  timezone: string;
}
