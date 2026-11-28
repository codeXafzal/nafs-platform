export type PrayerKey = 'FAJR' | 'DHUHR' | 'ASR' | 'MAGHRIB' | 'ISHA';
export type SalahStatus = 'JAMAAT' | 'ONTIME' | 'QAZA' | 'EXCUSED';

export interface RakahUnit {
  id: string;
  label: string;
  rakahs: number;
  category: 'FARZ' | 'MOAKKEDA' | 'SUNNAT' | 'NAFIL';
}

export interface PrayerMeta {
  key: PrayerKey;
  label: string;
  azanField: keyof MasjidRecord;
  jamaatField: keyof MasjidRecord;
  rakahUnits: RakahUnit[];
}

export interface MasjidRecord {
  id?: string;
  osm_id?: string;
  name: string;
  locality?: string;
  lat: number;
  lng: number;
  fajr_azan?: string;
  fajr_jamaat: string;
  zuhr_azan?: string;
  zuhr_jamaat: string;
  asr_azan?: string;
  asr_jamaat: string;
  maghrib_azan?: string;
  maghrib_jamaat: string;
  isha_azan?: string;
  isha_jamaat: string;
  juma_jamaat?: string;
  distance_meters?: number;
  is_board_verified?: boolean;
}

export interface LiveLocationInfo {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  source: 'LIVE_GPS' | 'NETWORK_IP' | 'CITY_SEARCH';
  locationLabel: string;
  cityLabel: string;
  updatedAt: string;
}

export interface LocationWaqt {
  locationLabel: string;
  timezone: string;
  methodName: string;
  school: 'HANAFI' | 'SHAFI';
  timings: {
    Imsak?: string;
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Sunset: string;
    Maghrib: string;
    Isha: string;
    Midnight: string;
    Lastthird: string;
  };
}

export interface SalahLogRecord {
  owner_id: string;
  prayer_date: string;
  prayer_name: PrayerKey;
  status: SalahStatus;
  personal_note?: string;
  completed_units?: string[];
  updated_at: string;
}

export const PRAYERS: PrayerMeta[] = [
  {
    key: 'FAJR',
    label: 'Fajr',
    azanField: 'fajr_azan',
    jamaatField: 'fajr_jamaat',
    rakahUnits: [
      { id: 'fajr_s1', label: '2 Sunnat (Moakkeda)', rakahs: 2, category: 'MOAKKEDA' },
      { id: 'fajr_f', label: '2 Farz', rakahs: 2, category: 'FARZ' },
    ],
  },
  {
    key: 'DHUHR',
    label: 'Zuhr',
    azanField: 'zuhr_azan',
    jamaatField: 'zuhr_jamaat',
    rakahUnits: [
      { id: 'zuhr_s1', label: '4 Sunnat (Moakkeda)', rakahs: 4, category: 'MOAKKEDA' },
      { id: 'zuhr_f', label: '4 Farz', rakahs: 4, category: 'FARZ' },
      { id: 'zuhr_s2', label: '2 Sunnat (Moakkeda)', rakahs: 2, category: 'MOAKKEDA' },
      { id: 'zuhr_n1', label: '2 Nafil', rakahs: 2, category: 'NAFIL' },
    ],
  },
  {
    key: 'ASR',
    label: 'Asr',
    azanField: 'asr_azan',
    jamaatField: 'asr_jamaat',
    rakahUnits: [
      { id: 'asr_s1', label: '4 Sunnat', rakahs: 4, category: 'SUNNAT' },
      { id: 'asr_f', label: '4 Farz', rakahs: 4, category: 'FARZ' },
    ],
  },
  {
    key: 'MAGHRIB',
    label: 'Maghrib',
    azanField: 'maghrib_azan',
    jamaatField: 'maghrib_jamaat',
    rakahUnits: [
      { id: 'mag_f', label: '3 Farz', rakahs: 3, category: 'FARZ' },
      { id: 'mag_s1', label: '2 Sunnat (Moakkeda)', rakahs: 2, category: 'MOAKKEDA' },
      { id: 'mag_n1', label: '2 Nafil', rakahs: 2, category: 'NAFIL' },
    ],
  },
  {
    key: 'ISHA',
    label: 'Isha',
    azanField: 'isha_azan',
    jamaatField: 'isha_jamaat',
    rakahUnits: [
      { id: 'isha_s1', label: '4 Sunnat', rakahs: 4, category: 'SUNNAT' },
      { id: 'isha_f', label: '4 Farz', rakahs: 4, category: 'FARZ' },
      { id: 'isha_s2', label: '2 Sunnat (Moakkeda)', rakahs: 2, category: 'MOAKKEDA' },
      { id: 'isha_n1', label: '2 Nafil', rakahs: 2, category: 'NAFIL' },
      { id: 'isha_w', label: '3 Witr (Moakkeda)', rakahs: 3, category: 'MOAKKEDA' },
      { id: 'isha_n2', label: '2 Nafil', rakahs: 2, category: 'NAFIL' },
    ],
  },
];

export function cleanHHMM(raw: string | undefined): string {
  if (!raw) return '--:--';
  const m = raw.match(/(\d{1,2}:\d{2})/);
  return m ? m[1].padStart(5, '0') : raw;
}

export function getWaqtWindow(waqt: LocationWaqt | null, prayerKey: PrayerKey): { start: string; end: string } {
  if (!waqt) return { start: '--:--', end: '--:--' };
  const t = waqt.timings;
  switch (prayerKey) {
    case 'FAJR':
      return { start: cleanHHMM(t.Fajr), end: cleanHHMM(t.Sunrise) };
    case 'DHUHR':
      return { start: cleanHHMM(t.Dhuhr), end: cleanHHMM(t.Asr) };
    case 'ASR':
      return { start: cleanHHMM(t.Asr), end: cleanHHMM(t.Maghrib) };
    case 'MAGHRIB':
      return { start: cleanHHMM(t.Maghrib), end: cleanHHMM(t.Isha) };
    case 'ISHA':
      return { start: cleanHHMM(t.Isha), end: cleanHHMM(t.Midnight) };
  }
}

export function getActiveWaqtStatus(waqt: LocationWaqt | null): {
  activeLabel: string;
  windowText: string;
  isMakruh: boolean;
} {
  if (!waqt) {
    return { activeLabel: 'Capturing Location...', windowText: 'Tap Capture Location for exact Waqt', isMakruh: false };
  }
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();

  const toMins = (s: string) => {
    const clean = cleanHHMM(s);
    const [h, m] = clean.split(':').map(Number);
    return isNaN(h) || isNaN(m) ? -1 : h * 60 + m;
  };

  const fajr = toMins(waqt.timings.Fajr);
  const sunrise = toMins(waqt.timings.Sunrise);
  const dhuhr = toMins(waqt.timings.Dhuhr);
  const asr = toMins(waqt.timings.Asr);
  const maghrib = toMins(waqt.timings.Maghrib);
  const isha = toMins(waqt.timings.Isha);

  if (cur >= fajr && cur < sunrise) {
    return {
      activeLabel: 'Fajr Waqt Active',
      windowText: `${cleanHHMM(waqt.timings.Fajr)} – ${cleanHHMM(waqt.timings.Sunrise)} (Sunrise)`,
      isMakruh: false,
    };
  }
  if (cur >= sunrise && cur < sunrise + 15) {
    return {
      activeLabel: 'Makruh Window (Sunrise)',
      windowText: `Avoid voluntary prayer until ${cleanHHMM(waqt.timings.Sunrise)} + 15m`,
      isMakruh: true,
    };
  }
  if (cur >= dhuhr - 10 && cur < dhuhr) {
    return {
      activeLabel: 'Makruh Window (Zawal)',
      windowText: `Midday zenith — Zuhr begins at ${cleanHHMM(waqt.timings.Dhuhr)}`,
      isMakruh: true,
    };
  }
  if (cur >= dhuhr && cur < asr) {
    return {
      activeLabel: 'Zuhr Waqt Active',
      windowText: `${cleanHHMM(waqt.timings.Dhuhr)} – ${cleanHHMM(waqt.timings.Asr)}`,
      isMakruh: false,
    };
  }
  if (cur >= asr && cur < maghrib - 12) {
    return {
      activeLabel: 'Asr Waqt Active',
      windowText: `${cleanHHMM(waqt.timings.Asr)} – ${cleanHHMM(waqt.timings.Maghrib)}`,
      isMakruh: false,
    };
  }
  if (cur >= maghrib - 12 && cur < maghrib) {
    return {
      activeLabel: 'Makruh Window (Sunset)',
      windowText: `Sunset approaching — Maghrib begins at ${cleanHHMM(waqt.timings.Maghrib)}`,
      isMakruh: true,
    };
  }
  if (cur >= maghrib && cur < isha) {
    return {
      activeLabel: 'Maghrib Waqt Active',
      windowText: `${cleanHHMM(waqt.timings.Maghrib)} – ${cleanHHMM(waqt.timings.Isha)}`,
      isMakruh: false,
    };
  }
  return {
    activeLabel: 'Isha Waqt Active',
    windowText: `${cleanHHMM(waqt.timings.Isha)} – ${cleanHHMM(waqt.timings.Midnight)} (Midnight)`,
    isMakruh: false,
  };
}

export function getDeviceId(): string {
  if (typeof window === 'undefined') return 'server';
  let id = localStorage.getItem('nafs_device_id');
  if (!id) {
    id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('nafs_device_id', id);
  }
  return id;
}

export function getTodayISO(): string {
  return new Date().toLocaleDateString('en-CA');
}

export function getLast7Days(): { iso: string; dayShort: string; dayNum: string }[] {
  const days: { iso: string; dayShort: string; dayNum: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      iso: d.toLocaleDateString('en-CA'),
      dayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(d.getDate()),
    });
  }
  return days;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateQiblaBearing(lat: number, lng: number): number {
  const lat1 = (lat * Math.PI) / 180;
  const lon1 = (lng * Math.PI) / 180;
  const lat2 = (21.4225 * Math.PI) / 180;
  const lon2 = (39.8262 * Math.PI) / 180;
  const dLon = lon2 - lon1;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function parseBoardMinutes(timeStr: string | undefined, prayerKey: PrayerKey): number | null {
  if (!timeStr) return null;
  const m = timeStr.match(/(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (prayerKey !== 'FAJR' && h < 12) h += 12;
  return h * 60 + min;
}

export function getNextUpcomingSalah(masjid: MasjidRecord | null, waqt: LocationWaqt | null) {
  const now = new Date();
  const curMins = now.getHours() * 60 + now.getMinutes();

  for (const p of PRAYERS) {
    const win = getWaqtWindow(waqt, p.key);
    const jTime = masjid ? (masjid[p.jamaatField] as string | undefined) : undefined;
    const targetTime = jTime || (win.start !== '--:--' ? win.start : undefined);
    const targetMins = parseBoardMinutes(targetTime, p.key);

    if (targetMins !== null && targetMins > curMins) {
      return {
        prayerKey: p.key,
        prayerLabel: p.label,
        minutesLeft: targetMins - curMins,
        jamaatTime: jTime || win.start,
        azanTime: (masjid ? (masjid[p.azanField] as string | undefined) : undefined) || win.start,
        waqtStart: win.start,
        waqtEnd: win.end,
        isMasjidTime: Boolean(masjid?.is_board_verified && jTime),
      };
    }
  }

  const fajrWin = getWaqtWindow(waqt, 'FAJR');
  return {
    prayerKey: 'FAJR' as PrayerKey,
    prayerLabel: 'Fajr (Tomorrow)',
    minutesLeft: null,
    jamaatTime: masjid?.fajr_jamaat || fajrWin.start,
    azanTime: masjid?.fajr_azan || fajrWin.start,
    waqtStart: fajrWin.start,
    waqtEnd: fajrWin.end,
    isMasjidTime: Boolean(masjid?.is_board_verified && masjid?.fajr_jamaat),
  };
}

// Free AI Travel & Masjid Intelligence Engine (Zero API Keys)
export function buildSmartMasjidAdvice(params: {
  locationLabel: string;
  selectedMasjid: MasjidRecord | null;
  nearbyMasjids: MasjidRecord[];
  waqt: LocationWaqt | null;
}): string {
  const { locationLabel, selectedMasjid, nearbyMasjids, waqt } = params;
  const upcoming = getNextUpcomingSalah(selectedMasjid, waqt);
  const nearest = selectedMasjid || nearbyMasjids[0];

  if (!nearest) {
    return `Location locked at ${locationLabel}. ${upcoming.prayerLabel} Waqt window is ${upcoming.waqtStart} – ${upcoming.waqtEnd}. Tap "Capture Live Location" or "Scan Board" to link your nearest Masjid.`;
  }

  const distM = nearest.distance_meters ?? 350;
  const walkMins = Math.max(2, Math.round(distM / 80));
  const prepMins = walkMins + 7; // Wudu + walk buffer

  if (upcoming.minutesLeft !== null) {
    if (upcoming.minutesLeft <= walkMins && nearbyMasjids.length > 1) {
      const second = nearbyMasjids[1];
      return `${nearest.name} (${distM}m, ~${walkMins} min walk) starts in ${upcoming.minutesLeft}m. If you need Wudu first, check ${second.name} (${second.distance_meters ?? 600}m) or pray Sunnat-e-Moakkeda promptly upon arrival.`;
    }
    if (upcoming.minutesLeft <= prepMins) {
      return `Leave now for ${nearest.name} (${distM}m • ~${walkMins} min walk) — ${upcoming.prayerLabel} ${upcoming.isMasjidTime ? "Jama'at" : 'Waqt'} begins in ${upcoming.minutesLeft} mins (${upcoming.jamaatTime}).`;
    }
    return `Nearest Masjid: ${nearest.name} (${distM}m • ~${walkMins} min walk). Start Wudu ${prepMins} mins before ${upcoming.prayerLabel} (${upcoming.jamaatTime}) to arrive calmly for Takbir-e-Ula.`;
  }

  return `Location: ${locationLabel}. Nearest Masjid is ${nearest.name} (${distM}m away). Tomorrow's Fajr window opens at ${upcoming.waqtStart}.`;
}
export const CALCULATION_METHODS = [
  { id: 1, name: 'Islamic University, Karachi' },
  { id: 3, name: 'Muslim World League' },
  { id: 4, name: 'Umm Al-Qura, Makkah' },
  { id: 2, name: 'ISNA (North America)' },
  { id: 5, name: 'Egyptian General Authority' },
];

export function formatTo12HourCompact(hhmm: string): string {
  const clean = cleanHHMM(hhmm);
  if (clean === '--:--') return '--:--';
  const [hStr, mStr] = clean.split(':');
  const h24 = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h24) || isNaN(m)) return clean;
  const suffix = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

export interface PrayerCardItem {
  key: PrayerKey;
  label: string;
  time24: string;
  time12: string;
  isNow: boolean;
  isNext: boolean;
  countdownText: string;
}

export function buildFivePrayerCards(waqt: LocationWaqt | null): PrayerCardItem[] {
  const now = new Date();
  const curMins = now.getHours() * 60 + now.getMinutes();

  const items = PRAYERS.map((p) => {
    const win = getWaqtWindow(waqt, p.key);
    const [h, m] = win.start.split(':').map(Number);
    const startMins = isNaN(h) || isNaN(m) ? -1 : h * 60 + m;
    return {
      key: p.key,
      label: p.label === 'Zuhr' ? 'Zuhr' : p.label,
      time24: win.start,
      time12: formatTo12HourCompact(win.start),
      startMins,
    };
  });

  // Determine which prayer is currently active ("Now") and which is next
  let activeIdx = -1;
  let nextIdx = -1;

  for (let i = 0; i < items.length; i++) {
    if (items[i].startMins !== -1 && curMins >= items[i].startMins) {
      activeIdx = i;
    }
  }

  for (let i = 0; i < items.length; i++) {
    if (items[i].startMins !== -1 && items[i].startMins > curMins) {
      nextIdx = i;
      break;
    }
  }
  if (nextIdx === -1 && items[0].startMins !== -1) {
    nextIdx = 0; // Next prayer is tomorrow's Fajr
  }

  return items.map((item, idx) => {
    let countdownText = '';
    if (idx === nextIdx && item.startMins !== -1) {
      let diff = item.startMins - curMins;
      if (diff <= 0) diff += 1440;
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      countdownText = hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
    }
    return {
      key: item.key,
      label: item.label,
      time24: item.time24,
      time12: item.time12,
      isNow: idx === activeIdx,
      isNext: idx === nextIdx,
      countdownText,
    };
  });
}