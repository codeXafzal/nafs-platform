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
    if (res.ok) return await res.json();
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

  try {
    const directUrl = cityAddress
      ? `https://api.aladhan.com/v1/timingsByAddress/${dateStr}?address=${encodeURIComponent(cityAddress)}&school=${schoolCode}&method=${methodId}`
      : `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${lat}&longitude=${lng}&school=${schoolCode}&method=${methodId}`;
    const res = await fetch(directUrl);
    if (res.ok) {
      const rawJson = await res.json();
      if (rawJson?.data?.timings) {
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
    }
  } catch {}
  return null;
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
  for (const m of localSaved) mergedMap.set(m.name.toLowerCase(), m);
  for (const osm of osmMasjids) {
    const key = osm.name.toLowerCase();
    if (!mergedMap.has(key)) mergedMap.set(key, osm);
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
            completed_units: localUnits[r.prayer_name] || localMap[r.prayer_name]?.completed_units || r.completed_units || [],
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

// 100% Free Zero-Key AlQuran Cloud API (No API keys or OAuth needed)
const FREE_TRANSLATION_EDITIONS = [
  { id: 131, edition: 'en.sahih', name: 'Saheeh International', author_name: 'Saheeh International', language_name: 'english' },
  { id: 20, edition: 'en.pickthall', name: 'Marmaduke Pickthall', author_name: 'Pickthall', language_name: 'english' },
  { id: 22, edition: 'en.yusufali', name: 'Abdullah Yusuf Ali', author_name: 'Yusuf Ali', language_name: 'english' },
  { id: 97, edition: 'ur.jalandhry', name: 'Fateh Muhammad Jalandhry', author_name: 'Jalandhry', language_name: 'urdu' },
  { id: 122, edition: 'hi.hindi', name: 'Suhel Farooq Khan', author_name: 'Suhel Farooq Khan', language_name: 'hindi' },
  { id: 161, edition: 'bn.bengali', name: 'Muhiuddin Khan', author_name: 'Muhiuddin Khan', language_name: 'bengali' },
  { id: 133, edition: 'ta.tamil', name: 'Jan Turst Foundation', author_name: 'Jan Turst', language_name: 'tamil' },
  { id: 80, edition: 'ml.abdulhameed', name: 'Abdul Hameed & Parappoor', author_name: 'Abdul Hameed', language_name: 'malayalam' },
];

const FREE_RECITER_EDITIONS: Record<number, string> = {
  7: 'ar.alafasy',
  2: 'ar.abdulbasitmurattal',
  6: 'ar.husary',
  9: 'ar.minshawi',
};

export async function apiGetQuranChapters() {
  const res = await fetch('https://api.alquran.cloud/v1/surah');
  const json = await res.json();
  const list = Array.isArray(json?.data) ? json.data : [];
  return {
    chapters: list.map((s: {
      number: number;
      englishName: string;
      name: string;
      numberOfAyahs: number;
      revelationType: string;
      englishNameTranslation: string;
    }) => ({
      id: s.number,
      name_simple: s.englishName,
      name_arabic: s.name,
      verses_count: s.numberOfAyahs,
      revelation_place: s.revelationType?.toLowerCase() === 'medinan' ? 'madinah' : 'makkah',
      revelation_order: s.number,
      translated_name: { name: s.englishNameTranslation },
    })),
  };
}

export async function apiGetQuranResources() {
  return {
    translations: FREE_TRANSLATION_EDITIONS,
    tafsirs: [
      { id: 169, name: 'Tafsir Al-Muyassar (Arabic)', author_name: 'King Fahd Complex', language_name: 'arabic' },
      { id: 170, name: 'Tafheem-ul-Quran Notes', author_name: 'Abul Ala Maududi', language_name: 'english' },
    ],
  };
}

export async function apiGetSurahVerses(
  chapterId: number,
  translationIds: number[] = [131],
  reciterId: number = 7
) {
  const audioEdition = FREE_RECITER_EDITIONS[reciterId] || 'ar.alafasy';
  const trEditions = translationIds
    .map((id) => FREE_TRANSLATION_EDITIONS.find((e) => e.id === id)?.edition || 'en.sahih')
    .filter((v, i, arr) => arr.indexOf(v) === i);

  const editionsQuery = ['quran-uthmani', audioEdition, ...trEditions].join(',');
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${chapterId}/editions/${editionsQuery}`);
  const json = await res.json();
  const blocks = Array.isArray(json?.data) ? json.data : [];

  const arabicBlock = blocks[0]?.ayahs || [];
  const audioBlock = blocks[1]?.ayahs || [];
  const translationBlocks = blocks.slice(2);

  const verses = arabicBlock.map((ayah: { numberInSurah: number; text: string }, idx: number) => ({
    verse_key: `${chapterId}:${ayah.numberInSurah}`,
    text_uthmani: ayah.text,
    text_indopak: ayah.text,
    audio: audioBlock[idx]?.audio ? { url: audioBlock[idx].audio } : undefined,
    translations: translationBlocks.map((tb: { edition?: { name?: string }; ayahs?: { text?: string }[] }, tIdx: number) => ({
      resource_id: translationIds[tIdx] || 131,
      resource_name: tb.edition?.name || 'Translation',
      text: tb.ayahs?.[idx]?.text || '',
    })),
  }));

  return { verses };
}

export async function apiGetAyahTafseer(verseKey: string, tafsirId: number = 169): Promise<string> {
  const edition = tafsirId === 170 ? 'en.maududi' : 'ar.muyassar';
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/ayah/${encodeURIComponent(verseKey)}/${edition}`);
    if (res.ok) {
      const json = await res.json();
      if (json?.data?.text) return `<p>${json.data.text}</p>`;
    }
  } catch {}
  return 'Tafseer commentary unavailable for this Ayah.';
}

export async function apiGetHadith(book: string, num: number) {
  const [enRes, arRes] = await Promise.all([
    fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-${book}/${num}.min.json`),
    fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-${book}/${num}.min.json`),
  ]);
  return {
    english: await enRes.json(),
    arabic: arRes.ok ? await arRes.json() : null,
  };
}