'use client';

import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Compass,
  Eye,
  GraduationCap,
  Home,
  Landmark,
  Menu,
  MessageSquareText,
  ScrollText,
  Search,
  Settings,
  Type,
  X,
} from 'lucide-react';

export type MainTabId = 'salah' | 'quran' | 'hadith' | 'seerah' | 'dhikr';

export interface GuideAction {
  label: string;
  tab: MainTabId;
  surahId?: number;
  quranMode?: 'map' | 'reader' | 'study';
  hadithBook?: string;
  hadithNum?: number;
}

interface Props {
  activeTab: MainTabId;
  onNavigate: (action: GuideAction) => void;
}

export function TopNavDrawerAndGuide({ activeTab, onNavigate }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [guideReply, setGuideReply] = useState<{ text: string; actions: GuideAction[] } | null>(null);

  // Youth-to-Elderly Accessibility Preferences
  const [fontScale, setFontScale] = useState<'normal' | 'lg' | 'xl'>('normal');
  const [highContrast, setHighContrast] = useState<boolean>(false);

  useEffect(() => {
    const savedScale = (localStorage.getItem('nafs_font_scale') as 'normal' | 'lg' | 'xl') || 'normal';
    const savedContrast = localStorage.getItem('nafs_high_contrast') === 'true';
    applyAccessibility(savedScale, savedContrast);
  }, []);

  const applyAccessibility = (scale: 'normal' | 'lg' | 'xl', contrast: boolean) => {
    setFontScale(scale);
    setHighContrast(contrast);
    if (typeof document !== 'undefined') {
      const html = document.documentElement;
      html.classList.remove('text-scale-lg', 'text-scale-xl', 'high-contrast');
      if (scale === 'lg') html.classList.add('text-scale-lg');
      if (scale === 'xl') html.classList.add('text-scale-xl');
      if (contrast) html.classList.add('high-contrast');
    }
    localStorage.setItem('nafs_font_scale', scale);
    localStorage.setItem('nafs_high_contrast', String(contrast));
  };

  const evaluateGuideQuery = (raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return;

    // 1. Direct Surah number match (e.g., "surah 18", "surah 36", "kahf", "yaseen", "mulk")
    const surahNumMatch = q.match(/\bsurah\s*(\d{1,3})\b/);
    if (surahNumMatch) {
      const num = Math.min(114, Math.max(1, Number(surahNumMatch[1])));
      setGuideReply({
        text: `Opening Surah #${num} in the verified Al-Quran Mushaf Reader.`,
        actions: [{ label: `Open Surah ${num}`, tab: 'quran', surahId: num, quranMode: 'reader' }],
      });
      setGuideOpen(true);
      return;
    }

    if (q.includes('kahf')) {
      setGuideReply({
        text: 'Surah Al-Kahf is Chapter 18 of the Holy Quran.',
        actions: [{ label: 'Read Surah Al-Kahf (18)', tab: 'quran', surahId: 18, quranMode: 'reader' }],
      });
      setGuideOpen(true);
      return;
    }
    if (q.includes('yaseen') || q.includes('yasin')) {
      setGuideReply({
        text: 'Surah Ya-Sin is Chapter 36 of the Holy Quran.',
        actions: [{ label: 'Read Surah Ya-Sin (36)', tab: 'quran', surahId: 36, quranMode: 'reader' }],
      });
      setGuideOpen(true);
      return;
    }
    if (q.includes('mulk')) {
      setGuideReply({
        text: 'Surah Al-Mulk is Chapter 67 of the Holy Quran.',
        actions: [{ label: 'Read Surah Al-Mulk (67)', tab: 'quran', surahId: 67, quranMode: 'reader' }],
      });
      setGuideOpen(true);
      return;
    }

    // 2. Direct Hadith reference (e.g., "bukhari 1", "muslim 650", "nawawi 13")
    const hadithMatch = q.match(/\b(bukhari|muslim|nawawi|riyadussalihin|abudawud|tirmidhi|nasai|ibnmajah|malik)\s*#?\s*(\d+)\b/);
    if (hadithMatch) {
      const book = hadithMatch[1];
      const num = Number(hadithMatch[2]);
      setGuideReply({
        text: `Found reference in ${book.toUpperCase()} Hadith #${num}.`,
        actions: [{ label: `Open ${book} #${num}`, tab: 'hadith', hadithBook: book, hadithNum: num }],
      });
      setGuideOpen(true);
      return;
    }

    // 3. Topic & Feature Routing
    if (q.includes('hadith') || q.includes('bukhari') || q.includes('muslim') || q.includes('sunnah')) {
      setGuideReply({
        text: 'Browse 9 authentic Hadith collections in Arabic & English with zero API keys.',
        actions: [
          { label: 'Open Sahih al-Bukhari', tab: 'hadith', hadithBook: 'bukhari', hadithNum: 1 },
          { label: 'Open 40 Hadith Nawawi', tab: 'hadith', hadithBook: 'nawawi', hadithNum: 1 },
        ],
      });
    } else if (q.includes('study') || q.includes('tafseer') || q.includes('tafsir') || q.includes('quran')) {
      setGuideReply({
        text: 'Use the Simple Mushaf Reader for daily recitation or the Quran Study Centre to research verses and classical Tafseer.',
        actions: [
          { label: 'Open Mushaf Reader', tab: 'quran', quranMode: 'map' },
          { label: 'Open Quran Study Centre', tab: 'quran', quranMode: 'study' },
        ],
      });
    } else if (q.includes('alarm') || q.includes('azan') || q.includes('fajr') || q.includes('masjid') || q.includes('namaz') || q.includes('salah')) {
      setGuideReply({
        text: 'Manage 5-minute pre-Azan & pre-Salah alarms, test Fajr wake-up, capture your live GPS, or scan a Masjid board on the Home screen.',
        actions: [{ label: 'Go to Salah & Alarms Home', tab: 'salah' }],
      });
    } else if (q.includes('seerah') || q.includes('prophet') || q.includes('biography')) {
      setGuideReply({
        text: 'Explore the life of Prophet Muhammad ﷺ and the Khulafa ar-Rashideen in the Seerah section.',
        actions: [{ label: 'Open Seerah ﷺ', tab: 'seerah' }],
      });
    } else if (q.includes('qibla') || q.includes('dhikr') || q.includes('tasbih') || q.includes('dua')) {
      setGuideReply({
        text: 'Find the exact Kaaba Qibla compass and daily Dhikr counter in Dhikr & Qibla.',
        actions: [{ label: 'Open Dhikr & Qibla', tab: 'dhikr' }],
      });
    } else {
      setGuideReply({
        text: `Where would you like to explore "${raw}"? Choose a section below:`,
        actions: [
          { label: 'Search in Quran Study Centre', tab: 'quran', quranMode: 'study' },
          { label: 'Browse Hadith Library', tab: 'hadith', hadithBook: 'bukhari', hadithNum: 1 },
          { label: 'Salah Timings & Alarms', tab: 'salah' },
        ],
      });
    }
    setGuideOpen(true);
  };

  return (
    <>
      {/* Top-Left Home/Settings Trigger + Quick Navigation Search Bar */}
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#252932] bg-[#161920] px-3 py-2 text-xs font-semibold text-[#f3f0e8] hover:border-[#529984]"
          aria-label="Open Home and Settings Menu"
        >
          <Menu className="h-4 w-4 text-[#529984]" />
          <span>Menu</span>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            evaluateGuideQuery(searchInput);
          }}
          className="flex flex-1 items-center rounded-xl border border-[#252932] bg-[#161920] px-3 py-1.5"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search Surah, Bukhari 1, Qibla, or ask guide..."
            className="w-full bg-transparent px-2 py-0.5 text-xs text-[#f3f0e8] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (searchInput.trim()) {
                evaluateGuideQuery(searchInput);
              } else {
                setGuideReply({
                  text: 'Assalamu Alaikum! Ask where to go or pick a quick destination below:',
                  actions: [
                    { label: 'Home: Salah & 5m Alarms', tab: 'salah' },
                    { label: 'Al-Quran Reader', tab: 'quran', quranMode: 'map' },
                    { label: 'Quran Study Centre', tab: 'quran', quranMode: 'study' },
                    { label: 'Hadith Library (9 Books)', tab: 'hadith', hadithBook: 'bukhari', hadithNum: 1 },
                  ],
                });
                setGuideOpen(true);
              }
            }}
            className="shrink-0 rounded-lg bg-[#1e2c29] px-2 py-1 text-[11px] font-semibold text-[#a7d7c5]"
            title="Navigation Assistant"
          >
            <MessageSquareText className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>

      {/* Navigation Guide Chatbot Popover */}
      {guideOpen && guideReply && (
        <div className="mb-3 rounded-xl border border-[#3d7a68] bg-[#161920] p-3.5 text-xs">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-semibold text-[#529984]">NAfs Navigation Guide</span>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="rounded p-0.5 text-[#9ca3af]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="leading-relaxed text-[#f3f0e8]">{guideReply.text}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {guideReply.actions.map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={() => {
                  onNavigate(act);
                  setGuideOpen(false);
                }}
                className="rounded-lg bg-[#3d7a68] px-3 py-1.5 text-[11px] font-semibold text-white"
              >
                {act.label} →
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Top-Left Slide-Over Home & Accessibility Settings Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/75">
          <div className="flex h-full w-80 max-w-[85vw] flex-col justify-between border-r border-[#252932] bg-[#161920] p-5 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-[#252932] pb-3.5">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">NAfs Home & Settings</h2>
                  <p className="text-[11px] text-[#c8a265]">100% Free • Youth & Elder Friendly</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg border border-[#252932] bg-[#0f1115] p-1.5 text-[#9ca3af]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Direct Feature Links */}
              <div className="mt-4 space-y-1.5">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                  All Features
                </div>

                {(
                  [
                    { label: 'Home — Salah, Masjids & Alarms', tab: 'salah', Icon: Home },
                    { label: 'Al-Quran — Simple Reader', tab: 'quran', quranMode: 'map', Icon: BookOpen },
                    { label: 'Quran Study Centre & Tafseer', tab: 'quran', quranMode: 'study', Icon: GraduationCap },
                    { label: 'Hadith Library (9 Free Books)', tab: 'hadith', Icon: BookMarked },
                    { label: 'Seerah of Prophet ﷺ & Khulafa', tab: 'seerah', Icon: ScrollText },
                    { label: 'Dhikr & Qibla Compass', tab: 'dhikr', Icon: Compass },
                  ] as const
                ).map(({ label, tab, Icon, ...rest }) => {
                  const isCurrent = activeTab === tab && !('quranMode' in rest);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        onNavigate({
                          label,
                          tab,
                          quranMode: 'quranMode' in rest ? rest.quranMode : undefined,
                        });
                        setDrawerOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                        isCurrent
                          ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                          : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#3d7a68]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#529984]" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Universal Accessibility Settings (Youth & Elders) */}
              <div className="mt-5 border-t border-[#252932] pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#f3f0e8]">
                  <Settings className="h-3.5 w-3.5 text-[#c8a265]" />
                  <span>Reading & Accessibility Settings</span>
                </div>

                <div className="mb-3">
                  <div className="mb-1.5 flex items-center gap-1 text-[11px] text-[#9ca3af]">
                    <Type className="h-3 w-3" /> Text Size (Youth & Elders):
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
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
                        onClick={() => applyAccessibility(sz.id, highContrast)}
                        className={`rounded-lg border py-2 font-semibold ${
                          fontScale === sz.id
                            ? 'border-[#529984] bg-[#3d7a68] text-white'
                            : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => applyAccessibility(fontScale, !highContrast)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    highContrast
                      ? 'border-[#c8a265] bg-[#1f1c16] text-[#e5dec9]'
                      : 'border-[#252932] bg-[#0f1115] text-[#d6d3cb]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Eye className="h-4 w-4 text-[#c8a265]" />
                    <span>High-Contrast Mode</span>
                  </span>
                  <span>{highContrast ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            <div className="mt-6 border-t border-[#252932] pt-3 text-[11px] text-[#9ca3af]">
              NAfs WebAPK • Built for clarity across all generations.
            </div>
          </div>

          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}
    </>
  );
}