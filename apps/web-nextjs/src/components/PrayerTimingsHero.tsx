'use client';

import React, { useState } from 'react';
import { CheckCircle2, LocateFixed, Navigation, Search, ShieldCheck } from 'lucide-react';
import {
  buildFivePrayerCards,
  CALCULATION_METHODS,
  cleanHHMM,
  formatTo12HourCompact,
  LocationWaqt,
} from '@/lib/islamic-core';

interface Props {
  locationLabel: string;
  hijriText: string;
  waqt: LocationWaqt | null;
  methodId: number;
  fiqhSchool: 'HANAFI' | 'SHAFI';
  capturingLoc: boolean;
  onChangeMethod: (id: number) => void;
  onToggleSchool: () => void;
  onSearchCity: (city: string) => void;
  onCaptureCurrentLocation: () => void;
}

export function PrayerTimingsHero({
  locationLabel,
  hijriText,
  waqt,
  methodId,
  fiqhSchool,
  capturingLoc,
  onChangeMethod,
  onToggleSchool,
  onSearchCity,
  onCaptureCurrentLocation,
}: Props) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const cards = buildFivePrayerCards(waqt);
  const imsak12 = formatTo12HourCompact(waqt?.timings.Imsak || waqt?.timings.Fajr || '--:--');
  const iftar12 = formatTo12HourCompact(waqt?.timings.Maghrib || '--:--');

  const gregorianDate = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onSearchCity(query.trim());
    setFocused(false);
  };

  return (
    <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
      {/* Top Location & Date Row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-medium text-[#9ca3af]">Prayer Times in</span>
          <h2 className="font-serif text-xl font-bold text-[#f3f0e8]">{locationLabel}</h2>
        </div>

        <div className="text-right">
          <div className="text-[11px] font-medium text-[#d6d3cb]">
            {gregorianDate} <span className="text-[#c8a265]">| {hijriText}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#3d7a68]/60 bg-[#1e2c29] px-2.5 py-0.5 text-[11px] font-medium text-[#a7d7c5]">
              <CheckCircle2 className="h-3 w-3 text-[#529984]" />
              <select
                value={methodId}
                onChange={(e) => onChangeMethod(Number(e.target.value))}
                className="bg-transparent text-[11px] font-medium text-[#a7d7c5] focus:outline-none"
                aria-label="Calculation authority"
              >
                {CALCULATION_METHODS.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#161920] text-[#f3f0e8]">
                    {m.name}
                  </option>
                ))}
              </select>
            </span>

            <button
              type="button"
              onClick={onToggleSchool}
              className="rounded-full border border-[#252932] bg-[#0f1115] px-2.5 py-0.5 text-[10px] font-semibold text-[#c8a265]"
            >
              {fiqhSchool === 'HANAFI' ? 'Hanafi' : 'Shafi'}
            </button>
          </div>
        </div>
      </div>

      {/* Location Search + "Use your current location" + Imsak / Iftar Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[210px]">
          <form onSubmit={handleSearch} className="flex items-center rounded-full border border-[#343a46] bg-[#0f1115] p-1 pl-3">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />
            <input
              value={query}
              onFocus={() => setFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type your location..."
              className="w-full bg-transparent px-2 py-1 text-xs text-[#f3f0e8] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#3d7a68] px-3.5 py-1 text-xs font-semibold text-white"
            >
              Search
            </button>
          </form>

          {focused && (
            <div className="mt-1.5 flex items-center justify-between rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setFocused(false);
                  onCaptureCurrentLocation();
                }}
                className="inline-flex items-center gap-2 font-medium text-[#a7d7c5]"
              >
                <Navigation className="h-3.5 w-3.5 text-[#529984]" />
                <span>{capturingLoc ? 'Capturing live GPS...' : 'Use your current location'}</span>
              </button>
              <button
                type="button"
                onClick={() => setFocused(false)}
                className="text-[11px] text-[#9ca3af]"
              >
                Close
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCaptureCurrentLocation}
            disabled={capturingLoc}
            className="inline-flex items-center gap-1 rounded-full border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-[11px] font-medium text-[#d6d3cb] hover:border-[#529984]"
            title="Use your current location"
          >
            <LocateFixed className="h-3 w-3 text-[#529984]" />
            <span>{capturingLoc ? 'Locating...' : 'GPS'}</span>
          </button>

          <div className="rounded-full border border-[#c8a265]/40 bg-[#1f1c16] px-3 py-1.5 text-[11px] font-semibold text-[#e5dec9] tabular-nums">
            Imsak {imsak12} <span className="mx-1 text-[#c8a265]">|</span> Iftar {iftar12}
          </div>
        </div>
      </div>

      {/* 5 Horizontal Prayer Cards (Fajr, Zuhr, Asr, Maghrib, Isha) with Active "Now" Highlight */}
      <div className="mt-3.5 grid grid-cols-5 gap-1.5 sm:gap-2">
        {cards.map((c) => (
          <div
            key={c.key}
            className={`flex flex-col justify-between rounded-xl border p-2.5 transition ${
              c.isNow
                ? 'border-2 border-[#529984] bg-[#1e2c29]/80'
                : 'border-[#252932] bg-[#0f1115]'
            }`}
          >
            <div>
              {c.isNow && (
                <span className="mb-1 inline-block rounded bg-[#3d7a68] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                  Now
                </span>
              )}
              <div className="text-[11px] font-semibold text-[#d6d3cb]">{c.label}</div>
              <div className="mt-1 font-serif text-sm sm:text-base font-bold text-[#f3f0e8] tabular-nums">
                {c.time12}
              </div>
            </div>

            <div className="mt-1.5 min-h-[14px] text-[10px] font-medium text-[#529984] tabular-nums">
              {c.countdownText || (c.time24 !== '--:--' ? cleanHHMM(c.time24) : '')}
            </div>
          </div>
        ))}
      </div>

      {/* 100% Free Forever Guarantee Banner */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#3d7a68]/40 bg-[#0f1115] px-3 py-2 text-[11px] text-[#a7d7c5]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <ShieldCheck className="h-3.5 w-3.5 text-[#529984]" />
          <span>100% Free Forever — Zero Ads & Zero Paid Upgrades</span>
        </span>
        <span className="text-[10px] text-[#9ca3af]">
          All Qari recitations, Hifz memorisation, Tafsirs & Hadith unlocked
        </span>
      </div>
    </div>
  );
}