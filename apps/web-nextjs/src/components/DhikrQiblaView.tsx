'use client';

import React, { useEffect, useState } from 'react';
import { Compass, Droplets, Heart, RotateCcw, Sparkles, Sprout, Trees } from 'lucide-react';
import { calculateQiblaBearing } from '@/lib/islamic-core';

interface Props {
  coords: { lat: number; lng: number };
}

interface DhikrPreset {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  target: number;
  mercyReflection: string;
}

const DHIKR_PRESETS: DhikrPreset[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'SubhanAllah',
    meaning: 'Glory be to Allah',
    target: 33,
    mercyReflection: 'Sincere glorification of Allah — planting seeds of good deeds and hoping for His Mercy.',
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Alhamdulillah',
    meaning: 'All praise is due to Allah',
    target: 33,
    mercyReflection: 'Gratitude to Allah SWT nurtures good deeds and invites His abundant Rahmah.',
  },
  {
    id: 'allahuakbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allahu Akbar',
    meaning: 'Allah is the Greatest',
    target: 34,
    mercyReflection: 'Magnifying Allah SWT humbles the heart and strengthens devotion.',
  },
  {
    id: 'istighfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullah',
    meaning: 'I seek forgiveness from Allah',
    target: 100,
    mercyReflection: 'Seeking forgiveness opens the doors of Allah SWT’s vast Mercy and forgiveness.',
  },
  {
    id: 'durood',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    transliteration: 'Allahumma salli ‘ala Muhammad',
    meaning: 'O Allah, send blessings upon Muhammad ﷺ',
    target: 100,
    mercyReflection: 'Sending salawat upon the Prophet ﷺ brings tenfold Mercy from Allah SWT.',
  },
];

export function DhikrQiblaView({ coords }: Props) {
  const [selectedPreset, setSelectedPreset] = useState<DhikrPreset>(DHIKR_PRESETS[0]);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [groveTrees, setGroveTrees] = useState<number>(0);
  const [waterSplash, setWaterSplash] = useState<boolean>(false);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);

  useEffect(() => {
    const savedCycle = Number(localStorage.getItem('nafs_dhikr_cycle') || '0');
    const savedTrees = Number(localStorage.getItem('nafs_orchard_trees') || '0');
    setCycleCount(savedCycle);
    setGroveTrees(savedTrees);

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof ev.webkitCompassHeading === 'number') {
        setDeviceHeading(ev.webkitCompassHeading);
      } else if (typeof e.alpha === 'number') {
        setDeviceHeading(360 - e.alpha);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const handleDhikrTap = () => {
    const nextSession = sessionCount + 1;
    let nextCycle = cycleCount + 1;
    let nextTrees = groveTrees;

    // 100 sincere remembrances nurture a full tree in the garden
    if (nextCycle >= 100) {
      nextTrees += 1;
      nextCycle = 0;
      setGroveTrees(nextTrees);
      localStorage.setItem('nafs_orchard_trees', String(nextTrees));
    }

    setSessionCount(nextSession);
    setCycleCount(nextCycle);
    localStorage.setItem('nafs_dhikr_cycle', String(nextCycle));

    setWaterSplash(true);
    setTimeout(() => setWaterSplash(false), 420);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }
  };

  const growthStage =
    cycleCount < 15
      ? { level: 1, name: 'Seedling in Soil' }
      : cycleCount < 35
      ? { level: 2, name: 'Fresh Green Sprout' }
      : cycleCount < 60
      ? { level: 3, name: 'Growing Sapling' }
      : cycleCount < 85
      ? { level: 4, name: 'Blossoming Shrub' }
      : { level: 5, name: 'Flourishing Tree' };

  const progressPct = Math.min(100, cycleCount);
  const qiblaBearing = Math.round(calculateQiblaBearing(coords.lat, coords.lng));
  const needleRotation = deviceHeading !== null ? qiblaBearing - deviceHeading : qiblaBearing;

  return (
    <div className="space-y-4">
      {/* 1. TASBIH — SEEKING ALLAH'S MERCY & GOOD DEEDS */}
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
              Tasbih • Good Deeds & Allah's Mercy
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">{growthStage.name}</h2>
          </div>

          <div className="flex items-center gap-2">
            {groveTrees > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#3d7a68]/60 bg-[#1e2c29] px-2.5 py-1 text-xs font-semibold text-[#a7d7c5]">
                <Trees className="h-3.5 w-3.5 text-[#529984]" />
                <span>{groveTrees} {groveTrees === 1 ? 'Tree' : 'Trees'}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#c8a265]/40 bg-[#1f1c16] px-2.5 py-1 text-[11px] font-medium text-[#e5dec9]">
              <Heart className="h-3 w-3 text-[#c8a265]" />
              <span>Seeking Rahmah</span>
            </span>
          </div>
        </div>

        {/* Animated Growing Plant SVG */}
        <div className="relative mt-3 flex flex-col items-center justify-center overflow-hidden rounded-xl border border-[#252932] bg-gradient-to-b from-[#0f141c] to-[#131b18] pt-4 pb-2.5">
          {waterSplash && (
            <div className="absolute top-3 right-4 inline-flex items-center gap-1 rounded-full bg-[#3d7a68]/30 px-2.5 py-0.5 text-[11px] font-medium text-[#a7d7c5] animate-bounce">
              <Droplets className="h-3 w-3" /> Ya Allah, grant Rahmah
            </div>
          )}

          <svg viewBox="0 0 220 150" className="h-36 w-56">
            <ellipse cx="110" cy="138" rx="75" ry="10" fill="#2a221b" />
            <ellipse cx="110" cy="136" rx="52" ry="6" fill="#3a2e24" />

            {growthStage.level === 1 && (
              <ellipse cx="110" cy="131" rx="6" ry="4" fill="#c8a265" />
            )}

            {growthStage.level >= 2 && (
              <path
                d={
                  growthStage.level === 2
                    ? 'M 110,135 Q 108,120 110,108'
                    : growthStage.level === 3
                    ? 'M 110,135 Q 106,105 110,80'
                    : 'M 110,135 Q 105,95 110,55'
                }
                stroke="#4d8b6f"
                strokeWidth={growthStage.level >= 4 ? '6' : '3.5'}
                strokeLinecap="round"
                fill="none"
              />
            )}

            {growthStage.level >= 2 && (
              <>
                <ellipse cx="98" cy="112" rx="11" ry="5" transform="rotate(-25 98 112)" fill="#529984" />
                <ellipse cx="122" cy="108" rx="11" ry="5" transform="rotate(25 122 108)" fill="#68b39b" />
              </>
            )}

            {growthStage.level >= 3 && (
              <>
                <ellipse cx="92" cy="88" rx="15" ry="7" transform="rotate(-20 92 88)" fill="#3d7a68" />
                <ellipse cx="128" cy="84" rx="15" ry="7" transform="rotate(20 128 84)" fill="#529984" />
                <circle cx="110" cy="74" r="14" fill="#468c76" />
              </>
            )}

            {growthStage.level >= 4 && (
              <>
                <circle cx="88" cy="64" r="20" fill="#3d7a68" />
                <circle cx="132" cy="64" r="20" fill="#3d7a68" />
                <circle cx="110" cy="48" r="24" fill="#529984" />
                <circle cx="94" cy="54" r="3.5" fill="#f3f0e8" />
                <circle cx="125" cy="52" r="3.5" fill="#f3f0e8" />
                <circle cx="110" cy="36" r="3.5" fill="#f3f0e8" />
              </>
            )}

            {growthStage.level >= 5 && (
              <>
                <circle cx="86" cy="68" r="4.5" fill="#c8a265" />
                <circle cx="134" cy="68" r="4.5" fill="#c8a265" />
                <circle cx="104" cy="46" r="4.5" fill="#c8a265" />
                <circle cx="119" cy="56" r="4.5" fill="#c8a265" />
              </>
            )}
          </svg>

          <div className="w-full px-4 pt-1">
            <div className="mb-1 flex justify-between text-[10px] text-[#9ca3af]">
              <span>Nurtured with Sincere Remembrance</span>
              <span className="tabular-nums">{cycleCount} / 100 Adhkar</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f1115]">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-[#529984] transition-all duration-300"
              />
            </div>
          </div>
        </div>

        {/* Dhikr Selector Pills */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {DHIKR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedPreset(preset);
                setSessionCount(0);
              }}
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                selectedPreset.id === preset.id
                  ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
              }`}
            >
              {preset.transliteration}
            </button>
          ))}
        </div>

        {/* Active Dhikr Display & Tap Button */}
        <div className="mt-3 rounded-xl border border-[#252932] bg-[#0f1115] p-4 text-center">
          <div className="text-2xl font-bold text-[#f3f0e8]">{selectedPreset.arabic}</div>
          <div className="mt-1 text-sm font-semibold text-[#c8a265]">{selectedPreset.transliteration}</div>
          <div className="text-xs text-[#9ca3af]">{selectedPreset.meaning}</div>

          <button
            type="button"
            onClick={handleDhikrTap}
            className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-[#529984] bg-[#1e2c29] py-5 text-[#f3f0e8] active:scale-[0.99]"
          >
            <span className="font-serif text-3xl font-bold tabular-nums">
              {sessionCount} <span className="text-base font-normal text-[#9ca3af]">/ {selectedPreset.target}</span>
            </span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#a7d7c5]">
              <Sprout className="h-4 w-4 text-[#529984]" />
              <span>Recite for Good Deeds & Allah's Mercy</span>
            </span>
          </button>

          <div className="mt-3 flex items-center justify-between text-[11px] text-[#9ca3af]">
            <span className="inline-flex items-center gap-1 text-left">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#c8a265]" />
              <span>{selectedPreset.mercyReflection}</span>
            </span>
            <button
              type="button"
              onClick={() => setSessionCount(0)}
              className="ml-2 inline-flex shrink-0 items-center gap-1 rounded border border-[#252932] bg-[#161920] px-2 py-1 text-[10px] text-[#d6d3cb]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* 2. QIBLA COMPASS */}
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Direction to Kaaba, Makkah
            </span>
            <h3 className="font-serif text-base font-bold text-[#f3f0e8]">Qibla Bearing: {qiblaBearing}°</h3>
          </div>
          <Compass className="h-5 w-5 text-[#529984]" />
        </div>

        <div className="my-4 flex flex-col items-center justify-center">
          <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-2 border-[#252932] bg-[#0f1115]">
            <span className="absolute top-2 text-[10px] font-bold text-[#9ca3af]">N</span>
            <span className="absolute bottom-2 text-[10px] font-bold text-[#9ca3af]">S</span>
            <span className="absolute left-2.5 text-[10px] font-bold text-[#9ca3af]">W</span>
            <span className="absolute right-2.5 text-[10px] font-bold text-[#9ca3af]">E</span>

            <div
              style={{ transform: `rotate(${needleRotation}deg)` }}
              className="flex h-24 w-1.5 flex-col items-center transition-transform duration-300"
            >
              <div className="h-12 w-1.5 rounded-t-full bg-[#529984]" />
              <div className="h-12 w-1 rounded-b-full bg-[#374151]" />
            </div>
            <div className="absolute h-3 w-3 rounded-full bg-[#c8a265]" />
          </div>
          <p className="mt-2 text-[11px] text-[#9ca3af]">
            {deviceHeading !== null
              ? 'Live phone compass active — align green needle straight up'
              : `Turn ${qiblaBearing}° clockwise from True North`}
          </p>
        </div>
      </div>
    </div>
  );
}