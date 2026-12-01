'use client';

import React, { useState } from 'react';
import {
  Bell,
  BookMarked,
  BookOpen,
  Calendar,
  Compass,
  GraduationCap,
  Heart,
  HeartHandshake,
  Landmark,
  Library,
  MapPin,
  Moon,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';

export type NafsDestination =
  | 'home'
  | 'salah'
  | 'nafs'
  | 'quran'
  | 'hifz'
  | 'dhikr'
  | 'dua'
  | 'seerah'
  | 'hadith'
  | 'library'
  | 'videos'
  | 'charity'
  | 'ramadan'
  | 'qiyam'
  | 'womens'
  | 'family'
  | 'mosques'
  | 'qibla'
  | 'calendar'
  | 'planner'
  | 'reminders'
  | 'settings';

interface Props {
  onOpenDestination: (dest: NafsDestination) => void;
}

interface FeatureDirectoryItem {
  id: NafsDestination;
  title: string;
  subtitle: string;
  group: string;
  keywords: string;
}

const ALL_18_CAPABILITIES: FeatureDirectoryItem[] = [
  { id: 'quran', title: '1. Al-Quran Al-Kareem', subtitle: 'Mushaf, Juz 1–30, translations, audio & Tafsir', group: 'Revelation & Salah', keywords: 'quran mushaf surah juz tafsir' },
  { id: 'salah', title: '2. Salah & Prayer Tracking', subtitle: 'Daily schedule, mosque timings & calm tracker', group: 'Revelation & Salah', keywords: 'salah namaz prayer tracker' },
  { id: 'hifz', title: '3. Quran Memorisation (Hifz)', subtitle: 'Verse recall test, repetition & progress', group: 'Revelation & Salah', keywords: 'memorisation hifz memorize' },
  { id: 'dhikr', title: '4. Dhikr & Asma-ul-Husna', subtitle: '99 Names with voice & simple Tasbih counter', group: 'Remembrance & Supplication', keywords: 'dhikr tasbih 99 names asma' },
  { id: 'dua', title: '5. Authentic Duas', subtitle: 'Morning, evening & situation-based supplications', group: 'Remembrance & Supplication', keywords: 'dua supplication morning evening' },
  { id: 'planner', title: '6. Personal Worship Planner', subtitle: 'Intentional daily worship checklist without pressure', group: 'Remembrance & Supplication', keywords: 'planner daily worship checklist' },
  { id: 'reminders', title: '7. Daily Reminders', subtitle: 'Gentle Azan, Salah & Quran reflection controls', group: 'Remembrance & Supplication', keywords: 'reminders notifications alarm' },
  { id: 'seerah', title: '8. Prophet Muhammad ﷺ — Seerah', subtitle: 'Interactive timeline, map & Sunnah lessons', group: 'Prophetic Heritage', keywords: 'prophet muhammad seerah biography sunnah' },
  { id: 'hadith', title: '9. Authentic Hadith Library', subtitle: '9 verified books in Arabic & English', group: 'Prophetic Heritage', keywords: 'hadith bukhari muslim nawawi' },
  { id: 'library', title: '10. Islamic Learning', subtitle: 'Free classical books & scholar lectures', group: 'Prophetic Heritage', keywords: 'learning books kalamullah lectures' },
  { id: 'ramadan', title: '11. Ramadan Preparation', subtitle: 'Suhoor, Iftar, fasting & Khatmah tracker', group: 'Seasons, Family & Guidance', keywords: 'ramadan fasting suhoor iftar' },
  { id: 'qiyam', title: '12. Taraweeh & Qiyam ul Layl', subtitle: 'Night prayer guide, last-third time & duas', group: 'Seasons, Family & Guidance', keywords: 'taraweeh qiyam tahajjud night prayer' },
  { id: 'womens', title: "13. Women's Worship Guidance", subtitle: 'Sourced purification, prayer & Ramadan rulings', group: 'Seasons, Family & Guidance', keywords: 'women menstruation purification rulings fiqh' },
  { id: 'family', title: "14. Family & Children's Learning", subtitle: 'Short Surahs, Prophet stories & daily Adab', group: 'Seasons, Family & Guidance', keywords: 'family children kids learning' },
  { id: 'mosques', title: '15. Nearby Mosques', subtitle: 'Local discovery, distance & timetable source', group: 'Place, Time & Settings', keywords: 'mosques masjid nearby' },
  { id: 'qibla', title: '16. Qibla Direction', subtitle: 'Compass bearing, calibration & manual angle', group: 'Place, Time & Settings', keywords: 'qibla compass kaaba' },
  { id: 'calendar', title: '17. Islamic Calendar', subtitle: 'Dual Hijri & Gregorian dates + fasting days', group: 'Place, Time & Settings', keywords: 'calendar hijri' },
  { id: 'settings', title: '18. Settings & Personalisation', subtitle: 'Forest/Ivory themes, Elder XL text & offline cache', group: 'Place, Time & Settings', keywords: 'settings theme font size' },
];

export function NafsCentreGateway({ onOpenDestination }: Props) {
  const [query, setQuery] = useState('');

  const trimmed = query.trim().toLowerCase();
  const searchMatches = trimmed
    ? ALL_18_CAPABILITIES.filter(
        (c) =>
          c.title.toLowerCase().includes(trimmed) ||
          c.subtitle.toLowerCase().includes(trimmed) ||
          c.keywords.includes(trimmed)
      )
    : [];

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D6B77A]">
            The Complete Nafs Sanctuary
          </span>
          <span className="arabic-ui text-base text-[#D6B77A]">بِسْمِ اللَّهِ</span>
        </div>
        <h1 className="font-serif text-2xl font-bold text-[#f3f0e8]">
          Everything to nurture your daily worship
        </h1>
        <p className="text-xs leading-relaxed text-[#9ca3af]">
          Organized with clarity—from the Holy Quran and Salah to Seerah, family learning, and personal worship planning.
        </p>

        {/* Search across all 18 capabilities */}
        <div className="relative pt-1">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#D6B77A]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find Quran, Hifz, Women's guidance, Ramadan, Qibla..."
            className="glass-action w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs text-[#f3f0e8] focus:border-[#D6B77A] focus:outline-none"
          />
        </div>
      </div>

      {/* Instant Search Results */}
      {trimmed ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            Matching Experiences ({searchMatches.length})
          </div>
          {searchMatches.length === 0 ? (
            <div className="glass-action rounded-2xl p-4 text-xs text-[#9ca3af]">
              No exact match for “{query}”. Clear search to browse all 18 capabilities.
            </div>
          ) : (
            searchMatches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenDestination(item.id)}
                className="glass-action flex w-full items-center justify-between rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <div>
                  <div className="text-xs font-bold text-[#f3f0e8]">{item.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#9ca3af]">{item.subtitle}</div>
                </div>
                <span className="text-xs font-semibold text-[#D6B77A]">Open →</span>
              </button>
            ))
          )}
        </div>
      ) : (
        <>
          {/* GROUP 1: FEATURED REVELATION & SALAH EXPERIENCES */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              I. Revelation & Daily Salah
            </h2>

            {/* Featured Primary Card: Al-Quran */}
            <button
              type="button"
              onClick={() => onOpenDestination('quran')}
              className="glass-reminder flex w-full items-center justify-between rounded-3xl p-4 text-left transition"
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D6B77A]">
                  <BookOpen className="h-4 w-4" />
                  <span>Al-Quran Al-Kareem</span>
                </div>
                <p className="font-serif text-base font-bold text-[#f3f0e8]">
                  Read, Listen & Reflect Upon Verified Revelation
                </p>
                <p className="text-[11px] text-[#d6d3cb]">
                  114 Surahs • Juz 1–30 • Translations • Audio • Bookmarks • Tafsir
                </p>
              </div>
              <span className="arabic-ui shrink-0 pl-2 text-2xl text-[#D6B77A]">القرآن</span>
            </button>

            {/* Asymmetric Pair: Salah Tracking + Quran Memorisation */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDestination('salah')}
                className="glass-action flex flex-col justify-between rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <Landmark className="h-4 w-4 text-[#529984]" />
                <div className="mt-3">
                  <div className="text-xs font-bold text-[#f3f0e8]">Salah & Tracking</div>
                  <div className="mt-0.5 text-[11px] text-[#9ca3af]">
                    Waqt schedule, mosque times & accountability
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('hifz')}
                className="glass-action flex flex-col justify-between rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <Sparkles className="h-4 w-4 text-[#D6B77A]" />
                <div className="mt-3">
                  <div className="text-xs font-bold text-[#f3f0e8]">Quran Memorisation</div>
                  <div className="mt-0.5 text-[11px] text-[#9ca3af]">
                    Hifz recall mode & verse mastery
                  </div>
                </div>
              </button>
            </div>
          </section>

          {/* GROUP 2: REMEMBRANCE, SUPPLICATION & WORSHIP PLANNING */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              II. Remembrance & Personal Worship
            </h2>

            <div className="glass-action divide-y divide-[#252932] rounded-2xl">
              <button
                type="button"
                onClick={() => onOpenDestination('dhikr')}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <div className="flex items-center gap-3">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#D6B77A]" />
                  <div>
                    <div className="text-xs font-semibold text-[#f3f0e8]">Dhikr & 99 Names of Allah</div>
                    <div className="text-[11px] text-[#9ca3af]">Cosmic calligraphy, voice pronunciation & Tasbih</div>
                  </div>
                </div>
                <span className="text-xs text-[#9ca3af]">→</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('dua')}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <div className="flex items-center gap-3">
                  <Heart className="h-4 w-4 shrink-0 text-[#529984]" />
                  <div>
                    <div className="text-xs font-semibold text-[#f3f0e8]">Authentic Duas</div>
                    <div className="text-[11px] text-[#9ca3af]">Morning, evening & situation-based supplications</div>
                  </div>
                </div>
                <span className="text-xs text-[#9ca3af]">→</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('planner')}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 shrink-0 text-[#529984]" />
                  <div>
                    <div className="text-xs font-semibold text-[#f3f0e8]">Personal Worship Planner</div>
                    <div className="text-[11px] text-[#9ca3af]">Gentle daily worship intentions without pressure</div>
                  </div>
                </div>
                <span className="text-xs text-[#9ca3af]">→</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('reminders')}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <div className="flex items-center gap-3">
                  <Bell className="h-4 w-4 shrink-0 text-[#D6B77A]" />
                  <div>
                    <div className="text-xs font-semibold text-[#f3f0e8]">Daily Reminders</div>
                    <div className="text-[11px] text-[#9ca3af]">Pre-Azan, pre-Salah & Fajr wake-up controls</div>
                  </div>
                </div>
                <span className="text-xs text-[#9ca3af]">→</span>
              </button>
            </div>
          </section>

          {/* GROUP 3: PROPHETIC HERITAGE & AUTHENTIC KNOWLEDGE */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              III. Prophet Muhammad ﷺ & Authentic Knowledge
            </h2>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onOpenDestination('seerah')}
                className="glass-action flex flex-col items-start rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
              >
                <ScrollText className="h-4 w-4 text-[#D6B77A]" />
                <div className="mt-2.5 text-xs font-bold text-[#f3f0e8]">Seerah ﷺ</div>
                <div className="mt-0.5 text-[10px] text-[#9ca3af]">Map & Sunnah</div>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('hadith')}
                className="glass-action flex flex-col items-start rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
              >
                <BookMarked className="h-4 w-4 text-[#529984]" />
                <div className="mt-2.5 text-xs font-bold text-[#f3f0e8]">Hadith</div>
                <div className="mt-0.5 text-[10px] text-[#9ca3af]">9 Verified Books</div>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('library')}
                className="glass-action flex flex-col items-start rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
              >
                <Library className="h-4 w-4 text-[#529984]" />
                <div className="mt-2.5 text-xs font-bold text-[#f3f0e8]">Learning</div>
                <div className="mt-0.5 text-[10px] text-[#9ca3af]">Books & Lectures</div>
              </button>
            </div>
          </section>

          {/* GROUP 4: SEASONS, WOMEN'S GUIDANCE & FAMILY */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              IV. Ramadan, Women's Guidance & Family
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDestination('ramadan')}
                className="glass-action rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                  <Moon className="h-3.5 w-3.5 text-[#D6B77A]" />
                  <span>Ramadan Prep</span>
                </div>
                <p className="mt-1 text-[11px] text-[#9ca3af]">
                  Suhoor/Iftar, fasting & 30-Juz tracker
                </p>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('qiyam')}
                className="glass-action rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                  <Sparkles className="h-3.5 w-3.5 text-[#529984]" />
                  <span>Taraweeh & Qiyam</span>
                </div>
                <p className="mt-1 text-[11px] text-[#9ca3af]">
                  Night prayer guide & last-third time
                </p>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('womens')}
                className="glass-action rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#D6B77A]" />
                  <span>Women's Guidance</span>
                </div>
                <p className="mt-1 text-[11px] text-[#9ca3af]">
                  Sourced purification, prayer & fasting rulings
                </p>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('family')}
                className="glass-action rounded-2xl p-3.5 text-left transition hover:border-[#D6B77A]"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                  <Users className="h-3.5 w-3.5 text-[#529984]" />
                  <span>Family & Children</span>
                </div>
                <p className="mt-1 text-[11px] text-[#9ca3af]">
                  Short Surahs, Prophet stories & Adab
                </p>
              </button>
            </div>
          </section>

          {/* GROUP 5: PLACE, CALENDAR, COMMUNITY & SETTINGS */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              V. Mosques, Qibla, Calendar & Settings
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenDestination('mosques')}
                className="glass-action flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs font-medium text-[#f3f0e8]"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#529984]" />
                <span>Nearby Mosques</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('qibla')}
                className="glass-action flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs font-medium text-[#f3f0e8]"
              >
                <Compass className="h-4 w-4 shrink-0 text-[#D6B77A]" />
                <span>Qibla Direction</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('calendar')}
                className="glass-action flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs font-medium text-[#f3f0e8]"
              >
                <Calendar className="h-4 w-4 shrink-0 text-[#529984]" />
                <span>Islamic Calendar</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('settings')}
                className="glass-action flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs font-medium text-[#f3f0e8]"
              >
                <Settings className="h-4 w-4 shrink-0 text-[#D6B77A]" />
                <span>Personalisation</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenDestination('videos')}
                className="glass-action flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs font-medium text-[#f3f0e8]"
              >
                <BookOpen className="h-4 w-4 shrink-0 text-[#529984]" />
                <span>Scholar Lectures</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDestination('charity')}
                className="glass-action flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-xs font-medium text-[#D6B77A]"
              >
                <HeartHandshake className="h-4 w-4 shrink-0 text-[#D6B77A]" />
                <span>Orphan & Relief</span>
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}