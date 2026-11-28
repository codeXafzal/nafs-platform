'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, MapPin, Pause, Play, Sparkles } from 'lucide-react';

interface SeerahMilestone {
  id: string;
  yearLabel: string;
  hijriEra: string;
  ageLabel: string;
  title: string;
  placeName: string;
  x: number;
  y: number;
  summary: string;
  keyLesson: string;
}

const SEERAH_TIMELINE: SeerahMilestone[] = [
  {
    id: 'birth',
    yearLabel: '570 CE',
    hijriEra: '53 BH • Year of the Elephant',
    ageLabel: 'Birth',
    title: 'Birth of Prophet Muhammad ﷺ in Makkah',
    placeName: 'Makkah al-Mukarramah',
    x: 205,
    y: 235,
    summary:
      'Born in Makkah into Banu Hashim after the protection of the Kaaba. Raised with integrity and truthfulness, earning the title Al-Amin (The Trustworthy) across the city.',
    keyLesson: 'Character and honesty built trust long before public prophethood began.',
  },
  {
    id: 'hira',
    yearLabel: '610 CE',
    hijriEra: '13 BH • Ramadan',
    ageLabel: 'Age 40',
    title: 'First Revelation at Cave Hira',
    placeName: 'Jabal al-Nour (Cave Hira), Makkah',
    x: 215,
    y: 222,
    summary:
      'During solitary reflection in Cave Hira overlooking Makkah, Angel Jibril brought the opening verses of Surah Al-Alaq ("Iqra"), inaugurating the final revelation.',
    keyLesson: 'Seeking stillness and reflection prepares the heart for divine guidance.',
  },
  {
    id: 'abyssinia',
    yearLabel: '615 CE',
    hijriEra: '8 BH • First Migration',
    ageLabel: 'Age 45',
    title: 'Migration to Abyssinia (Axum)',
    placeName: 'Axum, Abyssinia (Across the Red Sea)',
    x: 92,
    y: 315,
    summary:
      'As persecution intensified in Makkah, the Prophet ﷺ advised vulnerable companions to seek refuge across the Red Sea under the just Christian ruler Negus (Ashama).',
    keyLesson: 'Protecting human dignity and seeking justice wherever it is found.',
  },
  {
    id: 'taif',
    yearLabel: '619 CE',
    hijriEra: '3 BH • Year of Sorrow',
    ageLabel: 'Age 49',
    title: 'Journey to Ta’if & Supplication of Mercy',
    placeName: 'Ta’if Highlands',
    x: 238,
    y: 252,
    summary:
      'Following the passing of Khadijah (RA) and Abu Talib, the Prophet ﷺ walked to Ta’if inviting its leaders to faith. Despite harsh rejection, he prayed for their future generations rather than their destruction.',
    keyLesson: 'Responded to hostility with patience, mercy, and hope for future generations.',
  },
  {
    id: 'isra',
    yearLabel: '620 CE',
    hijriEra: '2 BH • Rajab',
    ageLabel: 'Age 50',
    title: 'Al-Isra wal-Mi’raj (Night Journey)',
    placeName: 'Makkah to Masjid al-Aqsa, Jerusalem',
    x: 112,
    y: 62,
    summary:
      'Taken by night from Masjid al-Haram to Masjid al-Aqsa where he led all prior Prophets in prayer, then ascended through the heavens where the five daily Salah were gifted.',
    keyLesson: 'Salah is the direct spiritual ascension and daily anchor of every believer.',
  },
  {
    id: 'hijrah',
    yearLabel: '622 CE',
    hijriEra: '1 AH • Beginning of Islamic Calendar',
    ageLabel: 'Age 52',
    title: 'The Hijrah to Madinah al-Munawwarah',
    placeName: 'Madinah al-Munawwarah',
    x: 168,
    y: 158,
    summary:
      'Migrated northward to Yathrib (Madinah), established Masjid an-Nabawi, united the Muhajirun and Ansar in brotherhood, and drafted the Charter of Madinah.',
    keyLesson: 'Faith flourishes through community brotherhood, civic justice, and shared responsibility.',
  },
  {
    id: 'badr',
    yearLabel: '624 CE',
    hijriEra: '2 AH • 17 Ramadan',
    ageLabel: 'Age 54',
    title: 'Stand at Badr',
    placeName: 'Wells of Badr (Southwest of Madinah)',
    x: 146,
    y: 176,
    summary:
      'Outnumbered three-to-one, the believers stood firm at Badr relying on sincere du’a, discipline, and consultation, marking a decisive turning point for the nascent community.',
    keyLesson: 'Sincere reliance upon Allah paired with disciplined preparation overcomes odds.',
  },
  {
    id: 'uhud',
    yearLabel: '625 CE',
    hijriEra: '3 AH • Shawwal',
    ageLabel: 'Age 55',
    title: 'Lessons of Mount Uhud',
    placeName: 'Mount Uhud (North of Madinah)',
    x: 174,
    y: 145,
    summary:
      'North of Madinah at Mount Uhud, initial success shifted when archers left their post early. Even after suffering injuries, the Prophet ﷺ forgave his companions and consulted them gently.',
    keyLesson: 'Steadfast obedience to principle matters even when victory appears within reach.',
  },
  {
    id: 'khandaq',
    yearLabel: '627 CE',
    hijriEra: '5 AH • Shawwal',
    ageLabel: 'Age 57',
    title: 'Battle of the Trench (Al-Khandaq)',
    placeName: 'Northern Perimeter of Madinah',
    x: 162,
    y: 149,
    summary:
      'Acting on Salman al-Farsi’s (RA) counsel, the Prophet ﷺ worked alongside companions digging a defensive trench around Madinah, peacefully thwarting a 10,000-strong siege.',
    keyLesson: 'Wisdom, teamwork, and creative strategy prevent bloodshed.',
  },
  {
    id: 'hudaybiyyah',
    yearLabel: '628 CE',
    hijriEra: '6 AH • Dhul Qi’dah',
    ageLabel: 'Age 58',
    title: 'Treaty of Hudaybiyyah',
    placeName: 'Al-Hudaybiyyah (Outskirts of Makkah)',
    x: 194,
    y: 232,
    summary:
      'Signed a ten-year peace truce with Quraysh despite seemingly difficult terms. Revealed as a "Clear Victory" (Surah Al-Fath), the peace allowed Islam to spread rapidly across Arabia.',
    keyLesson: 'Strategic peace opens doors that conflict never could.',
  },
  {
    id: 'fath',
    yearLabel: '630 CE',
    hijriEra: '8 AH • 20 Ramadan',
    ageLabel: 'Age 60',
    title: 'Peaceful Opening of Makkah',
    placeName: 'Kaaba, Makkah al-Mukarramah',
    x: 205,
    y: 235,
    summary:
      'Entered Makkah peacefully with 10,000 companions, cleared the Kaaba of idols, and declared general amnesty to former adversaries: "Go, for you are free."',
    keyLesson: 'True strength is demonstrated through humility and forgiveness at the height of power.',
  },
  {
    id: 'arafat',
    yearLabel: '632 CE',
    hijriEra: '10 AH • 9 Dhul Hijjah',
    ageLabel: 'Age 62–63',
    title: 'Farewell Pilgrimage & Sermon at Arafat',
    placeName: 'Plain of Arafat, Makkah',
    x: 218,
    y: 240,
    summary:
      'Addressed over 100,000 companions at Mount Arafat proclaiming universal human equality, sanctity of life and property, and the rights of women before returning to Madinah.',
    keyLesson: 'All humanity stands equal before Allah; superiority lies only in righteousness (Taqwa).',
  },
];

export function SeerahBiographyView() {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= SEERAH_TIMELINE.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3400);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const current = SEERAH_TIMELINE[activeIndex];
  const visitedPathPoints = SEERAH_TIMELINE.slice(0, activeIndex + 1)
    .map((m) => `${m.x},${m.y}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Interactive Seerah Atlas • 570 – 632 CE
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">
              Life of Prophet Muhammad ﷺ
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isPlaying && activeIndex === SEERAH_TIMELINE.length - 1) {
                setActiveIndex(0);
              }
              setIsPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3d7a68] px-3.5 py-2 text-xs font-semibold text-white"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause Map Tour' : 'Play Year-by-Year Tour'}</span>
          </button>
        </div>

        {/* Interactive Animated Geographic SVG Map */}
        <div className="relative mt-3.5 overflow-hidden rounded-xl border border-[#252932] bg-[#0b0e13]">
          <svg viewBox="0 0 360 350" className="h-64 w-full select-none">
            <g stroke="#1b202b" strokeWidth="1">
              <line x1="0" y1="70" x2="360" y2="70" />
              <line x1="0" y1="140" x2="360" y2="140" />
              <line x1="0" y1="210" x2="360" y2="210" />
              <line x1="0" y1="280" x2="360" y2="280" />
              <line x1="90" y1="0" x2="90" y2="350" />
              <line x1="180" y1="0" x2="180" y2="350" />
              <line x1="270" y1="0" x2="270" y2="350" />
            </g>

            {/* Arabian Peninsula Landmass */}
            <path
              d="M 85,20 L 125,45 L 145,140 L 195,260 L 235,345 L 355,345 L 355,20 Z"
              fill="#151a22"
              stroke="#26303d"
              strokeWidth="1.5"
            />
            {/* Abyssinia / Horn of Africa Coast */}
            <path
              d="M 0,180 L 65,215 L 118,345 L 0,345 Z"
              fill="#141820"
              stroke="#26303d"
              strokeWidth="1.5"
            />

            <text x="115" y="215" fill="#2c4a5e" fontSize="9" fontWeight="600" transform="rotate(64 115,215)">
              RED SEA
            </text>
            <text x="242" y="135" fill="#374151" fontSize="10" fontWeight="700" letterSpacing="2">
              ARABIAN PENINSULA
            </text>
            <text x="18" y="285" fill="#374151" fontSize="9" fontWeight="600">
              ABYSSINIA
            </text>
            <text x="122" y="54" fill="#6b7280" fontSize="8">
              Al-Aqsa
            </text>
            <text x="176" y="160" fill="#9ca3af" fontSize="9" fontWeight="600">
              Madinah
            </text>
            <text x="214" y="236" fill="#9ca3af" fontSize="9" fontWeight="600">
              Makkah
            </text>

            {activeIndex > 0 && (
              <polyline
                points={visitedPathPoints}
                fill="none"
                stroke="#c8a265"
                strokeWidth="2"
                strokeDasharray="4 3"
                opacity="0.85"
              />
            )}

            {SEERAH_TIMELINE.map((m, idx) => {
              const isSelected = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <g
                  key={m.id}
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveIndex(idx);
                  }}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r="13"
                      fill="#529984"
                      opacity="0.28"
                      className="animate-ping"
                    />
                  )}
                  <circle
                    cx={m.x}
                    cy={m.y}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? '#529984' : isPast ? '#c8a265' : '#374151'}
                    stroke="#0f1115"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>

          <div className="flex items-center justify-between border-t border-[#252932] bg-[#0f1115]/95 px-3 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#a7d7c5]">
              <MapPin className="h-3.5 w-3.5 text-[#529984]" />
              <span>{current.placeName}</span>
            </span>
            <span className="font-semibold text-[#c8a265]">{current.yearLabel}</span>
          </div>
        </div>

        {/* Year Scrubber Pills */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {SEERAH_TIMELINE.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveIndex(idx);
              }}
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                idx === activeIndex
                  ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5] font-semibold'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af] hover:text-[#f3f0e8]'
              }`}
            >
              {item.yearLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Milestone Narrative Card */}
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#252932] pb-2.5">
          <span className="text-xs font-semibold text-[#c8a265]">{current.hijriEra}</span>
          <span className="rounded-md border border-[#252932] bg-[#0f1115] px-2 py-0.5 text-[11px] font-medium text-[#a7d7c5]">
            {current.ageLabel}
          </span>
        </div>

        <h3 className="mt-3 font-serif text-base font-bold text-[#f3f0e8]">{current.title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-[#d6d3cb]">{current.summary}</p>

        <div className="mt-3 rounded-lg border border-[#3d7a68]/40 bg-[#0f1115] p-3 text-xs text-[#a7d7c5]">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#529984]">
            <Sparkles className="h-3 w-3" /> Prophetic Wisdom
          </div>
          <p>{current.keyLesson}</p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#252932] pt-3">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => {
              setIsPlaying(false);
              setActiveIndex((i) => Math.max(0, i - 1));
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-1.5 text-xs font-medium text-[#d6d3cb] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous Year
          </button>

          <span className="inline-flex items-center gap-1 text-[11px] text-[#9ca3af]">
            <Compass className="h-3.5 w-3.5 text-[#529984]" />
            Stage {activeIndex + 1} of {SEERAH_TIMELINE.length}
          </span>

          <button
            type="button"
            disabled={activeIndex === SEERAH_TIMELINE.length - 1}
            onClick={() => {
              setIsPlaying(false);
              setActiveIndex((i) => Math.min(SEERAH_TIMELINE.length - 1, i + 1));
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#3d7a68] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            Next Year <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}