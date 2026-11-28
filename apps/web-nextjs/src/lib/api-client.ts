import { cleanHHMM, haversineKm, LocationWaqt, MasjidRecord, SalahLogRecord } from './islamic-core';

export const GO_API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '');

export interface DiscoveredLocationResponse {
  locationLabel: string;
  cityLabel: string;
  fullAddress: string;
  nearbyMasjids: {
    osm_id: string;
    name: string;
    locality: string;
    lat: number;
    lng: number;
    distance_meters: number;
  }[];
}

export async function apiDiscoverLocationAndMasjids(
  lat: number,
  lng: number,
  radius: number = 3000
): Promise<DiscoveredLocationResponse> {
  try {
    const res = await fetch(`/api/location/discover?lat=${lat}&lng=${lng}&radius=${radius}`);
    if (res.ok) {
      return await res.json();
    }
  } catch {}
  return {
    locationLabel: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    cityLabel: 'Current Location',
    fullAddress: '',
    nearbyMasjids: [],
  };
}

export async function apiGetLocationWaqt(
  lat: number,
  lng: number,
  school: 'HANAFI' | 'SHAFI' = 'HANAFI',
  cityAddress?: string,
  methodId: number = 1
): Promise<LocationWaqt | null> {
  const schoolCode = school === 'HANAFI' ? '1' : '0';
  const dateStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

  let rawJson: {
    data?: {
      timings?: LocationWaqt['timings'];
      meta?: { timezone?: string; method?: { name?: string } };
    };
  } | null = null;

  try {
    const query = cityAddress
      ? `address=${encodeURIComponent(cityAddress)}&school=${schoolCode}&method=${methodId}`
      : `lat=${lat}&lng=${lng}&school=${schoolCode}&method=${methodId}`;
    const res = await fetch(`${GO_API}/api/v1/waqt?${query}`);
    if (res.ok) rawJson = await res.json();
  } catch {}

  if (!rawJson?.data?.timings) {
    try {
      const directUrl = cityAddress
        ? `https://api.aladhan.com/v1/timingsByAddress/${dateStr}?address=${encodeURIComponent(cityAddress)}&school=${schoolCode}&method=${methodId}`
        : `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${lat}&longitude=${lng}&school=${schoolCode}&method=${methodId}`;
      const fallback = await fetch(directUrl);
      if (fallback.ok) rawJson = await fallback.json();
    } catch {}
  }

  if (!rawJson?.data?.timings) return null;

  const tz = rawJson.data.meta?.timezone || 'Local Time';
  const cleanCity = cityAddress || tz.split('/').pop()?.replace(/_/g, ' ') || 'Current GPS Location';

  return {
    locationLabel: cleanCity,
    timezone: tz,
    methodName: rawJson.data.meta?.method?.name || 'Islamic University, Karachi',
    school,
    timings: rawJson.data.timings,
  };
}

export async function apiGetNearbyMasjids(
  lat: number,
  lng: number,
  waqt: LocationWaqt | null
): Promise<MasjidRecord[]> {
  const localSaved: MasjidRecord[] = JSON.parse(localStorage.getItem('nafs_masjids') || '[]').map(
    (m: MasjidRecord) => ({
      ...m,
      is_board_verified: true,
      distance_meters: Math.round(haversineKm(lat, lng, m.lat, m.lng) * 1000),
    })
  );

  let backendMasjids: MasjidRecord[] = [];
  try {
    const res = await fetch(`${GO_API}/api/v1/masjids/nearby?lat=${lat}&lng=${lng}&radius=5000`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        backendMasjids = data.map((m: MasjidRecord) => ({
          ...m,
          is_board_verified: true,
          distance_meters: m.distance_meters ?? Math.round(haversineKm(lat, lng, m.lat, m.lng) * 1000),
        }));
      }
    }
  } catch {}

  const discovered = await apiDiscoverLocationAndMasjids(lat, lng, 3000);
  const osmMasjids: MasjidRecord[] = discovered.nearbyMasjids.map((osm) => ({
    id: osm.osm_id,
    osm_id: osm.osm_id,
    name: osm.name,
    locality: osm.locality,
    lat: osm.lat,
    lng: osm.lng,
    fajr_azan: waqt ? cleanHHMM(waqt.timings.Fajr) : '--:--',
    fajr_jamaat: waqt ? cleanHHMM(waqt.timings.Fajr) : '--:--',
    zuhr_azan: waqt ? cleanHHMM(waqt.timings.Dhuhr) : '--:--',
    zuhr_jamaat: waqt ? cleanHHMM(waqt.timings.Dhuhr) : '--:--',
    asr_azan: waqt ? cleanHHMM(waqt.timings.Asr) : '--:--',
    asr_jamaat: waqt ? cleanHHMM(waqt.timings.Asr) : '--:--',
    maghrib_azan: waqt ? cleanHHMM(waqt.timings.Maghrib) : '--:--',
    maghrib_jamaat: waqt ? cleanHHMM(waqt.timings.Maghrib) : '--:--',
    isha_azan: waqt ? cleanHHMM(waqt.timings.Isha) : '--:--',
    isha_jamaat: waqt ? cleanHHMM(waqt.timings.Isha) : '--:--',
    juma_jamaat: waqt ? cleanHHMM(waqt.timings.Dhuhr) : '--:--',
    distance_meters: osm.distance_meters,
    is_board_verified: false,
  }));

  const mergedMap = new Map<string, MasjidRecord>();
  for (const m of [...localSaved, ...backendMasjids]) {
    mergedMap.set(m.name.toLowerCase(), m);
  }
  for (const osm of osmMasjids) {
    const key = osm.name.toLowerCase();
    if (!mergedMap.has(key)) {
      mergedMap.set(key, osm);
    }
  }

  return Array.from(mergedMap.values()).sort(
    (a, b) => (a.distance_meters ?? 99999) - (b.distance_meters ?? 99999)
  );
}

export async function apiPublishMasjid(record: MasjidRecord): Promise<MasjidRecord> {
  const existing: MasjidRecord[] = JSON.parse(localStorage.getItem('nafs_masjids') || '[]');
  const savedRecord: MasjidRecord = {
    ...record,
    id: record.id || `masjid-${Date.now()}`,
    is_board_verified: true,
    distance_meters: 0,
  };

  const filtered = existing.filter((m) => m.name.toLowerCase() !== savedRecord.name.toLowerCase());
  localStorage.setItem('nafs_masjids', JSON.stringify([savedRecord, ...filtered]));

  try {
    const res = await fetch('/api/masjids', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(savedRecord),
    });
    if (res.ok) {
      const created = await res.json();
      if (created?.id) return { ...savedRecord, id: created.id };
    }
  } catch {}

  try {
    await fetch(`${GO_API}/api/v1/masjids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(savedRecord),
    });
  } catch {}

  return savedRecord;
}

export async function apiGetSalahLogs(ownerId: string, date: string): Promise<Record<string, SalahLogRecord>> {
  const key = `nafs_salah_${ownerId}_${date}`;
  const unitsKey = `nafs_units_${ownerId}_${date}`;
  const localMap: Record<string, SalahLogRecord> = JSON.parse(localStorage.getItem(key) || '{}');
  const localUnits: Record<string, string[]> = JSON.parse(localStorage.getItem(unitsKey) || '{}');

  try {
    const res = await fetch(`/api/salah?owner_id=${encodeURIComponent(ownerId)}&date=${encodeURIComponent(date)}`);
    if (res.ok) {
      const rows: SalahLogRecord[] = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        rows.forEach((r) => {
          localMap[r.prayer_name] = {
            ...r,
            completed_units:
              localUnits[r.prayer_name] ||
              localMap[r.prayer_name]?.completed_units ||
              r.completed_units ||
              [],
          };
        });
        localStorage.setItem(key, JSON.stringify(localMap));
      }
    }
  } catch {}

  return localMap;
}

export async function apiSaveSalahLog(record: SalahLogRecord): Promise<void> {
  const key = `nafs_salah_${record.owner_id}_${record.prayer_date}`;
  const unitsKey = `nafs_units_${record.owner_id}_${record.prayer_date}`;

  const existing = JSON.parse(localStorage.getItem(key) || '{}');
  existing[record.prayer_name] = record;
  localStorage.setItem(key, JSON.stringify(existing));

  if (record.completed_units) {
    const existingUnits = JSON.parse(localStorage.getItem(unitsKey) || '{}');
    existingUnits[record.prayer_name] = record.completed_units;
    localStorage.setItem(unitsKey, JSON.stringify(existingUnits));
  }

  try {
    await fetch('/api/salah', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
  } catch {}
}

export async function apiGetQuranChapters() {
  try {
    const res = await fetch(`${GO_API}/api/v1/quran/chapters`);
    if (res.ok) return res.json();
  } catch {}
  const fallback = await fetch('https://api.quran.com/api/v4/chapters?language=en');
  return fallback.json();
}

export async function apiGetQuranResources() {
  try {
    const res = await fetch(`${GO_API}/api/v1/quran/resources`);
    if (res.ok) {
      const data = await res.json();
      return {
        translations: data?.translations?.translations || [],
        tafsirs: data?.tafsirs?.tafsirs || [],
      };
    }
  } catch {}

  const [trRes, tfRes] = await Promise.all([
    fetch('https://api.quran.com/api/v4/resources/translations?language=en'),
    fetch('https://api.quran.com/api/v4/resources/tafsirs?language=en'),
  ]);
  const trJson = trRes.ok ? await trRes.json() : { translations: [] };
  const tfJson = tfRes.ok ? await tfRes.json() : { tafsirs: [] };
  return {
    translations: trJson.translations || [],
    tafsirs: tfJson.tafsirs || [],
  };
}

export async function apiGetSurahVerses(
  chapterId: number,
  translationIds: number[] = [131],
  reciterId: number = 7
) {
  const trParam = translationIds.length > 0 ? translationIds.join(',') : '131';
  try {
    const res = await fetch(
      `${GO_API}/api/v1/quran/chapters/${chapterId}?translations=${trParam}&audio=${reciterId}`
    );
    if (res.ok) return res.json();
  } catch {}

  const fallback = await fetch(
    `https://api.quran.com/api/v4/verses/by_chapter/${chapterId}?language=en&words=true&word_fields=text_uthmani,text_indopak&translations=${trParam}&translation_fields=resource_name&audio=${reciterId}&fields=text_uthmani,text_indopak&per_page=300`
  );
  return fallback.json();
}

export async function apiGetAyahTafseer(verseKey: string, tafsirId: number = 169): Promise<string> {
  try {
    const res = await fetch(`${GO_API}/api/v1/quran/tafsir/${tafsirId}/${encodeURIComponent(verseKey)}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.tafsir?.text) return data.tafsir.text;
    }
  } catch {}

  const fallback = await fetch(
    `https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_ayah/${encodeURIComponent(verseKey)}`
  );
  if (fallback.ok) {
    const data = await fallback.json();
    if (data?.tafsir?.text) return data.tafsir.text;
  }
  return 'Tafseer unavailable for this Ayah.';
}

export async function apiGetHadith(book: string, num: number) {
  try {
    const res = await fetch(`${GO_API}/api/v1/hadith/${book}/${num}`);
    if (res.ok) return res.json();
  } catch {}

  const [enRes, arRes] = await Promise.all([
    fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-${book}/${num}.min.json`),
    fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${book}/${num}.min.json`),
  ]);
  return {
    english: await enRes.json(),
    arabic: arRes.ok ? await arRes.json() : null,
  };
}