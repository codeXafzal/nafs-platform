'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Clock,
  Compass,
  Download,
  Globe,
  Heart,
  Landmark,
  LocateFixed,
  MapPin,
  Moon,
  Navigation,
  Palette,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  buildSmartMasjidAdvice,
  cleanHHMM,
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
import { OnboardingExperience } from '@/components/OnboardingExperience';
import { FloatingBottomNav, PrimaryNavPosition } from '@/components/FloatingBottomNav';
import { NafsCentreGateway, NafsDestination } from '@/components/NafsCentreGateway';
import { MasjidScannerModal } from '@/components/MasjidScannerModal';
import { PrayerTimingsHero } from '@/components/PrayerTimingsHero';
import { SalahAlarmPanel } from '@/components/SalahAlarmPanel';
import { SalahDashboardView } from '@/components/SalahDashboardView';
import { SeerahBiographyView } from '@/components/SeerahBiographyView';
import { QuranView } from '@/components/QuranView';
import { HadithLibraryView } from '@/components/HadithLibraryView';
import { AsmaDhikrTasbihView } from '@/components/AsmaDhikrTasbihView';
import { HijriCalendarView } from '@/components/HijriCalendarView';
import { RamadanAndNightPrayerView } from '@/components/RamadanAndNightPrayerView';
import { WomensGuidanceView } from '@/components/WomensGuidanceView';
import { FamilyLearningView } from '@/components/FamilyLearningView';
import { WorshipPlannerView } from '@/components/WorshipPlannerView';
import { QiblaStandaloneView } from '@/components/QiblaStandaloneView';
import { KalamullahLibraryView } from '@/components/KalamullahLibraryView';
import { ScholarVideosView } from '@/components/ScholarVideosView';
import { OrphanCharityView } from '@/components/OrphanCharityView';
import { WebApkOfflinePackCard, WebApkStatusBanner } from '@/components/WebApkManager';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const RESPECTFUL_SALAH_PROMPTS: Record<PrayerKey, string> = {
  FAJR: 'Fajr time has passed. Have you offered your Fajr Salah?',
  DHUHR: 'Take a moment to reflect. Have you completed your Dhuhr Salah?',
  ASR: 'Your Asr Salah is an opportunity to pause and remember Allah.',
  MAGHRIB: 'Have you offered your Maghrib Salah?',
  ISHA: 'Before the day ends, remember your Isha Salah.',
};

const QURAN_HOME_INVITATIONS = [
  {
    headline: 'Have you spent a moment with the words of Allah today?',
    subtext: 'Open the Quran. Read, understand and reflect.',
  },
  {
    headline: 'Make a little time for the Quran today.',
    subtext: 'Read a few verses and reflect upon their meaning.',
  },
  {
    headline: 'Continue where you last stopped.',
    subtext: 'Reconnect with the words of Allah SWT at your own pace.',
  },
];

const THEME_OPTIONS = [
  { id: 'forest-signature', label: 'Forest Sanctuary (Signature Dark)', group: 'Dark' },
  { id: 'ivory-light', label: 'Warm Ivory (Signature Light)', group: 'Light' },
  { id: 'vintage-sepia', label: 'Vintage Sepia Mushaf', group: 'Light' },
  { id: 'midnight-blue', label: 'Midnight Blue', group: 'Dark' },
  { id: 'oled-black', label: 'OLED Pure Black', group: 'Dark' },
  { id: 'elder-contrast', label: 'High-Contrast Elder', group: 'Dark' },
];

export default function NafsApp() {
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [activeScreen, setActiveScreen] = useState<NafsDestination>('home');
  const [navHistory, setNavHistory] = useState<NafsDestination[]>([]);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [focusReadingMode, setFocusReadingMode] = useState(false);

  // Quran Navigation Props
  const [quranSurah, setQuranSurah] = useState<number | undefined>(undefined);
  const [quranMode, setQuranMode] = useState<'map' | 'reader' | 'study'>('map');
  const [quranHifz, setQuranHifz] = useState<boolean>(false);
  const [lastSavedSurah, setLastSavedSurah] = useState<number>(1);

  // Contextual Home Reminders State
  const [deferredPrayerKeys, setDeferredPrayerKeys] = useState<Record<string, boolean>>({});
  const [quranReminderDismissedToday, setQuranReminderDismissedToday] = useState(false);

  // Theme & Elder Text Scale
  const [themeId, setThemeId] = useState<string>('forest-signature');
  const [fontScale, setFontScale] = useState<'normal' | 'lg' | 'xl'>('normal');

  // Location, Waqt & Masjids
  const [selectedDate, setSelectedDate] = useState<string>(getTodayISO());
  const [liveLoc, setLiveLoc] = useState<LiveLocationInfo>({
    lat: 12.9716,
    lng: 77.5946,
    source: 'NETWORK_IP',
    locationLabel: 'Detecting local horizon...',
    cityLabel: 'Bengaluru',
    updatedAt: new Date().toISOString(),
  });
  const [capturingLoc, setCapturingLoc] = useState(false);

  const [waqt, setWaqt] = useState<LocationWaqt | null>(null);
  const [fiqhSchool, setFiqhSchool] = useState<'HANAFI' | 'SHAFI'>('HANAFI');
  const [methodId, setMethodId] = useState<number>(1);
  const [citySearchOpen, setCitySearchOpen] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [customCityQuery, setCustomCityQuery] = useState<string | undefined>(undefined);

  const [masjids, setMasjids] = useState<MasjidRecord[]>([]);
  const [selectedMasjid, setSelectedMasjid] = useState<MasjidRecord | null>(null);
  const [scannerPrefill, setScannerPrefill] = useState<MasjidRecord | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Salah Accountability Logs
  const [weekLogs, setWeekLogs] = useState<Record<string, Record<string, SalahLogRecord>>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  const [greetingText, setGreetingText] = useState('Assalamu Alaikum');
  const [clockText, setClockText] = useState('--:--');
  const [hijriText, setHijriText] = useState('1448 AH');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toast, setToast] = useState('');

  const todayIso = getTodayISO();
  const last7Days = getLast7Days();
  const activeDayLogs = weekLogs[selectedDate] || {};
  const todayLogs = weekLogs[todayIso] || {};

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const applyDisplayPreferences = (nextTheme: string, nextScale: 'normal' | 'lg' | 'xl') => {
    setThemeId(nextTheme);
    setFontScale(nextScale);
    if (typeof document !== 'undefined') {
      const html = document.documentElement;
      html.setAttribute('data-theme', nextTheme);
      html.classList.remove('text-scale-lg', 'text-scale-xl');
      if (nextScale === 'lg') html.classList.add('text-scale-lg');
      if (nextScale === 'xl') html.classList.add('text-scale-xl');
    }
    localStorage.setItem('nafs_theme_id', nextTheme);
    localStorage.setItem('nafs_font_scale', nextScale);
  };

  useEffect(() => {
    const onboarded = localStorage.getItem('nafs_onboarded_v1') === 'true';
    setShowOnboarding(!onboarded);
    setOnboardingChecked(true);

    const savedTheme = localStorage.getItem('nafs_theme_id') || 'forest-signature';
    const savedScale = (localStorage.getItem('nafs_font_scale') as 'normal' | 'lg' | 'xl') || 'normal';
    applyDisplayPreferences(savedTheme, savedScale);

    const savedSurah = Number(localStorage.getItem('nafs_last_surah') || '1');
    setLastSavedSurah(savedSurah);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const openTarget = params.get('open');
      if (openTarget === 'salah' || openTarget === 'quran' || openTarget === 'dhikr' || openTarget === 'qibla') {
        setActiveScreen(openTarget);
      }
    }

    if (localStorage.getItem(`nafs_quran_dismissed_${getTodayISO()}`) === 'true') {
      setQuranReminderDismissedToday(true);
    }
  }, []);

  const navigateTo = (dest: NafsDestination) => {
    if (dest !== activeScreen) {
      setNavHistory((prev) => [...prev, activeScreen]);
      setActiveScreen(dest);
    }
    if (dest !== 'quran' && dest !== 'hadith') {
      setFocusReadingMode(false);
    }
    setMoreSheetOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleGoBack = () => {
    setFocusReadingMode(false);
    setNavHistory((prev) => {
      if (prev.length === 0) {
        setActiveScreen('home');
        return [];
      }
      const copy = [...prev];
      const prevScreen = copy.pop() || 'home';
      setActiveScreen(prevScreen);
      return copy;
    });
  };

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
      if (manualTrigger) showToast(`Location updated: ${discovered.locationLabel}`);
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
        try {
          setLiveLoc(JSON.parse(cachedRaw) as LiveLocationInfo);
        } catch {}
      }
      setCapturingLoc(false);
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolveFromCoords(pos.coords.latitude, pos.coords.longitude, 'LIVE_GPS', pos.coords.accuracy),
        () => fallbackToIpLocation(),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
      );
    } else {
      await fallbackToIpLocation();
    }
  }, []);

  useEffect(() => {
    captureLiveLocation(false);
    const installHandler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', installHandler);
    return () => window.removeEventListener('beforeinstallprompt', installHandler);
  }, [captureLiveLocation]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const hr = now.getHours();
      setGreetingText(
        hr < 12
          ? 'Assalamu Alaikum • Blessed Morning'
          : hr < 17
          ? 'Assalamu Alaikum • Peaceful Afternoon'
          : 'Assalamu Alaikum • Tranquil Evening'
      );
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
    };
    tick();
    const timer = setInterval(tick, 15000);
    return () => clearInterval(timer);
  }, []);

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
    return () => {
      active = false;
    };
  }, [liveLoc.lat, liveLoc.lng, fiqhSchool, customCityQuery, methodId]);

  useEffect(() => {
    const ownerId = getDeviceId();
    const days = getLast7Days();

    const immediateMap: Record<string, Record<string, SalahLogRecord>> = {};
    days.forEach((d) => {
      const rawLogs = localStorage.getItem(`nafs_salah_${ownerId}_${d.iso}`);
      const rawUnits = localStorage.getItem(`nafs_units_${ownerId}_${d.iso}`);
      const dayObj: Record<string, SalahLogRecord> = rawLogs ? JSON.parse(rawLogs) : {};
      const unitObj: Record<string, string[]> = rawUnits ? JSON.parse(rawUnits) : {};
      Object.keys(unitObj).forEach((pKey) => {
        if (dayObj[pKey]) {
          dayObj[pKey].completed_units = unitObj[pKey];
        } else {
          dayObj[pKey] = {
            owner_id: ownerId,
            prayer_date: d.iso,
            prayer_name: pKey as PrayerKey,
            status: 'ONTIME',
            completed_units: unitObj[pKey],
            updated_at: new Date().toISOString(),
          };
        }
      });
      immediateMap[d.iso] = dayObj;
    });
    setWeekLogs(immediateMap);

    Promise.all(
      days.map(async (d) => ({ iso: d.iso, data: await apiGetSalahLogs(ownerId, d.iso) }))
    ).then((results) => {
      setWeekLogs((prev) => {
        const merged = { ...prev };
        results.forEach((r) => {
          if (Object.keys(r.data).length > 0) {
            merged[r.iso] = { ...(merged[r.iso] || {}), ...r.data };
          }
        });
        return merged;
      });
    });
  }, []);

  useEffect(() => {
    const initialNotes: Record<string, string> = {};
    Object.values(activeDayLogs).forEach((item) => {
      if (item.personal_note) initialNotes[item.prayer_name] = item.personal_note;
    });
    setNotes(initialNotes);
  }, [selectedDate, weekLogs]);

  const handleLogSalahForDate = async (targetDate: string, prayerKey: PrayerKey, status: SalahStatus) => {
    const ownerId = getDeviceId();
    const dayLogs = weekLogs[targetDate] || {};
    const prevUnits = dayLogs[prayerKey]?.completed_units || [];
    const farzUnit = PRAYERS.find((p) => p.key === prayerKey)?.rakahUnits.find((u) => u.category === 'FARZ');
    const updatedUnits =
      (status === 'JAMAAT' || status === 'ONTIME') && farzUnit && !prevUnits.includes(farzUnit.id)
        ? [...prevUnits, farzUnit.id]
        : prevUnits;

    const record: SalahLogRecord = {
      owner_id: ownerId,
      prayer_date: targetDate,
      prayer_name: prayerKey,
      status,
      personal_note: targetDate === selectedDate ? notes[prayerKey]?.trim() || undefined : undefined,
      completed_units: updatedUnits,
      updated_at: new Date().toISOString(),
    };

    setWeekLogs((prev) => ({
      ...prev,
      [targetDate]: { ...(prev[targetDate] || {}), [prayerKey]: record },
    }));
    showToast(`${prayerKey} Salah recorded — Alhamdulillah`);
    await apiSaveSalahLog(record);
  };

  const toggleRakahUnit = async (prayerKey: PrayerKey, unitId: string) => {
    const ownerId = getDeviceId();
    const existing = activeDayLogs[prayerKey];
    const currentUnits = existing?.completed_units || [];
    const nextUnits = currentUnits.includes(unitId)
      ? currentUnits.filter((id) => id !== unitId)
      : [...currentUnits, unitId];

    const record: SalahLogRecord = {
      owner_id: ownerId,
      prayer_date: selectedDate,
      prayer_name: prayerKey,
      status: existing?.status || 'ONTIME',
      personal_note: notes[prayerKey]?.trim() || existing?.personal_note,
      completed_units: nextUnits,
      updated_at: new Date().toISOString(),
    };

    setWeekLogs((prev) => ({
      ...prev,
      [selectedDate]: { ...(prev[selectedDate] || {}), [prayerKey]: record },
    }));
    await apiSaveSalahLog(record);
  };

  // Detect most recent passed prayer today that is NOT yet completed
  const passedUncompletedPrayer = (() => {
    if (!waqt) return null;
    const now = new Date();
    const curMins = now.getHours() * 60 + now.getMinutes();

    for (let i = PRAYERS.length - 1; i >= 0; i--) {
      const p = PRAYERS[i];
      if (deferredPrayerKeys[p.key]) continue;
      const loggedStatus = todayLogs[p.key]?.status;
      if (loggedStatus === 'JAMAAT' || loggedStatus === 'ONTIME' || loggedStatus === 'EXCUSED') {
        continue;
      }
      const win = getWaqtWindow(waqt, p.key);
      const startM = parseBoardMinutes(win.start, p.key);
      if (startM !== null && curMins > startM + 15) {
        return { prayer: p, startTime: win.start };
      }
    }
    return null;
  })();

  if (!onboardingChecked) return null;

  if (showOnboarding) {
    return (
      <OnboardingExperience
        fiqhSchool={fiqhSchool}
        methodId={methodId}
        onChangeFiqh={(s) => setFiqhSchool(s)}
        onChangeMethod={(m) => setMethodId(m)}
        onRequestLocation={() => captureLiveLocation(true)}
        onComplete={() => setShowOnboarding(false)}
      />
    );
  }

  const upcomingSalah = getNextUpcomingSalah(selectedMasjid, waqt);
  const activeWaqtStatus = getActiveWaqtStatus(waqt);
  const smartAdvice = buildSmartMasjidAdvice({
    locationLabel: customCityQuery || liveLoc.locationLabel,
    selectedMasjid,
    nearbyMasjids: masjids,
    waqt,
  });

  const quranPrompt = QURAN_HOME_INVITATIONS[new Date().getDate() % QURAN_HOME_INVITATIONS.length];
  const isLightMode = themeId === 'ivory-light' || themeId === 'vintage-sepia';

  const bottomNavActive: PrimaryNavPosition =
    activeScreen === 'home'
      ? 'home'
      : activeScreen === 'salah' || activeScreen === 'mosques' || activeScreen === 'reminders'
      ? 'salah'
      : activeScreen === 'nafs'
      ? 'nafs'
      : activeScreen === 'quran' || activeScreen === 'hifz'
      ? 'quran'
      : 'more';

  return (
    <div className="mx-auto min-h-screen max-w-lg px-4 pb-28 pt-3">
      {/* Calm Top Context Bar */}
      <header className="glass-nav sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {activeScreen !== 'home' && (
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#D6B77A]/40 bg-[#1C4032] px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95"
              aria-label="Go Back"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-lg font-bold tracking-tight text-[#f3f0e8]">Nafs</span>
              <button
                type="button"
                onClick={() => setCitySearchOpen((o) => !o)}
                className="inline-flex max-w-[165px] items-center gap-1 truncate rounded-full border border-[#252932] bg-[#161920] px-2.5 py-0.5 text-[11px] font-medium text-[#a7d7c5]"
              >
                <Globe className="h-3 w-3 shrink-0 text-[#D6B77A]" />
                <span className="truncate">{customCityQuery || liveLoc.locationLabel}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Day / Night Reading Switch */}
          <button
            type="button"
            onClick={() =>
              applyDisplayPreferences(isLightMode ? 'forest-signature' : 'ivory-light', fontScale)
            }
            aria-label="Toggle Light Ivory and Dark Forest Mode"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#252932] bg-[#161920] text-[#D6B77A]"
            title={isLightMode ? 'Switch to Signature Forest Dark' : 'Switch to Warm Ivory Light'}
          >
            {isLightMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>

          {(activeScreen === 'quran' || activeScreen === 'hadith' || focusReadingMode) && (
            <button
              type="button"
              onClick={() => setFocusReadingMode((f) => !f)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                focusReadingMode
                  ? 'border-[#D6B77A] bg-[#1f1c16] text-[#D6B77A]'
                  : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
              }`}
            >
              {focusReadingMode ? 'Exit Focus' : 'Focus'}
            </button>
          )}

          {installPrompt && (
            <button
              type="button"
              onClick={async () => {
                await installPrompt.prompt();
                const c = await installPrompt.userChoice;
                if (c.outcome === 'accepted') setInstallPrompt(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#D6B77A]/50 bg-[#1C4032] px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <Download className="h-3 w-3" /> Install
            </button>
          )}
        </div>
      </header>

      <WebApkStatusBanner />

      {/* Optional City / Location Switcher */}
      {citySearchOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const t = cityInput.trim();
            setCustomCityQuery(t || undefined);
            setCitySearchOpen(false);
          }}
          className="glass-action mb-4 rounded-2xl p-3.5 space-y-2"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#f3f0e8]">Location & Calculation School</span>
            <button
              type="button"
              onClick={() => setFiqhSchool((s) => (s === 'HANAFI' ? 'SHAFI' : 'HANAFI'))}
              className="rounded-lg border border-[#D6B77A]/40 bg-[#0f1115] px-2.5 py-0.5 text-[11px] text-[#D6B77A]"
            >
              {fiqhSchool === 'HANAFI' ? 'Hanafi Asr' : 'Shafi Asr'}
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Enter any city (e.g., Bengaluru, Makkah, London)..."
              className="flex-1 rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <button type="submit" className="rounded-xl bg-[#3d7a68] px-3 py-2 text-xs font-semibold text-white">
              Set
            </button>
            <button
              type="button"
              onClick={() => {
                setCityInput('');
                setCitySearchOpen(false);
                captureLiveLocation(true);
              }}
              className="rounded-xl border border-[#529984] bg-[#1e2c29] px-2.5 py-2 text-xs text-[#a7d7c5]"
            >
              GPS
            </button>
          </div>
        </form>
      )}

      {/* ====================================================================
          SCREEN 1: SALAH-AWARE HOME SCREEN
         ==================================================================== */}
      {activeScreen === 'home' && (
        <div className="space-y-4">
          {/* Calm Time-Aware Greeting & Dual Date */}
          <div className="flex items-baseline justify-between px-1">
            <div>
              <p className="text-xs font-medium text-[#D6B77A]">{greetingText}</p>
              <button
                type="button"
                onClick={() => navigateTo('calendar')}
                className="mt-0.5 text-left font-serif text-lg font-bold text-[#f3f0e8]"
              >
                {hijriText}
              </button>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold text-[#f3f0e8] tabular-nums">{clockText}</div>
              <div className="text-[10px] text-[#9ca3af]">
                {selectedMasjid?.is_board_verified ? 'Mosque Verified' : 'Calculated Waqt'}
              </div>
            </div>
          </div>

          {/* 1. CONTEXTUAL IN-SCREEN PRAYER REMINDER (Respectful, Never Intrusive) */}
          {passedUncompletedPrayer && (
            <div className="glass-reminder rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#D6B77A]">
                  Gentle Salah Check-In
                </span>
                <span className="text-[#9ca3af]">Started {passedUncompletedPrayer.startTime}</span>
              </div>

              <p className="font-serif text-base font-bold leading-snug text-[#f3f0e8]">
                {RESPECTFUL_SALAH_PROMPTS[passedUncompletedPrayer.prayer.key]}
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleLogSalahForDate(todayIso, passedUncompletedPrayer.prayer.key, 'ONTIME')
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3d7a68] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Mark as completed</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDeferredPrayerKeys((prev) => ({
                      ...prev,
                      [passedUncompletedPrayer.prayer.key]: true,
                    }))
                  }
                  className="rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs font-medium text-[#d6d3cb]"
                >
                  Not yet
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('salah')}
                  className="rounded-xl px-2.5 py-2 text-xs font-medium text-[#D6B77A]"
                >
                  View Salah details →
                </button>
              </div>
            </div>
          )}

          {/* 2. TODAY'S 5-PRAYER SCHEDULE & NEXT PRAYER COUNTDOWN */}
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
              showToast(`Loaded schedule for ${city}`);
            }}
            onCaptureCurrentLocation={() => captureLiveLocation(true)}
          />

          {/* 3. GENTLE QURAN REFLECTION INVITATION */}
          {!quranReminderDismissedToday && (
            <div className="glass-action rounded-3xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>The Words of Allah SWT</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQuranReminderDismissedToday(true);
                    localStorage.setItem(`nafs_quran_dismissed_${todayIso}`, 'true');
                  }}
                  className="rounded-full p-1 text-[#9ca3af] hover:text-[#f3f0e8]"
                  aria-label="Dismiss Quran invitation for today"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <h2 className="mt-1.5 font-serif text-base font-bold text-[#f3f0e8]">
                {quranPrompt.headline}
              </h2>
              <p className="mt-1 text-xs text-[#9ca3af]">{quranPrompt.subtext}</p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuranSurah(lastSavedSurah);
                    setQuranMode('reader');
                    setQuranHifz(false);
                    navigateTo('quran');
                  }}
                  className="rounded-xl bg-[#3d7a68] px-4 py-2 text-xs font-semibold text-white"
                >
                  Continue reading Quran (Surah {lastSavedSurah}) →
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuranMode('map');
                    setQuranHifz(false);
                    navigateTo('quran');
                  }}
                  className="text-xs font-medium text-[#D6B77A]"
                >
                  Browse 114 Surahs
                </button>
              </div>
            </div>
          )}

          {/* 4. QUICK SANCTUARY SHORTCUTS */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => navigateTo('dhikr')}
              className="glass-action flex flex-col items-start rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
            >
              <Sparkles className="h-4 w-4 text-[#D6B77A]" />
              <span className="mt-2 text-xs font-bold text-[#f3f0e8]">99 Names</span>
              <span className="text-[10px] text-[#9ca3af]">Duas & Tasbih</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('qibla')}
              className="glass-action flex flex-col items-start rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
            >
              <Compass className="h-4 w-4 text-[#529984]" />
              <span className="mt-2 text-xs font-bold text-[#f3f0e8]">Qibla</span>
              <span className="text-[10px] text-[#9ca3af]">Kaaba Compass</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('planner')}
              className="glass-action flex flex-col items-start rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
            >
              <Heart className="h-4 w-4 text-[#D6B77A]" />
              <span className="mt-2 text-xs font-bold text-[#f3f0e8]">Worship Plan</span>
              <span className="text-[10px] text-[#9ca3af]">Daily Intentions</span>
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          SCREEN 2: DEDICATED SALAH TRACKING, ALARMS & NEARBY MOSQUES
         ==================================================================== */}
      {(activeScreen === 'salah' || activeScreen === 'mosques' || activeScreen === 'reminders') && (
        <div className="space-y-4">
          <SalahAlarmPanel
            waqt={waqt}
            selectedMasjid={selectedMasjid}
            locationLabel={customCityQuery || liveLoc.locationLabel}
            onNotifyToast={showToast}
          />

          {/* Nearby Mosques & Board Verification Source */}
          <div className="glass-action rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
                  {selectedMasjid?.is_board_verified
                    ? 'Source: Mosque-Confirmed Timetable'
                    : 'Source: Astronomical Calculation (Aladhan)'}
                </div>
                <div className="font-serif text-base font-bold text-[#f3f0e8]">
                  {upcomingSalah.minutesLeft !== null
                    ? `${upcomingSalah.prayerLabel} in ${
                        upcomingSalah.minutesLeft >= 60
                          ? `${Math.floor(upcomingSalah.minutesLeft / 60)}h ${upcomingSalah.minutesLeft % 60}m`
                          : `${upcomingSalah.minutesLeft}m`
                      }`
                    : `Fajr ${upcomingSalah.jamaatTime}`}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setScannerPrefill(selectedMasjid);
                  setScannerOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#3d7a68] px-3 py-2 text-xs font-semibold text-white"
              >
                <Camera className="h-3.5 w-3.5" /> Scan Board
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-1.5 text-[11px] text-[#9ca3af]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3 w-3 text-[#529984]" />
                <span>{activeWaqtStatus.activeLabel}</span>
              </span>
              <span>{activeWaqtStatus.windowText}</span>
            </div>

            <p className="text-xs leading-relaxed text-[#d6d3cb]">{smartAdvice}</p>

            {/* Nearby Mosques List */}
            <div className="border-t border-[#252932] pt-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#9ca3af]">
                  Nearby Mosques ({masjids.length})
                </span>
                <button
                  type="button"
                  onClick={() => captureLiveLocation(true)}
                  className="inline-flex items-center gap-1 text-[#529984]"
                >
                  <RefreshCw className={`h-3 w-3 ${capturingLoc ? 'animate-spin' : ''}`} /> Refresh GPS
                </button>
              </div>

              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {masjids.map((m) => {
                  const isSelected = selectedMasjid?.name.toLowerCase() === m.name.toLowerCase();
                  const dist = m.distance_meters ?? 0;
                  return (
                    <div
                      key={m.id || m.osm_id || m.name}
                      onClick={() => setSelectedMasjid(m)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                        isSelected ? 'border-[#D6B77A] bg-[#1e2c29]' : 'border-[#252932] bg-[#0f1115]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3 w-3 shrink-0 text-[#D6B77A]" />
                          <span className="truncate text-xs font-semibold text-[#f3f0e8]">{m.name}</span>
                        </div>
                        <div className="text-[10px] text-[#9ca3af]">
                          {dist < 1000 ? `${dist} m` : `${(dist / 1000).toFixed(1)} km`} •{' '}
                          {m.is_board_verified ? 'Mosque Board Confirmed' : 'Calculated Waqt'}
                        </div>
                      </div>
                      <a
                        href={`https://www.openstreetmap.org/directions?from=${liveLoc.lat},${liveLoc.lng}&to=${m.lat},${m.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-lg border border-[#252932] bg-[#161920] p-1.5 text-[#9ca3af]"
                      >
                        <Navigation className="h-3 w-3" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <SalahDashboardView weekLogs={weekLogs} />

          {/* Personal Editable Salah Log */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-serif text-base font-bold text-[#f3f0e8]">
                Daily Salah Accountability ({selectedDate})
              </h3>
              <div className="flex gap-1">
                {last7Days.slice(-4).map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setSelectedDate(d.iso)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                      selectedDate === d.iso ? 'bg-[#3d7a68] text-white' : 'bg-[#161920] text-[#9ca3af]'
                    }`}
                  >
                    {d.dayShort} {d.dayNum}
                  </button>
                ))}
              </div>
            </div>

            {PRAYERS.map((p) => {
              const currentLog = activeDayLogs[p.key];
              const currentStatus = currentLog?.status;
              const completedUnits = currentLog?.completed_units || [];
              const win = getWaqtWindow(waqt, p.key);

              return (
                <div key={p.key} className="glass-action rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-serif text-base font-bold text-[#f3f0e8]">{p.label}</span>
                      <span className="ml-2 text-[11px] text-[#D6B77A]">
                        Waqt {win.start} – {win.end}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'JAMAAT', label: "Jama'at" },
                        { id: 'ONTIME', label: 'On Time' },
                        { id: 'QAZA', label: 'Qaza' },
                        { id: 'EXCUSED', label: 'Excused' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => handleLogSalahForDate(selectedDate, p.key, btn.id)}
                        className={`rounded-xl border py-1.5 text-xs font-medium transition ${
                          currentStatus === btn.id
                            ? 'border-[#D6B77A] bg-[#3d7a68] text-white font-semibold'
                            : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {p.rakahUnits.map((unit) => {
                      const checked = completedUnits.includes(unit.id);
                      return (
                        <button
                          key={unit.id}
                          type="button"
                          onClick={() => toggleRakahUnit(p.key, unit.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] ${
                            checked
                              ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                              : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                          <span>{unit.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          SCREEN 3: NAFS CENTRE EXPERIENCE GATEWAY (18 CAPABILITIES)
         ==================================================================== */}
      {activeScreen === 'nafs' && (
        <NafsCentreGateway
          onOpenDestination={(dest) => {
            if (dest === 'hifz') {
              setQuranMode('reader');
              setQuranHifz(true);
              navigateTo('quran');
            } else if (dest === 'quran') {
              setQuranHifz(false);
              navigateTo('quran');
            } else {
              navigateTo(dest);
            }
          }}
        />
      )}

      {/* ====================================================================
          SCREEN 4: DEDICATED QURAN READING & HIFZ EXPERIENCE
         ==================================================================== */}
      {activeScreen === 'quran' && (
        <QuranView initialSurah={quranSurah} initialMode={quranMode} initialHifz={quranHifz} />
      )}

      {/* ====================================================================
          ALL REMAINING AUTHENTIC ISLAMIC EXPERIENCES
         ==================================================================== */}
      {activeScreen === 'hadith' && <HadithLibraryView />}
      {(activeScreen === 'dhikr' || activeScreen === 'dua') && (
        <AsmaDhikrTasbihView coords={{ lat: liveLoc.lat, lng: liveLoc.lng }} />
      )}
      {activeScreen === 'seerah' && <SeerahBiographyView />}
      {activeScreen === 'calendar' && <HijriCalendarView />}
      {(activeScreen === 'ramadan' || activeScreen === 'qiyam') && (
        <RamadanAndNightPrayerView
          waqt={waqt}
          locationLabel={customCityQuery || liveLoc.locationLabel}
          initialSection={activeScreen === 'qiyam' ? 'qiyam' : 'ramadan'}
        />
      )}
      {activeScreen === 'womens' && <WomensGuidanceView />}
      {activeScreen === 'family' && (
        <FamilyLearningView
          onOpenSurah={(surahId) => {
            setQuranSurah(surahId);
            setQuranMode('reader');
            setQuranHifz(false);
            navigateTo('quran');
          }}
        />
      )}
      {activeScreen === 'planner' && <WorshipPlannerView />}
      {activeScreen === 'qibla' && (
        <QiblaStandaloneView
          coords={{ lat: liveLoc.lat, lng: liveLoc.lng }}
          locationLabel={customCityQuery || liveLoc.locationLabel}
          onCaptureLocation={() => captureLiveLocation(true)}
        />
      )}
      {activeScreen === 'library' && <KalamullahLibraryView />}
      {activeScreen === 'videos' && <ScholarVideosView />}
      {activeScreen === 'charity' && <OrphanCharityView />}

      {activeScreen === 'settings' && (
        <div className="space-y-4">
        <WebApkOfflinePackCard onNotify={showToast} />
        <div className="glass-action rounded-3xl p-4 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-serif text-base font-bold text-[#f3f0e8]">
            <Palette className="h-4 w-4 text-[#D6B77A]" />
            <span>Personalisation & Accessibility</span>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-[#9ca3af]">Reading Text Size (Youth & Elders)</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'normal', label: 'Standard' },
                  { id: 'lg', label: 'Large' },
                  { id: 'xl', label: 'Elder XL' },
                ] as const
              ).map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => applyDisplayPreferences(themeId, sz.id)}
                  className={`rounded-xl border py-2 font-semibold ${
                    fontScale === sz.id ? 'border-[#D6B77A] bg-[#3d7a68] text-white' : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-[#9ca3af]">Theme Atmosphere</div>
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => applyDisplayPreferences(t.id, fontScale)}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left ${
                  themeId === t.id ? 'border-[#D6B77A] bg-[#1e2c29] text-[#f3f0e8]' : 'border-[#252932] bg-[#0f1115] text-[#d6d3cb]'
                }`}
              >
                <span>{t.label}</span>
                {themeId === t.id && <Check className="h-4 w-4 text-[#D6B77A]" />}
              </button>
            ))}
          </div>
        </div>
        </div>
      )}

      {/* ====================================================================
          SIGNATURE FLOATING BOTTOM NAVIGATION — NAFS IN THE CENTRE
         ==================================================================== */}
      {!focusReadingMode && (
        <FloatingBottomNav
          activePosition={bottomNavActive}
          onSelectHome={() => navigateTo('home')}
          onSelectSalah={() => navigateTo('salah')}
          onSelectNafsCentre={() => navigateTo('nafs')}
          onSelectQuran={() => {
            setQuranHifz(false);
            navigateTo('quran');
          }}
          onSelectMore={() => setMoreSheetOpen(true)}
        />
      )}

      {/* MORE BOTTOM SHEET */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="glass-sheet w-full max-w-lg rounded-t-3xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1">
              <span className="font-serif text-base font-bold text-[#f3f0e8]">More & Quick Settings</span>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="rounded-full border border-[#252932] bg-[#0f1115] p-1.5 text-[#9ca3af]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => navigateTo('hadith')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#f3f0e8]"
              >
                Authentic Hadith (9 Books)
              </button>
              <button
                type="button"
                onClick={() => navigateTo('dhikr')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#f3f0e8]"
              >
                99 Names, Duas & Tasbih
              </button>
              <button
                type="button"
                onClick={() => navigateTo('seerah')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#f3f0e8]"
              >
                Prophet Muhammad ﷺ Seerah
              </button>
              <button
                type="button"
                onClick={() => navigateTo('womens')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#f3f0e8]"
              >
                Women's Worship Guidance
              </button>
              <button
                type="button"
                onClick={() => navigateTo('ramadan')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#f3f0e8]"
              >
                Ramadan & Qiyam ul Layl
              </button>
              <button
                type="button"
                onClick={() => navigateTo('charity')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#D6B77A]"
              >
                Orphan Care & Direct Relief
              </button>
              <button
                type="button"
                onClick={() => navigateTo('library')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#f3f0e8]"
              >
                Kalamullah Free Books
              </button>
              <button
                type="button"
                onClick={() => navigateTo('settings')}
                className="glass-action rounded-2xl p-3 text-left font-semibold text-[#a7d7c5]"
              >
                Themes & Elder Text Size
              </button>
            </div>
          </div>
        </div>
      )}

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
          showToast(`Mosque timetable saved for ${newMasjid.name}`);
        }}
      />

      {toast && (
        <div className="glass-quran-pill fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-medium text-[#f3f0e8]">
          {toast}
        </div>
      )}
    </div>
  );
}