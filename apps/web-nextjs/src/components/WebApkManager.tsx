'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, CloudDownload, RefreshCw, Smartphone, WifiOff } from 'lucide-react';

const ESSENTIAL_OFFLINE_SURAHS = [
  { id: 1, name: 'Al-Fatihah' },
  { id: 18, name: 'Al-Kahf' },
  { id: 36, name: 'Ya-Sin' },
  { id: 55, name: 'Ar-Rahman' },
  { id: 56, name: 'Al-Waqi’ah' },
  { id: 67, name: 'Al-Mulk' },
  { id: 112, name: 'Al-Ikhlas' },
  { id: 113, name: 'Al-Falaq' },
  { id: 114, name: 'An-Nas' },
];

export function WebApkStatusBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOffline(!navigator.onLine);

    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onSwUpdate = (e: Event) => {
      const custom = e as CustomEvent<ServiceWorker>;
      if (custom.detail) setWaitingWorker(custom.detail);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('nafs-sw-update', onSwUpdate);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('nafs-sw-update', onSwUpdate);
    };
  }, []);

  const applyAppUpdate = () => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => window.location.reload(), 250);
  };

  if (!isOffline && !waitingWorker) return null;

  return (
    <div className="mb-3 space-y-2">
      {isOffline && (
        <div className="glass-reminder flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-2 text-[#D6B77A]">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Offline Mode — Salah logs, bookmarks & cached Surahs remain ready.</span>
          </span>
        </div>
      )}

      {waitingWorker && (
        <div className="glass-reminder flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs">
          <span className="font-medium text-[#f3f0e8]">A new version of Nafs WebAPK is ready.</span>
          <button
            type="button"
            onClick={applyAppUpdate}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#3d7a68] px-3 py-1.5 font-semibold text-white"
          >
            <RefreshCw className="h-3 w-3" /> Update Now
          </button>
        </div>
      )}
    </div>
  );
}

export function WebApkOfflinePackCard({ onNotify }: { onNotify: (msg: string) => void }) {
  const [isInstalledStandalone, setIsInstalledStandalone] = useState(false);
  const [cachingSurahs, setCachingSurahs] = useState(false);
  const [cachedCount, setCachedCount] = useState<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalledStandalone(standalone);

    const saved = Number(localStorage.getItem('nafs_offline_pack_count') || '0');
    setCachedCount(saved);
  }, []);

  const downloadOfflineSurahPack = async () => {
    setCachingSurahs(true);
    let successCount = 0;

    for (const s of ESSENTIAL_OFFLINE_SURAHS) {
      try {
        const url = `https://api.alquran.cloud/v1/surah/${s.id}/editions/quran-uthmani,ar.alafasy,en.sahih`;
        const res = await fetch(url);
        if (res.ok) {
          successCount += 1;
        }
      } catch {}
    }

    setCachedCount(successCount);
    localStorage.setItem('nafs_offline_pack_count', String(successCount));
    setCachingSurahs(false);
    onNotify(`Cached ${successCount} essential Surahs for offline reading`);
  };

  return (
    <div className="glass-action rounded-3xl p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-serif text-base font-bold text-[#f3f0e8]">
          <Smartphone className="h-4 w-4 text-[#D6B77A]" />
          <span>WebAPK & Offline Sanctuary</span>
        </div>
        <span className="rounded-full border border-[#529984]/50 bg-[#1e2c29] px-2.5 py-0.5 text-[10px] font-semibold text-[#a7d7c5]">
          {isInstalledStandalone ? 'Installed WebAPK' : 'Browser Mode'}
        </span>
      </div>

      <p className="leading-relaxed text-[#d6d3cb]">
        {isInstalledStandalone
          ? 'Nafs is running as a standalone WebAPK on your device with full home-screen shortcuts.'
          : 'To install as a native-style WebAPK on Android Chrome, tap menu (⋮) → Install app. On iPhone Safari, tap Share → Add to Home Screen.'}
      </p>

      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#252932] bg-[#0f1115] p-3">
        <div>
          <div className="font-semibold text-[#f3f0e8]">Essential Offline Quran Pack</div>
          <div className="text-[11px] text-[#9ca3af]">
            {cachedCount > 0
              ? `${cachedCount} Surahs (Al-Fatihah, Al-Kahf, Ya-Sin, Ar-Rahman, Al-Mulk, Quls) cached`
              : 'Pre-download 9 essential Surahs for airplane & masjid mode'}
          </div>
        </div>

        <button
          type="button"
          onClick={downloadOfflineSurahPack}
          disabled={cachingSurahs}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#3d7a68] px-3 py-2 font-semibold text-white disabled:opacity-50"
        >
          {cachingSurahs ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : cachedCount >= ESSENTIAL_OFFLINE_SURAHS.length ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <CloudDownload className="h-3.5 w-3.5" />
          )}
          <span>{cachingSurahs ? 'Caching...' : cachedCount > 0 ? 'Refresh Pack' : 'Download'}</span>
        </button>
      </div>
    </div>
  );
}