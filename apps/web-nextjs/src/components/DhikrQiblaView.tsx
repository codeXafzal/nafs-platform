'use client';

import React, { useEffect, useState } from 'react';
import { Compass, RotateCcw } from 'lucide-react';
import { calculateQiblaBearing } from '@/lib/islamic-core';

const DHIKR_PRESETS = [
  { ar: 'سُبْحَانَ اللَّهِ', en: 'SubhanAllah (Glory be to Allah)', target: 33 },
  { ar: 'الْحَمْدُ لِلَّهِ', en: 'Alhamdulillah (All praise is for Allah)', target: 33 },
  { ar: 'اللَّهُ أَكْبَرُ', en: 'Allahu Akbar (Allah is the Greatest)', target: 34 },
  { ar: 'أَسْتَغْفِرُ اللَّهَ', en: 'Astaghfirullah (I seek Allah\'s forgiveness)', target: 100 },
];

export function DhikrQiblaView({ coords }: { coords: { lat: number; lng: number } }) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [count, setCount] = useState(0);
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState('Tap Calibrate to align compass sensor');

  const qiblaBearing = calculateQiblaBearing(coords.lat, coords.lng);
  const current = DHIKR_PRESETS[presetIdx];

  // Keep phone screen awake during post-Salah Tasbih
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null;
    if ('wakeLock' in navigator) {
      (navigator as Navigator & { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } })
        .wakeLock.request('screen')
        .then((lock) => { wakeLock = lock; })
        .catch(() => {});
    }
    return () => {
      if (wakeLock) wakeLock.release().catch(() => {});
    };
  }, []);

  const handleTap = () => {
    setCount((c) => c + 1);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }
  };

  const enableCompass = async () => {
    setSensorStatus(`Kaaba Bearing: ${qiblaBearing.toFixed(1)}° from True North`);
    const devOrient = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOrient.requestPermission === 'function') {
      try {
        const perm = await devOrient.requestPermission();
        if (perm !== 'granted') {
          setSensorStatus(`Permission denied • Kaaba is ${qiblaBearing.toFixed(1)}° from True North`);
          return;
        }
      } catch {}
    }

    const onOrient = (e: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      if (typeof e.webkitCompassHeading === 'number') {
        setHeading(e.webkitCompassHeading);
      } else if (e.alpha !== null) {
        setHeading(360 - e.alpha);
      }
    };

    window.addEventListener('deviceorientationabsolute', onOrient as EventListener);
    window.addEventListener('deviceorientation', onOrient as EventListener);
  };

  const needleRotation = heading !== null ? qiblaBearing - heading : qiblaBearing;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-5 text-center">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
          Post-Salah Tasbih & Adhkar
        </span>
        <div className="mt-4 text-3xl font-semibold text-[#f3f0e8]">{current.ar}</div>
        <div className="mt-1 text-xs text-[#9ca3af]">{current.en}</div>

        <div className="my-5 font-serif text-5xl font-bold text-[#f3f0e8] tabular-nums">
          {count} <span className="text-xl font-normal text-[#6b7280]">/ {current.target}</span>
        </div>

        <div className="flex justify-center gap-2.5">
          <button
            onClick={handleTap}
            className="rounded-lg bg-[#3d7a68] px-8 py-3 text-sm font-semibold text-white active:opacity-90"
          >
            Count Dhikr
          </button>
          <button
            onClick={() => setCount(0)}
            className="rounded-lg border border-[#252932] bg-[#0f1115] px-3.5 py-3 text-[#9ca3af]"
            title="Reset counter"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {DHIKR_PRESETS.map((p, i) => (
            <button
              key={p.en}
              onClick={() => { setPresetIdx(i); setCount(0); }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                presetIdx === i
                  ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
              }`}
            >
              {p.en.split(' ')[0]} ({p.target})
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#252932] bg-[#161920] p-5 text-center">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#529984]">
          <Compass className="h-4 w-4" /> True-North Qibla Direction (Works Offline)
        </div>
        <p className="mt-1 text-xs text-[#9ca3af]">{sensorStatus}</p>

        <div className="relative mx-auto my-5 flex h-48 w-48 items-center justify-center rounded-full border-2 border-[#2e3542] bg-[#0f1115]">
          <span className="absolute top-2 text-[10px] font-bold text-[#6b7280]">N</span>
          <div
            style={{ transform: `rotate(${needleRotation}deg)` }}
            className="h-32 w-1 rounded-full bg-gradient-to-t from-[#374151] via-[#6b7280] to-[#c8a265] transition-transform duration-150"
          />
        </div>

        <button
          onClick={enableCompass}
          className="rounded-lg border border-[#252932] bg-[#0f1115] px-4 py-2 text-xs font-medium text-[#d1d5db]"
        >
          Calibrate Compass Sensor
        </button>
      </div>
    </div>
  );
}