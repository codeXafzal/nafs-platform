'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Moon, Sparkles, Sun } from 'lucide-react';
import { cleanHHMM, LocationWaqt, parseBoardMinutes } from '@/lib/islamic-core';
import { formatMinsTo12h } from '@/lib/salah-alarm-engine';

interface Props {
  waqt: LocationWaqt | null;
  locationLabel: string;
  initialSection?: 'ramadan' | 'qiyam';
}

export function RamadanAndNightPrayerView({ waqt, locationLabel, initialSection = 'ramadan' }: Props) {
  const [section, setSection] = useState<'ramadan' | 'qiyam'>(initialSection);
  const [completedJuz, setCompletedJuz] = useState<number[]>([]);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    const raw = localStorage.getItem('nafs_khatmah_juz');
    if (raw) {
      try {
        setCompletedJuz(JSON.parse(raw));
      } catch {}
    }
  }, []);

  const toggleJuz = (juzNum: number) => {
    const next = completedJuz.includes(juzNum)
      ? completedJuz.filter((x) => x !== juzNum)
      : [...completedJuz, juzNum].sort((a, b) => a - b);
    setCompletedJuz(next);
    localStorage.setItem('nafs_khatmah_juz', JSON.stringify(next));
  };

  const suhoorEnds = waqt ? cleanHHMM(waqt.timings.Fajr) : '--:--';
  const iftarStarts = waqt ? cleanHHMM(waqt.timings.Maghrib) : '--:--';

  // Calculate Last Third of the Night (Maghrib to Fajr duration / 3)
  let lastThirdTime = '--:--';
  if (waqt) {
    const maghribM = parseBoardMinutes(cleanHHMM(waqt.timings.Maghrib), 'MAGHRIB');
    const fajrM = parseBoardMinutes(cleanHHMM(waqt.timings.Fajr), 'FAJR');
    if (maghribM !== null && fajrM !== null) {
      const nightDuration = (fajrM + 1440 - maghribM) % 1440;
      const lastThirdStart = (fajrM + 1440 - Math.round(nightDuration / 3)) % 1440;
      lastThirdTime = formatMinsTo12h(lastThirdStart);
    }
  }

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="glass-action grid grid-cols-2 gap-1.5 rounded-2xl p-1.5 text-xs">
        <button
          type="button"
          onClick={() => setSection('ramadan')}
          className={`rounded-xl py-2 font-semibold transition ${
            section === 'ramadan' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af]'
          }`}
        >
          Ramadan & Fasting
        </button>
        <button
          type="button"
          onClick={() => setSection('qiyam')}
          className={`rounded-xl py-2 font-semibold transition ${
            section === 'qiyam' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af]'
          }`}
        >
          Taraweeh & Qiyam ul Layl
        </button>
      </div>

      {section === 'ramadan' ? (
        <div className="space-y-4">
          {/* Today's Suhoor & Iftar Horizon */}
          <div className="glass-reminder rounded-3xl p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              Fasting Horizon • {locationLabel}
            </span>
            <h2 className="mt-0.5 font-serif text-lg font-bold text-[#f3f0e8]">
              Suhoor & Iftar Schedule
            </h2>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
                  <Moon className="h-3.5 w-3.5 text-[#529984]" />
                  <span>Suhoor Ends (Fajr)</span>
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-[#f3f0e8] tabular-nums">
                  {suhoorEnds}
                </div>
              </div>

              <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
                  <Sun className="h-3.5 w-3.5 text-[#D6B77A]" />
                  <span>Iftar Time (Maghrib)</span>
                </div>
                <div className="mt-1 font-serif text-xl font-bold text-[#D6B77A] tabular-nums">
                  {iftarStarts}
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-[#252932] bg-[#0f1115] p-3 text-xs">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#D6B77A]">
                Authentic Dua Upon Breaking Fast (Sunan Abi Dawud 2357)
              </div>
              <p className="arabic-script mt-1 text-lg text-[#f3f0e8]">
                ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ
              </p>
              <p className="mt-1 text-[11px] italic text-[#9ca3af]">
                Dhahabadh-dhama’u wabtallatil-‘uruqu wa thabatal-ajru in sha’ Allah — “The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.”
              </p>
            </div>
          </div>

          {/* 30-Juz Quran Khatmah Completion Tracker */}
          <div className="glass-action rounded-3xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
                  30-Juz Quran Completion
                </span>
                <h3 className="font-serif text-base font-bold text-[#f3f0e8]">
                  Personal Khatmah Tracker ({completedJuz.length}/30 Juz)
                </h3>
              </div>
              <BookOpen className="h-4 w-4 text-[#D6B77A]" />
            </div>

            <div className="mt-3 grid grid-cols-5 gap-1.5 sm:grid-cols-6">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
                const done = completedJuz.includes(juz);
                return (
                  <button
                    key={juz}
                    type="button"
                    onClick={() => toggleJuz(juz)}
                    className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                      done
                        ? 'border-[#529984] bg-[#3d7a68] text-white'
                        : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                    <span>Juz {juz}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="glass-reminder rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
                  Night Worship & Tahajjud
                </span>
                <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">
                  Taraweeh & Qiyam ul Layl
                </h2>
              </div>
              <Sparkles className="h-5 w-5 text-[#D6B77A]" />
            </div>

            <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-3.5">
              <div className="text-[11px] text-[#9ca3af]">
                Last Third of the Night Begins Tonight ({locationLabel})
              </div>
              <div className="mt-1 font-serif text-2xl font-bold text-[#D6B77A] tabular-nums">
                {lastThirdTime} <span className="text-xs font-normal text-[#9ca3af]">until Fajr ({suhoorEnds})</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#d6d3cb]">
                Prophet Muhammad ﷺ informed us that our Lord descends to the lowest heaven in the final third of every night, asking: “Who is supplicating to Me that I may answer him? Who is asking of Me that I may give him?” <em>(Sahih al-Bukhari 1145)</em>
              </p>
            </div>

            <div className="space-y-2 text-xs text-[#d6d3cb]">
              <h3 className="font-semibold text-[#f3f0e8]">How to Offer Qiyam & Taraweeh</h3>
              <p>
                • <strong>Two by Two:</strong> Prophet Muhammad ﷺ said: “The night prayer is offered two rakahs at a time, and when one of you fears the approach of dawn, he prays one rakah as Witr.” <em>(Sahih al-Bukhari 990)</em>
              </p>
              <p>
                • <strong>Authentic Laylatul Qadr Supplication:</strong> <em>Allahumma innaka Afuwwun tuhibbul-afwa fa’fu anni</em> — “O Allah, You are Most Pardoning and love to pardon, so pardon me.” <em>(Tirmidhi 3513)</em>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}