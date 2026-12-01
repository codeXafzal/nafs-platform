'use client';

import React, { useState } from 'react';
import { BookOpen, Heart, Sparkles, Users } from 'lucide-react';

interface Props {
  onOpenSurah: (surahId: number) => void;
}

const SHORT_SURAHS_FOR_FAMILY = [
  { id: 1, title: 'Surah Al-Fatihah', theme: 'The Opening — recited in every Rakah of Salah' },
  { id: 112, title: 'Surah Al-Ikhlas', theme: 'Pure Tawhid — Oneness of Allah SWT' },
  { id: 113, title: 'Surah Al-Falaq', theme: 'Seeking Allah’s protection at dawn and night' },
  { id: 114, title: 'Surah An-Nas', theme: 'Refuge in the Lord of Mankind' },
  { id: 103, title: 'Surah Al-Asr', theme: 'Value of time, faith, good deeds & patience' },
  { id: 108, title: 'Surah Al-Kawthar', theme: 'Gratitude, Salah & generosity' },
];

const DAILY_ADAB_LESSONS = [
  {
    title: 'Saying Bismillah & Eating with the Right Hand',
    hadith: 'Prophet Muhammad ﷺ taught young Umar ibn Abi Salamah: "Mention the Name of Allah, eat with your right hand, and eat from what is nearest to you." (Sahih al-Bukhari 5376)',
  },
  {
    title: 'Spreading Salaam & Smiling at Others',
    hadith: 'Prophet Muhammad ﷺ said: "Your smiling in the face of your brother is charity." (Jami` at-Tirmidhi 1956)',
  },
  {
    title: 'Kindness to Parents, Elders & Animals',
    hadith: 'Prophet Muhammad ﷺ said: "He is not of us who does not show mercy to our young ones and respect to our elders." (Jami` at-Tirmidhi 1919)',
  },
];

export function FamilyLearningView({ onOpenSurah }: Props) {
  const [tab, setTab] = useState<'surahs' | 'adab'>('surahs');

  return (
    <div className="space-y-4">
      <div className="glass-reminder rounded-3xl p-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
          <Users className="h-4 w-4" />
          <span>Family & Children's Islamic Learning</span>
        </div>
        <h2 className="mt-1 font-serif text-lg font-bold text-[#f3f0e8]">
          Nurturing Love for the Quran & Sunnah at Home
        </h2>
        <p className="mt-1 text-xs text-[#d6d3cb]">
          Read short Surahs together and practice gentle Prophetic manners (Adab) as a family.
        </p>
      </div>

      <div className="glass-action grid grid-cols-2 gap-1.5 rounded-2xl p-1.5 text-xs">
        <button
          type="button"
          onClick={() => setTab('surahs')}
          className={`rounded-xl py-2 font-semibold ${
            tab === 'surahs' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af]'
          }`}
        >
          Essential Short Surahs
        </button>
        <button
          type="button"
          onClick={() => setTab('adab')}
          className={`rounded-xl py-2 font-semibold ${
            tab === 'adab' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af]'
          }`}
        >
          Prophetic Adab & Manners
        </button>
      </div>

      {tab === 'surahs' ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SHORT_SURAHS_FOR_FAMILY.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onOpenSurah(s.id)}
              className="glass-action flex items-center justify-between rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                  <BookOpen className="h-3.5 w-3.5 text-[#529984]" />
                  <span>{s.title}</span>
                </div>
                <p className="mt-1 text-[11px] text-[#9ca3af]">{s.theme}</p>
              </div>
              <span className="text-xs font-semibold text-[#D6B77A]">Read →</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {DAILY_ADAB_LESSONS.map((item) => (
            <div key={item.title} className="glass-action rounded-2xl p-4 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-serif text-sm font-bold text-[#f3f0e8]">
                <Heart className="h-4 w-4 text-[#D6B77A]" />
                <span>{item.title}</span>
              </div>
              <p className="leading-relaxed text-[#d6d3cb]">{item.hadith}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}