'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  BookMarked,
  BookOpen,
  Camera,
  Check,
  Clock,
  Compass,
  Download,
  Globe,
  Landmark,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Sparkles,
  ScrollText,
} from 'lucide-react';
import {
  buildSmartMasjidAdvice,
  getActiveWaqtStatus,
  getDeviceId,
  getLast7Days,
  getNextUpcomingSalah,
  getTodayISO,
  getWaqtWindow,
  LiveLocationInfo,
  LocationWaqt,
  MasjidRecord,
  parseBoardMinutes,
  PRAYERS,
  PrayerKey,
  SalahLogRecord,
  SalahStatus,
} from '@/lib/islamic-core';
import {
  apiDiscoverLocationAndMasjids,
  apiGetLocationWaqt,
  apiGetNearbyMasjids,
  apiGetSalahLogs,
  apiSaveSalahLog,
} from '@/lib/api-client';
import { MasjidScannerModal } from '@/components/MasjidScannerModal';
import { PrayerTimingsHero } from '@/components/PrayerTimingsHero';
import { SeerahBiographyView } from '@/components/SeerahBiographyView';
import { QuranView } from '@/components/QuranView';
import { HadithLibraryView } from '@/components/HadithLibraryView';
import { GuideAction, TopNavDrawerAndGuide } from '@/components/TopNavDrawerAndGuide';
import { DhikrQiblaView } from '@/components/DhikrQiblaView';

type TabId = 'salah' | 'quran' | 'hadith' | 'seerah' | 'dhikr';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function NafsApp() {
  const [activeTab, setActiveTab] = useState<TabId>('salah');
  const [quranNavState, setQuranNavState] = useState<{ surah?: number; mode?: 'map' | 'reader' | 'study' }>({});
  const [hadithNavState, setHadithNavState] = useState<{ book?: string; num?: number }>({});
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());

  // Real-Time Location State
  const [liveLoc, setLiveLoc] = useState<LiveLocationInfo>({
    lat: 12.9716,
    lng: 77.5946,
    source: 'NETWORK_IP',
    locationLabel: 'Detecting live location...',
    cityLabel: 'Bengaluru',
    updatedAt: new Date().toISOString(),
  });
  const [capturingLoc, setCapturingLoc] = useState(false);

  // Global Waqt State
  const [waqt, setWaqt] = useState<LocationWaqt | null>(null);
  const [fiqhSchool, setFiqhSchool] = useState<'HANAFI' | 'SHAFI'>('HANAFI');
  const [methodId, setMethodId] = useState<number>(1);
  const [citySearchOpen, setCitySearchOpen] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [customCityQuery, setCustomCityQuery] = useState<string | undefined>(undefined);

  // Nearby Masjids Radar & Scanner Prefill
  const [masjids, setMasjids] = useState<MasjidRecord[]>([]);
  const [selectedMasjid, setSelectedMasjid] = useState<MasjidRecord | null>(null);
  const [scannerPrefill, setScannerPrefill] = useState<MasjidRecord | null>(null);

  // Automatic Every-Salah Reminder Engine
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [leadMinutes, setLeadMinutes] = useState<number>(15);
  const firedAlertsRef = useRef<Set<string>>(new Set());

  const [weekLogs, setWeekLogs] = useState<Record<string, Record<string, SalahLogRecord>>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  const [scannerOpen, setScannerOpen] = useState(false);
  const [clockText, setClockText] = useState('--:--');
  const [hijriText, setHijriText] = useState('1448 AH');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toast, setToast] = useState('');

  const last7Days = getLast7Days();
  const activeDayLogs = weekLogs[selectedDate] || {};

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  // Core Real-Time Location Capture Function (GPS -> Free IP Fallback -> Reverse Geocode -> Nearby Masjids)
  const captureLiveLocation = useCallback(async (manualTrigger: boolean = false) => {
    setCapturingLoc(true);
    setCustomCityQuery(undefined);

    const resolveFromCoords = async (
      lat: number,
      lng: number,
      source: 'LIVE_GPS' | 'NETWORK_IP',
      accuracy?: number
    ) => {
      const discovered = await apiDiscoverLocationAndMasjids(lat, lng, 3000);
      const nextLoc: LiveLocationInfo = {
        lat,
        lng,
        accuracyMeters: accuracy ? Math.round(accuracy) : undefined,
        source,
        locationLabel: discovered.locationLabel,
        cityLabel: discovered.cityLabel,
        updatedAt: new Date().toISOString(),
      };
      setLiveLoc(nextLoc);
      localStorage.setItem('nafs_last_loc', JSON.stringify(nextLoc));
      setCapturingLoc(false);
      if (manualTrigger) {
        showToast(`Location locked: ${discovered.locationLabel}`);
      }
    };

    const fallbackToIpLocation = async () => {
      try {
        const ipRes = await fetch('https://ipwho.is/');
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          if (ipData.success && typeof ipData.latitude === 'number' && typeof ipData.longitude === 'number') {
            await resolveFromCoords(ipData.latitude, ipData.longitude, 'NETWORK_IP');
            return;
          }
        }
      } catch {}

      const cachedRaw = localStorage.getItem('nafs_last_loc');
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as LiveLocationInfo;
        setLiveLoc(cached);
      }
      setCapturingLoc(false);
      if (manualTrigger) {
        showToast('Enable browser Location permission for exact street-level GPS');
      }
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolveFromCoords(pos.coords.latitude, pos.coords.longitude, 'LIVE_GPS', pos.coords.accuracy);
        },
        () => {
          fallbackToIpLocation();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
      );
    } else {
      await fallbackToIpLocation();
    }
  }, []);

  // Automatically capture real-time location on startup + watch movement
  useEffect(() => {
    captureLiveLocation(false);

    let watchId: number | null = null;
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setLiveLoc((prev) => {
            const moved =
              Math.abs(pos.coords.latitude - prev.lat) > 0.002 ||
              Math.abs(pos.coords.longitude - prev.lng) > 0.002;
            if (!moved && prev.source === 'LIVE_GPS') return prev;
            apiDiscoverLocationAndMasjids(pos.coords.latitude, pos.coords.longitude, 3000).then((d) => {
              setLiveLoc({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracyMeters: Math.round(pos.coords.accuracy),
                source: 'LIVE_GPS',
                locationLabel: d.locationLabel,
                cityLabel: d.cityLabel,
                updatedAt: new Date().toISOString(),
              });
            });
            return prev;
          });
        },
        () => {},
        { enableHighAccuracy: false, maximumAge: 60000 }
      );
    }

    return () => {
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [captureLiveLocation]);

  useEffect(() => {
    const savedPref = localStorage.getItem('nafs_reminders_on') === 'true';
    const savedLead = Number(localStorage.getItem('nafs_reminder_lead') || '15');
    if (savedPref && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      setRemindersEnabled(true);
    }
    if ([5, 10, 15, 20].includes(savedLead)) setLeadMinutes(savedLead);

    const installHandler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', installHandler);
    return () => window.removeEventListener('beforeinstallprompt', installHandler);
  }, []);

  // Live Clock & Automatic Every-Salah Notification Scheduler
  useEffect(() => {
    const playSoftChime = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(528, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.1);
      } catch {}
    };

    const triggerAlert = (id: string, title: string, body: string) => {
      if (firedAlertsRef.current.has(id)) return;
      firedAlertsRef.current.add(id);
      playSoftChime();
      showToast(`${title}: ${body}`);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/icon-192.png' });
      }
    };

    const tick = () => {
      const now = new Date();
      setClockText(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      try {
        setHijriText(
          new Intl.DateTimeFormat('en-TN-u-ca-islamic', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }).format(now)
        );
      } catch {}

      if (!remindersEnabled) return;
      const curMins = now.getHours() * 60 + now.getMinutes();
      const todayKey = getTodayISO();

      for (const p of PRAYERS) {
        const win = getWaqtWindow(waqt, p.key);
        const startMins = parseBoardMinutes(win.start, p.key);
        if (startMins !== null && curMins === startMins) {
          triggerAlert(
            `${todayKey}_${p.key}_start`,
            `${p.label} Waqt Started`,
            `Window: ${win.start} – ${win.end} (${liveLoc.locationLabel})`
          );
        }

        const jTime = selectedMasjid ? (selectedMasjid[p.jamaatField] as string | undefined) : undefined;
        const jMins = parseBoardMinutes(jTime, p.key);
        if (jMins !== null && curMins === jMins - leadMinutes) {
          triggerAlert(
            `${todayKey}_${p.key}_jamaat`,
            `${p.label} Jama'at in ${leadMinutes} mins`,
            `${selectedMasjid?.name || 'Masjid'} Jama'at is at ${jTime}. Time for Wudu.`
          );
        }
      }
    };

    tick();
    const timer = setInterval(tick, 15000);
    return () => clearInterval(timer);
  }, [remindersEnabled, leadMinutes, waqt, selectedMasjid, liveLoc.locationLabel]);

  // Load Exact Location Waqt & Nearby Masjids whenever live coordinates or Fiqh school change
  useEffect(() => {
    let active = true;
    apiGetLocationWaqt(liveLoc.lat, liveLoc.lng, fiqhSchool, customCityQuery, methodId).then((fetchedWaqt) => {
      if (!active) return;
      if (fetchedWaqt) setWaqt(fetchedWaqt);

      apiGetNearbyMasjids(liveLoc.lat, liveLoc.lng, fetchedWaqt).then((nearbyList) => {
        if (!active) return;
        setMasjids(nearbyList);
        setSelectedMasjid((prev) => {
          if (prev) {
            const refreshed = nearbyList.find((m) => m.name.toLowerCase() === prev.name.toLowerCase());
            if (refreshed) return refreshed;
          }
          return nearbyList[0] || null;
        });
      });
    });
    return () => { active = false; };
  }, [liveLoc.lat, liveLoc.lng, fiqhSchool, customCityQuery, methodId]);

  // Load 7-Day Salah Chart
  useEffect(() => {
    const ownerId = getDeviceId();
    Promise.all(
      last7Days.map(async (d) => {
        const dayData = await apiGetSalahLogs(ownerId, d.iso);
        const localUnitsRaw = localStorage.getItem(`nafs_units_${ownerId}_${d.iso}`);
        if (localUnitsRaw) {
          const parsedUnits: Record<string, string[]> = JSON.parse(localUnitsRaw);
          Object.keys(parsedUnits).forEach((pKey) => {
            if (dayData[pKey]) {
              dayData[pKey].completed_units = parsedUnits[pKey];
            } else {
              dayData[pKey] = {
                owner_id: ownerId,
                prayer_date: d.iso,
                prayer_name: pKey as PrayerKey,
                status: 'ONTIME',
                completed_units: parsedUnits[pKey],
                updated_at: new Date().toISOString(),
              };
            }
          });
        }
        return { iso: d.iso, data: dayData };
      })
    ).then((results) => {
      const merged: Record<string, Record<string, SalahLogRecord>> = {};
      results.forEach((r) => {
        merged[r.iso] = r.data;
      });
      setWeekLogs(merged);
    });
  }, []);

  useEffect(() => {
    const initialNotes: Record<string, string> = {};
    Object.values(activeDayLogs).forEach((item) => {
      if (item.personal_note) initialNotes[item.prayer_name] = item.personal_note;
    });
    setNotes(initialNotes);
  }, [selectedDate, weekLogs]);

  const toggleAllSalahReminders = async () => {
    if (remindersEnabled) {
      setRemindersEnabled(false);
      localStorage.setItem('nafs_reminders_on', 'false');
      showToast('Salah reminders paused');
      return;
    }
    if (!('Notification' in window)) {
      showToast('Browser notifications unavailable');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setRemindersEnabled(true);
      localStorage.setItem('nafs_reminders_on', 'true');
      showToast(`Armed automatic alerts for all 5 Salah (${leadMinutes}m before Jama'at + Waqt start)`);
    } else {
      showToast('Please allow notifications in browser settings');
    }
  };

  const handleGlobalCitySearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cityInput.trim();
    if (!trimmed) {
      setCustomCityQuery(undefined);
      setCitySearchOpen(false);
      return;
    }
    setCustomCityQuery(trimmed);
    setCitySearchOpen(false);
    showToast(`Loaded exact Waqt timings for ${trimmed}`);
  };

  const persistUnitsLocally = (ownerId: string, dateIso: string, prayerKey: PrayerKey, units: string[]) => {
    const key = `nafs_units_${ownerId}_${dateIso}`;
    const existing = JSON.parse(localStorage.getItem(key) || '{}');
    existing[prayerKey] = units;
    localStorage.setItem(key, JSON.stringify(existing));
  };

  const handleLogSalah = async (prayerKey: PrayerKey, status: SalahStatus) => {
    const ownerId = getDeviceId();
    const prevUnits = activeDayLogs[prayerKey]?.completed_units || [];
    const farzUnit = PRAYERS.find((p) => p.key === prayerKey)?.rakahUnits.find((u) => u.category === 'FARZ');
    const updatedUnits =
      (status === 'JAMAAT' || status === 'ONTIME') && farzUnit && !prevUnits.includes(farzUnit.id)
        ? [...prevUnits, farzUnit.id]
        : prevUnits;

    const record: SalahLogRecord = {
      owner_id: ownerId,
      prayer_date: selectedDate,
      prayer_name: prayerKey,
      status,
      personal_note: notes[prayerKey]?.trim() || undefined,
      completed_units: updatedUnits,
      updated_at: new Date().toISOString(),
    };

    persistUnitsLocally(ownerId, selectedDate, prayerKey, updatedUnits);
    setWeekLogs((prev) => ({
      ...prev,
      [selectedDate]: { ...(prev[selectedDate] || {}), [prayerKey]: record },
    }));
    showToast(`Saved ${prayerKey}`);
    await apiSaveSalahLog(record);
  };

  const toggleRakahUnit = async (prayerKey: PrayerKey, unitId: string) => {
    const ownerId = getDeviceId();
    const existing = activeDayLogs[prayerKey];
    const currentUnits = existing?.completed_units || [];
    const nextUnits = currentUnits.includes(unitId)
      ? currentUnits.filter((id) => id !== unitId)
      : [...currentUnits, unitId];

    const status: SalahStatus = existing?.status || 'ONTIME';
    const record: SalahLogRecord = {
      owner_id: ownerId,
      prayer_date: selectedDate,
      prayer_name: prayerKey,
      status,
      personal_note: notes[prayerKey]?.trim() || existing?.personal_note,
      completed_units: nextUnits,
      updated_at: new Date().toISOString(),
    };

    persistUnitsLocally(ownerId, selectedDate, prayerKey, nextUnits);
    setWeekLogs((prev) => ({
      ...prev,
      [selectedDate]: { ...(prev[selectedDate] || {}), [prayerKey]: record },
    }));
    await apiSaveSalahLog(record);
  };

  const handleInstallWebApk = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstallPrompt(null);
  };

  const upcomingSalah = getNextUpcomingSalah(selectedMasjid, waqt);
  const activeWaqtStatus = getActiveWaqtStatus(waqt);
  const smartAdvice = buildSmartMasjidAdvice({
    locationLabel: customCityQuery || liveLoc.locationLabel,
    selectedMasjid,
    nearbyMasjids: masjids,
    waqt,
  });

  const completedCount = PRAYERS.filter(
    (p) => activeDayLogs[p.key]?.status === 'JAMAAT' || activeDayLogs[p.key]?.status === 'ONTIME'
  ).length;

  const allMoakkedaIds = PRAYERS.flatMap((p) =>
    p.rakahUnits.filter((u) => u.category === 'MOAKKEDA').map((u) => u.id)
  );
  const completedMoakkedaCount = PRAYERS.reduce((sum, p) => {
    const units = activeDayLogs[p.key]?.completed_units || [];
    return sum + p.rakahUnits.filter((u) => u.category === 'MOAKKEDA' && units.includes(u.id)).length;
  }, 0);

  return (
    <div className="mx-auto min-h-screen max-w-lg px-4 pb-24 pt-4">
      <TopNavDrawerAndGuide
        activeTab={activeTab}
        onNavigate={(action: GuideAction) => {
          setActiveTab(action.tab);
          if (action.tab === 'quran') {
            setQuranNavState({ surah: action.surahId, mode: action.quranMode });
          }
          if (action.tab === 'hadith') {
            setHadithNavState({ book: action.hadithBook, num: action.hadithNum });
          }
        }}
      />

      {/* Editorial Top Header */}
      <header className="mb-4 flex items-center justify-between border-b border-[#252932] pb-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-xl font-bold tracking-tight text-[#f3f0e8]">NAfs</h1>
            <button
              onClick={() => setCitySearchOpen((o) => !o)}
              className="inline-flex max-w-[190px] items-center gap-1 truncate rounded-md border border-[#252932] bg-[#161920] px-2 py-0.5 text-[11px] font-medium text-[#a7d7c5]"
              title="Switch city or use live GPS"
            >
              <Globe className="h-3 w-3 shrink-0 text-[#529984]" />
              <span className="truncate">{customCityQuery || liveLoc.locationLabel}</span>
            </button>
          </div>
          <p className="mt-0.5 text-xs text-[#c8a265]">{hijriText}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {installPrompt && (
            <button
              onClick={handleInstallWebApk}
              className="inline-flex items-center gap-1 rounded-lg border border-[#3d7a68] bg-[#1e2c29] px-2.5 py-1 text-xs font-medium text-[#a7d7c5]"
            >
              <Download className="h-3.5 w-3.5" /> Install
            </button>
          )}
          <div className="text-right">
            <div className="text-sm font-semibold text-[#f3f0e8] tabular-nums">{clockText}</div>
            <div className="text-[11px] text-[#9ca3af]">{fiqhSchool === 'HANAFI' ? 'Hanafi' : 'Shafi'} Waqt</div>
          </div>
        </div>
      </header>

      {/* Global Location / City Switcher Bar */}
      {citySearchOpen && (
        <form onSubmit={handleGlobalCitySearch} className="mb-4 rounded-xl border border-[#252932] bg-[#161920] p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#f3f0e8]">Global Salah Timings by Location</span>
            <button
              type="button"
              onClick={() => setFiqhSchool((s) => (s === 'HANAFI' ? 'SHAFI' : 'HANAFI'))}
              className="rounded border border-[#252932] bg-[#0f1115] px-2 py-0.5 text-[11px] font-medium text-[#c8a265]"
            >
              Asr School: {fiqhSchool === 'HANAFI' ? 'Hanafi (2x)' : 'Shafi (1x)'}
            </button>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#9ca3af]" />
              <input
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Any city worldwide (e.g., Bengaluru, Makkah, London)..."
                className="w-full rounded-lg border border-[#252932] bg-[#0f1115] py-2 pl-8 pr-3 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#3d7a68] px-3 py-2 text-xs font-semibold text-white"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => {
                setCityInput('');
                setCitySearchOpen(false);
                captureLiveLocation(true);
              }}
              className="rounded-lg border border-[#3d7a68] bg-[#1e2c29] px-2.5 py-2 text-xs font-medium text-[#a7d7c5]"
            >
              Live GPS
            </button>
          </div>
        </form>
      )}

      {/* TAB 1: LIVE LOCATION + NEARBY MASJIDS RADAR + SALAH CHART */}
            {activeTab === 'salah' && (
        <div className="space-y-4">
          <PrayerTimingsHero
            locationLabel={customCityQuery || liveLoc.locationLabel}
            hijriText={hijriText}
            waqt={waqt}
            methodId={methodId}
            fiqhSchool={fiqhSchool}
            capturingLoc={capturingLoc}
            onChangeMethod={(id) => setMethodId(id)}
            onToggleSchool={() => setFiqhSchool((s) => (s === 'HANAFI' ? 'SHAFI' : 'HANAFI'))}
            onSearchCity={(city) => {
              setCustomCityQuery(city);
              showToast(`Loaded prayer timings for ${city}`);
            }}
            onCaptureCurrentLocation={() => captureLiveLocation(true)}
          />
          {/* 1. Real-Time Location Capture & Nearby Masjids Radar Card */}
          <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      liveLoc.source === 'LIVE_GPS' ? 'bg-[#529984]' : 'bg-[#c8a265]'
                    }`}
                  />
                  <span>
                    {liveLoc.source === 'LIVE_GPS'
                      ? `Live GPS Locked${liveLoc.accuracyMeters ? ` (±${liveLoc.accuracyMeters}m)` : ''}`
                      : 'Network Location Active'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-[#f3f0e8]">
                  {customCityQuery || liveLoc.locationLabel}
                </p>
              </div>

              <button
                onClick={() => captureLiveLocation(true)}
                disabled={capturingLoc}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#3d7a68] bg-[#1e2c29] px-3 py-1.5 text-xs font-semibold text-[#a7d7c5] active:opacity-85"
              >
                {capturingLoc ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5" />
                )}
                <span>{capturingLoc ? 'Capturing...' : 'Capture Location'}</span>
              </button>
            </div>

            {/* Upcoming Salah Countdown & Action Buttons */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#252932] pt-3">
              <div>
                <div className="font-serif text-lg font-bold text-[#f3f0e8]">
                  {upcomingSalah.minutesLeft !== null
                    ? `${upcomingSalah.prayerLabel} ${upcomingSalah.isMasjidTime ? "Jama'at" : 'Waqt'} in ${
                        upcomingSalah.minutesLeft >= 60
                          ? `${Math.floor(upcomingSalah.minutesLeft / 60)}h ${upcomingSalah.minutesLeft % 60}m`
                          : `${upcomingSalah.minutesLeft}m`
                      }`
                    : `Fajr ${upcomingSalah.isMasjidTime ? "Jama'at" : 'Start'} ${upcomingSalah.jamaatTime}`}
                </div>
                <span className="text-[11px] font-medium text-[#c8a265]">
                  Waqt {upcomingSalah.waqtStart} – {upcomingSalah.waqtEnd}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={toggleAllSalahReminders}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    remindersEnabled
                      ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                      : 'border-[#252932] bg-[#0f1115] text-[#c8a265]'
                  }`}
                >
                  {remindersEnabled ? <BellRing className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                  <span>{remindersEnabled ? 'Reminders On' : 'Auto-Remind'}</span>
                </button>

                <button
                  onClick={() => {
                    setScannerPrefill(selectedMasjid);
                    setScannerOpen(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#3d7a68] px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  <Camera className="h-3.5 w-3.5" /> Scan Board
                </button>
              </div>
            </div>

            {/* Active Waqt / Makruh Banner */}
            <div
              className={`mt-2.5 flex items-center justify-between rounded-lg border px-3 py-1.5 text-[11px] ${
                activeWaqtStatus.isMakruh
                  ? 'border-[#c8a265]/50 bg-[#1f1c16] text-[#e5dec9]'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="h-3 w-3 text-[#529984]" />
                <span>{activeWaqtStatus.activeLabel}</span>
              </span>
              <span>{activeWaqtStatus.windowText}</span>
            </div>

            {remindersEnabled && (
              <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#3d7a68]/40 bg-[#0f1115] px-3 py-1.5 text-[11px] text-[#a7d7c5]">
                <span>Alert at Waqt Start + before Jama'at:</span>
                <div className="flex gap-1">
                  {[5, 10, 15, 20].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => {
                        setLeadMinutes(mins);
                        localStorage.setItem('nafs_reminder_lead', String(mins));
                      }}
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        leadMinutes === mins ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af]'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* AI Masjid & Departure Advisor */}
            <div className="mt-2.5 rounded-lg border border-[#252932] bg-[#0f1115] p-3 text-xs leading-relaxed text-[#d6d3cb]">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#529984]">
                <Sparkles className="h-3 w-3" /> AI Masjid & Departure Advisor
              </div>
              <p>{smartAdvice}</p>
            </div>

            {/* Discovered Nearby Masjids List (Within 3 km of Live Location) */}
            <div className="mt-3 border-t border-[#252932] pt-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#9ca3af]">
                  Nearby Masjids ({masjids.length} found near you)
                </span>
                <button
                  onClick={() => {
                    setScannerPrefill(null);
                    setScannerOpen(true);
                  }}
                  className="font-medium text-[#529984]"
                >
                  + Add New Board
                </button>
              </div>

              {masjids.length === 0 ? (
                <p className="text-xs text-[#9ca3af]">
                  Tap “Capture Location” to discover nearby Masjids automatically or add a board photo.
                </p>
              ) : (
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-0.5">
                  {masjids.map((m) => {
                    const isSelected = selectedMasjid?.name.toLowerCase() === m.name.toLowerCase();
                    const dist = m.distance_meters ?? 0;
                    const walkMins = Math.max(1, Math.round(dist / 80));

                    return (
                      <div
                        key={m.id || m.osm_id || m.name}
                        onClick={() => setSelectedMasjid(m)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 transition ${
                          isSelected
                            ? 'border-[#529984] bg-[#1e2c29]/70'
                            : 'border-[#252932] bg-[#0f1115] hover:border-[#3d7a68]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3 w-3 shrink-0 text-[#529984]" />
                            <span className="truncate text-xs font-semibold text-[#f3f0e8]">{m.name}</span>
                            {m.is_board_verified && (
                              <span className="shrink-0 rounded bg-[#3d7a68]/30 px-1.5 py-0.5 text-[9px] font-semibold text-[#a7d7c5]">
                                Board Saved
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[#9ca3af]">
                            {dist < 1000 ? `${dist} m` : `${(dist / 1000).toFixed(1)} km`} • ~{walkMins} min walk
                            {m.locality ? ` • ${m.locality}` : ''}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setScannerPrefill(m);
                              setScannerOpen(true);
                            }}
                            className="rounded border border-[#252932] bg-[#161920] px-2 py-1 text-[10px] font-medium text-[#c8a265]"
                            title="Scan or update this Masjid's board timings"
                          >
                            {m.is_board_verified ? 'Edit Board' : 'Scan Board'}
                          </button>
                          <a
                            href={`https://www.openstreetmap.org/directions?from=${liveLoc.lat},${liveLoc.lng}&to=${m.lat},${m.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="rounded border border-[#252932] bg-[#161920] p-1 text-[#9ca3af]"
                            title="Walking route"
                          >
                            <Navigation className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 2. 7-DAY CHART-WISE SALAH MUHASABAH MATRIX */}
          <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-sm font-bold text-[#f3f0e8]">7-Day Salah Chart</h2>
                <p className="text-[11px] text-[#9ca3af]">Tap any day column to inspect or log</p>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[#9ca3af]">
                <span>● Jama'at</span>
                <span>✓ On Time</span>
                <span>◐ Qaza</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center text-xs">
                <thead>
                  <tr className="border-b border-[#252932]">
                    <th className="py-2 text-left font-medium text-[#9ca3af]">Prayer</th>
                    {last7Days.map((d) => {
                      const isSelected = d.iso === selectedDate;
                      return (
                        <th key={d.iso} className="py-1.5">
                          <button
                            onClick={() => setSelectedDate(d.iso)}
                            className={`mx-auto flex flex-col items-center rounded-lg px-2 py-1 transition ${
                              isSelected
                                ? 'bg-[#3d7a68] text-white font-semibold'
                                : 'text-[#9ca3af] hover:text-[#f3f0e8]'
                            }`}
                          >
                            <span className="text-[10px]">{d.dayShort}</span>
                            <span className="text-xs tabular-nums">{d.dayNum}</span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252932]/60">
                  {PRAYERS.map((p) => (
                    <tr key={p.key}>
                      <td className="py-2 text-left font-medium text-[#d6d3cb]">{p.label}</td>
                      {last7Days.map((d) => {
                        const st = weekLogs[d.iso]?.[p.key]?.status;
                        return (
                          <td key={d.iso} className="py-2">
                            <button
                              onClick={() => setSelectedDate(d.iso)}
                              className="mx-auto flex h-6 w-6 items-center justify-center rounded-full text-xs"
                            >
                              {st === 'JAMAAT' && <span className="text-[#529984]">●</span>}
                              {st === 'ONTIME' && <span className="text-[#a7d7c5]">✓</span>}
                              {st === 'QAZA' && <span className="text-[#c8a265]">◐</span>}
                              {st === 'EXCUSED' && <span className="text-[#9ca3af]">•</span>}
                              {!st && <span className="text-[#374151]">—</span>}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  <tr className="bg-[#0f1115]/50">
                    <td className="py-2 text-left text-[11px] font-semibold text-[#c8a265]">
                      Sunnat-M
                    </td>
                    {last7Days.map((d) => {
                      const dLogs = weekLogs[d.iso] || {};
                      const doneM = PRAYERS.reduce((acc, p) => {
                        const u = dLogs[p.key]?.completed_units || [];
                        return acc + p.rakahUnits.filter((x) => x.category === 'MOAKKEDA' && u.includes(x.id)).length;
                      }, 0);
                      return (
                        <td key={d.iso} className="py-2 text-[11px] font-semibold text-[#c8a265] tabular-nums">
                          {doneM}/{allMoakkedaIds.length}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. DAILY SALAH + EXACT START/END WAQT + RAKAH & SUNNAT-E-MOAKKEDA */}
          <div className="flex items-center justify-between pt-1">
            <h2 className="font-serif text-base font-bold text-[#f3f0e8]">
              {selectedDate === getTodayISO() ? "Today's Accountability" : `Log for ${selectedDate}`}
            </h2>
            <span className="text-xs text-[#9ca3af]">
              Farz {completedCount}/5 • Sunnat-M {completedMoakkedaCount}/{allMoakkedaIds.length}
            </span>
          </div>

          <div className="space-y-3">
            {PRAYERS.map((p) => {
              const currentLog = activeDayLogs[p.key];
              const currentStatus = currentLog?.status;
              const completedUnits = currentLog?.completed_units || [];
              const win = getWaqtWindow(waqt, p.key);
              const azan = selectedMasjid ? (selectedMasjid[p.azanField] as string | undefined) : undefined;
              const jamaat = selectedMasjid?.is_board_verified
                ? (selectedMasjid[p.jamaatField] as string | undefined)
                : undefined;

              return (
                <div key={p.key} className="rounded-xl border border-[#252932] bg-[#161920] p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1">
                    <div>
                      <span className="font-serif text-base font-bold text-[#f3f0e8]">{p.label}</span>
                      <span className="ml-2 text-[11px] text-[#c8a265]">
                        Waqt {win.start} – {win.end}
                      </span>
                    </div>
                    <span className="text-xs text-[#9ca3af]">
                      Azan {azan || win.start} • Jama'at {jamaat || win.start}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'JAMAAT', label: "Jama'at" },
                        { id: 'ONTIME', label: 'On Time' },
                        { id: 'QAZA', label: 'Qaza' },
                        { id: 'EXCUSED', label: 'Excused' },
                      ] as const
                    ).map((btn) => {
                      const active = currentStatus === btn.id;
                      return (
                        <button
                          key={btn.id}
                          onClick={() => handleLogSalah(p.key, btn.id)}
                          className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-[#529984] bg-[#3d7a68] text-white font-semibold'
                              : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 border-t border-[#252932]/80 pt-2.5">
                    <div className="mb-1.5 text-[11px] font-medium text-[#9ca3af]">
                      Rakah & Sunnat-e-Moakkeda Breakdown:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.rakahUnits.map((unit) => {
                        const checked = completedUnits.includes(unit.id);
                        const isMoakkeda = unit.category === 'MOAKKEDA';
                        return (
                          <button
                            key={unit.id}
                            onClick={() => toggleRakahUnit(p.key, unit.id)}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                              checked
                                ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                                : isMoakkeda
                                ? 'border-[#c8a265]/40 bg-[#0f1115] text-[#e5dec9]'
                                : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                            }`}
                          >
                            <span
                              className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
                                checked
                                  ? 'border-[#529984] bg-[#3d7a68] text-white'
                                  : 'border-[#4b5563]'
                              }`}
                            >
                              {checked && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <span>{unit.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <input
                    value={notes[p.key] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [p.key]: e.target.value }))}
                    onBlur={() => {
                      if (currentStatus) handleLogSalah(p.key, currentStatus);
                    }}
                    placeholder="Personal reflection..."
                    className="mt-2.5 w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-1.5 text-xs text-[#d6d3cb] focus:border-[#529984] focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SEERAH & KHULAFA */}
      {activeTab === 'seerah' && <SeerahBiographyView />}

      {/* TAB 3: AL-QURAN & STUDY CENTRE */}
      {activeTab === 'quran' && <QuranView initialSurah={quranNavState.surah} initialMode={quranNavState.mode} />}

      {/* TAB 3B: FREE HADITH LIBRARY */}
      {activeTab === 'hadith' && <HadithLibraryView initialBook={hadithNavState.book} initialNum={hadithNavState.num} />}

      {/* TAB 4: DHIKR & QIBLA */}
      {activeTab === 'dhikr' && <DhikrQiblaView coords={{ lat: liveLoc.lat, lng: liveLoc.lng }} />}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#252932] bg-[#0f1115]">
        <div className="mx-auto grid max-w-lg grid-cols-5 py-2">
          {(
            [
              { id: 'salah', label: 'Salah', Icon: Landmark },
              { id: 'quran', label: 'Al-Quran', Icon: BookOpen },
              { id: 'hadith', label: 'Hadith', Icon: BookMarked },
              { id: 'seerah', label: 'Seerah ﷺ', Icon: ScrollText },
              { id: 'dhikr', label: 'Qibla', Icon: Compass },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center gap-1 text-[11px] font-medium ${
                activeTab === id ? 'text-[#529984]' : 'text-[#9ca3af]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <MasjidScannerModal
        open={scannerOpen}
        coords={{ lat: liveLoc.lat, lng: liveLoc.lng }}
        locationLabel={customCityQuery || liveLoc.locationLabel}
        prefillMasjid={scannerPrefill}
        waqt={waqt}
        onCaptureLocation={() => captureLiveLocation(true)}
        onClose={() => setScannerOpen(false)}
        onPublished={(newMasjid) => {
          setSelectedMasjid(newMasjid);
          setMasjids((prev) => {
            const withoutDup = prev.filter((m) => m.name.toLowerCase() !== newMasjid.name.toLowerCase());
            return [newMasjid, ...withoutDup];
          });
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            setRemindersEnabled(true);
            localStorage.setItem('nafs_reminders_on', 'true');
          }
          showToast(`Saved ${newMasjid.name} & armed reminders`);
        }}
      />

      {toast && (
        <div className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[#3d7a68] bg-[#161920] px-3.5 py-1.5 text-xs font-medium text-[#a7d7c5]">
          {toast}
        </div>
      )}
    </div>
  );
}