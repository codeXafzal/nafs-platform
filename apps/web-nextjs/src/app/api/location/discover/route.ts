import { NextResponse } from 'next/server';

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const memCache = new Map<string, CacheEntry>();

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get('lat'));
  const lng = Number(searchParams.get('lng'));
  const radius = Math.min(5000, Math.max(1000, Number(searchParams.get('radius') || '3000')));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: 'Valid lat and lng required' }, { status: 400 });
  }

  // Round to ~110m grid for respectful caching per OSM usage policy
  const cacheKey = `${lat.toFixed(3)}_${lng.toFixed(3)}_${radius}`;
  const cached = memCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(cached.data);
  }

  let areaLabel = '';
  let cityLabel = '';
  let fullAddress = '';

  // 1. Reverse Geocoding via OSM Nominatim (with BigDataCloud fallback)
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'NAfs-Islamic-WebAPK/2.4 (https://nafs.app)',
          Accept: 'application/json',
        },
      }
    );
    if (nomRes.ok) {
      const nom = await nomRes.json();
      const addr = nom.address || {};
      const suburb =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.residential ||
        addr.road ||
        addr.town ||
        addr.village ||
        '';
      const city = addr.city || addr.state_district || addr.county || addr.state || '';
      areaLabel = [suburb, city].filter(Boolean).join(', ');
      cityLabel = city || suburb;
      fullAddress = nom.display_name || areaLabel;
    }
  } catch {}

  if (!areaLabel) {
    try {
      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      if (bdcRes.ok) {
        const bdc = await bdcRes.json();
        areaLabel = [bdc.locality, bdc.city || bdc.principalSubdivision].filter(Boolean).join(', ');
        cityLabel = bdc.city || bdc.locality || '';
        fullAddress = areaLabel;
      }
    } catch {}
  }

  // 2. Real-Time Nearby Masjids via OpenStreetMap Overpass API (within radius meters)
  const overpassQuery = `[out:json][timeout:12];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng}););out center tags;`;

  const mirrors = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  let discoveredMasjids: {
    osm_id: string;
    name: string;
    locality: string;
    lat: number;
    lng: number;
    distance_meters: number;
  }[] = [];

  for (const endpoint of mirrors) {
    try {
      const ovRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      });
      if (!ovRes.ok) continue;
      const ovJson = await ovRes.json();
      const elements = Array.isArray(ovJson.elements) ? ovJson.elements : [];

      const seenNames = new Set<string>();
      discoveredMasjids = elements
        .map((el: { id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }) => {
          const mLat = el.lat ?? el.center?.lat;
          const mLng = el.lon ?? el.center?.lon;
          if (typeof mLat !== 'number' || typeof mLng !== 'number') return null;

          const tags = el.tags || {};
          const rawName = tags['name:en'] || tags.name || tags.alt_name || 'Local Masjid';
          const locality =
            tags['addr:suburb'] ||
            tags['addr:street'] ||
            tags['addr:city'] ||
            areaLabel ||
            'Nearby';

          return {
            osm_id: `${el.type}-${el.id}`,
            name: rawName.trim(),
            locality,
            lat: mLat,
            lng: mLng,
            distance_meters: haversineMeters(lat, lng, mLat, mLng),
          };
        })
        .filter((item: { name: string } | null): item is NonNullable<typeof item> => {
          if (!item) return false;
          const key = item.name.toLowerCase();
          if (item.name === 'Local Masjid' && seenNames.size > 3) return false;
          if (seenNames.has(key) && key !== 'local masjid') return false;
          seenNames.add(key);
          return true;
        })
        .sort((a: { distance_meters: number }, b: { distance_meters: number }) => a.distance_meters - b.distance_meters)
        .slice(0, 15);

      break;
    } catch {}
  }

  const payload = {
    locationLabel: areaLabel || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    cityLabel: cityLabel || areaLabel || 'Current Location',
    fullAddress,
    nearbyMasjids: discoveredMasjids,
  };

  memCache.set(cacheKey, {
    expiresAt: Date.now() + 15 * 60 * 1000,
    data: payload,
  });

  return NextResponse.json(payload);
}