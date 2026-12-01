'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  GraduationCap,
  HeartHandshake,
  Home,
  Info,
  LayoutGrid,
  Library,
  Moon,
  Palette,
  ScrollText,
  Search,
  Sparkles,
  Sun,
  Tv,
  Type,
  WifiOff,
  X,
} from 'lucide-react';

export type MainTabId =
  | 'salah'
  | 'quran'
  | 'hadith'
  | 'seerah'
  | 'dhikr'
  | 'calendar'
  | 'library'
  | 'videos'
  | 'charity';

export interface GuideAction {
  label: string;
  tab: MainTabId;
  surahId?: number;
  quranMode?: 'map' | 'reader' | 'study';
  hadithBook?: string;
  hadithNum?: number;
}

export interface ThemePreset {
  id: string;
  label: string;
  group: 'LIGHT' | 'DARK';
  subtitle: string;
  swatchBg: string;
  swatchAccent: string;
}

export const NAFS_THEMES: ThemePreset[] = [
  { id: 'vintage-sepia', label: 'Vintage Sepia', group: 'LIGHT', subtitle: 'Eye-soothing warm Mushaf parchment tone', swatchBg: '#f1e7d3', swatchAccent: '#2e6b56' },
  { id: 'golden-glint', label: 'Golden Glint', group: 'LIGHT', subtitle: 'Warm illuminated manuscript ivory & gold', swatchBg: '#faf6ed', swatchAccent: '#9c6d1e' },
  { id: 'classic-light', label: 'Classic Light', group: 'LIGHT', subtitle: 'Crisp daylight clarity for bright outdoors', swatchBg: '#ffffff', swatchAccent: '#1f6f5b' },
  { id: 'silver-lining', label: 'Silver Lining', group: 'LIGHT', subtitle: 'Soft slate-mist daylight surface', swatchBg: '#ebeff4', swatchAccent: '#0f766e' },
  { id: 'fajr-dawn', label: 'Fajr Dawn', group: 'LIGHT', subtitle: 'Gentle morning horizon warmth', swatchBg: '#f9f2f0', swatchAccent: '#8f473b' },
  { id: 'midnight-blue', label: 'Midnight Blue', group: 'DARK', subtitle: 'Deep celestial night sky & serene blue', swatchBg: '#070b19', swatchAccent: '#60a5fa' },
  { id: 'haramain-emerald', label: 'Haramain Emerald', group: 'DARK', subtitle: 'Signature obsidian, emerald & warm gold', swatchBg: '#0f1115', swatchAccent: '#529984' },
  { id: 'mocha-night', label: 'Mocha Night', group: 'DARK', subtitle: 'Zero-blue-light warm espresso & bronze', swatchBg: '#140f0c', swatchAccent: '#d49b6a' },
  { id: 'forest-green', label: 'Forest Green', group: 'DARK', subtitle: 'Tranquil deep botanical pine & gold', swatchBg: '#08120e', swatchAccent: '#34d399' },
  { id: 'dark-luxury', label: 'Dark Luxury', group: 'DARK', subtitle: 'Charcoal velvet & champagne gold', swatchBg: '#0b0a0e', swatchAccent: '#d4af37' },
  { id: 'oled-black', label: 'Oled Black', group: 'DARK', subtitle: 'Pure pitch-black battery saver & zero glare', swatchBg: '#000000', swatchAccent: '#4ade80' },
  { id: 'elder-contrast', label: 'High-Contrast Elder', group: 'DARK', subtitle: 'Maximum border & text contrast for seniors', swatchBg: '#000000', swatchAccent: '#fde047' },
];

const QUICK_SURAHS = [
  { id: 1, name: 'Al-Fatihah', meaning: 'The Opening' },
  { id: 2, name: 'Al-Baqarah', meaning: 'The Cow' },
  { id: 18, name: 'Al-Kahf', meaning: 'The Cave (Friday Sunnah)' },
  { id: 36, name: 'Ya-Sin', meaning: 'Heart of the Quran' },
  { id: 55, name: 'Ar-Rahman', meaning: 'The Most Merciful' },
  { id: 56, name: 'Al-Waqi’ah', meaning: 'The Inevitable' },
  { id: 67, name: 'Al-Mulk', meaning: 'Protection from Grave' },
  { id: 112, name: 'Al-Ikhlas', meaning: 'Sincerity / One-Third of Quran' },
];

interface Props {
  activeTab: MainTabId;
  canGoBack: boolean;
  focusReadingMode: boolean;
  onToggleFocusReading: () => void;
  onGoBack: () => void;
  onNavigate: (action: GuideAction) => void;
}

export function TopNavDrawerAndGuide({
  activeTab,
  canGoBack,
  focusReadingMode,
  onToggleFocusReading,
  onGoBack,
  onNavigate,
}: Props) {
  const [navModalOpen, setNavModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [modalView, setModalView] = useState<'NAVIGATE' | 'THEMES' | 'ABOUT'>('NAVIGATE');
  const [searchInput, setSearchInput] = useState('');

  const [activeTheme, setActiveTheme] = useState<string>('midnight-blue');
  const [lastDarkTheme, setLastDarkTheme] = useState<string>('midnight-blue');
  const [lastLightTheme, setLastLightTheme] = useState<string>('vintage-sepia');
  const [fontScale, setFontScale] = useState<'normal' | 'lg' | 'xl'>('normal');

  useEffect(() => {
    const savedTheme = localStorage.getItem('nafs_theme_id') || 'midnight-blue';
    const savedScale = (localStorage.getItem('nafs_font_scale') as 'normal' | 'lg' | 'xl') || 'normal';
    applyThemeAndScale(savedTheme, savedScale);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((s) => !s);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const applyThemeAndScale = (themeId: string, scale: 'normal' | 'lg' | 'xl') => {
    setActiveTheme(themeId);
    setFontScale(scale);
    const meta = NAFS_THEMES.find((t) => t.id === themeId);
    if (meta?.group === 'DARK') setLastDarkTheme(themeId);
    if (meta?.group === 'LIGHT') setLastLightTheme(themeId);

    if (typeof document !== 'undefined') {
      const html = document.documentElement;
      html.setAttribute('data-theme', themeId);
      html.classList.remove('text-scale-lg', 'text-scale-xl');
      if (scale === 'lg') html.classList.add('text-scale-lg');
      if (scale === 'xl') html.classList.add('text-scale-xl');
    }
    localStorage.setItem('nafs_theme_id', themeId);
    localStorage.setItem('nafs_font_scale', scale);
  };

  const isDarkActive = (NAFS_THEMES.find((t) => t.id === activeTheme)?.group || 'DARK') === 'DARK';

  const handleToggleDayNightSwitch = () => {
    if (isDarkActive) {
      applyThemeAndScale(lastLightTheme, fontScale);
    } else {
      applyThemeAndScale(lastDarkTheme, fontScale);
    }
  };

  // Compute instant search suggestions as the user types
  const trimmedQuery = searchInput.trim();
  const qLower = trimmedQuery.toLowerCase();

  const matchedSurahs = QUICK_SURAHS.filter(
    (s) =>
      !qLower ||
      String(s.id) === qLower ||
      s.name.toLowerCase().includes(qLower) ||
      s.meaning.toLowerCase().includes(qLower)
  );

  const surahNumParsed = qLower.match(/^(?:surah\s*)?(\d{1,3})$/);
  const directSurahNumber = surahNumParsed
    ? Math.min(114, Math.max(1, Number(surahNumParsed[1])))
    : null;

  const hadithParsed = qLower.match(
    /\b(bukhari|muslim|nawawi|riyadussalihin|abudawud|tirmidhi|nasai|ibnmajah|malik)\s*#?\s*(\d+)\b/
  );

  const lightThemes = NAFS_THEMES.filter((t) => t.group === 'LIGHT');
  const darkThemes = NAFS_THEMES.filter((t) => t.group === 'DARK');

  return (
    <>
      {/* Sticky Glassmorphic Top Navigation Bar */}
      <div className="glass-bar sticky top-0 z-30 -mx-4 mb-3 flex items-center justify-between gap-2 px-4 py-2.5">
        {/* Left: Back Arrow Button (whenever inside a feature) + Navigate Menu Button */}
        <div className="flex items-center gap-1.5">
          {canGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              className="inline-flex items-center gap-1 rounded-full border border-[#3d7a68] bg-[#1e2c29] px-3 py-1.5 text-xs font-semibold text-[#a7d7c5] transition active:scale-95"
              aria-label="Go Back"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setModalView('NAVIGATE');
              setNavModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#252932] bg-[#161920] px-3 py-1.5 text-xs font-semibold text-[#f3f0e8] transition hover:border-[#529984] active:scale-95"
            aria-label="Open Navigate Menu"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#529984]" />
            <span>Navigate</span>
          </button>
        </div>

        {/* Right: Dedicated Search Button + Day/Night Switch + Focus Reading Toggle + Themes */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#252932] bg-[#161920] px-3 py-1.5 text-xs font-medium text-[#d6d3cb] transition hover:border-[#529984] active:scale-95"
            aria-label="Search Quran, Hadith, 99 Names"
          >
            <Search className="h-3.5 w-3.5 text-[#529984]" />
            <span className="hidden xs:inline sm:inline">Search</span>
          </button>

          {/* 1-Tap Sliding Day / Night Mode Toggle Switch */}
          <button
            type="button"
            onClick={handleToggleDayNightSwitch}
            role="switch"
            aria-checked={isDarkActive}
            aria-label={isDarkActive ? 'Switch to Light Reading Mode' : 'Switch to Night Mode'}
            title={isDarkActive ? 'Night Mode ON — Tap for Daylight Mode' : 'Daylight Mode ON — Tap for Night Mode'}
            className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-[#252932] bg-[#161920] p-0.5 transition"
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full transition-transform duration-200 ${
                isDarkActive
                  ? 'translate-x-5 bg-[#3d7a68] text-white'
                  : 'translate-x-0 bg-[#c8a265] text-white'
              }`}
            >
              {isDarkActive ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
            </span>
          </button>

          {/* Focus Reading Mode Toggle (Great for Quran & Hadith) */}
          {(activeTab === 'quran' || activeTab === 'hadith' || focusReadingMode) && (
            <button
              type="button"
              onClick={onToggleFocusReading}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition ${
                focusReadingMode
                  ? 'border-[#c8a265] bg-[#1f1c16] text-[#c8a265]'
                  : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
              }`}
              title="Toggle Distraction-Free Reading Mode"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{focusReadingMode ? 'Exit Focus' : 'Read'}</span>
            </button>
          )}

          {/* 12-Theme Palette Button */}
          <button
            type="button"
            onClick={() => {
              setModalView('THEMES');
              setNavModalOpen(true);
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#252932] bg-[#161920] text-[#c8a265] transition hover:border-[#c8a265]"
            aria-label="Choose Theme"
            title="12 Light & Dark Themes"
          >
            <Palette className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* GLOBAL SEARCH MODAL */}
      {searchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-md"
          onClick={() => setSearchModalOpen(false)}
        >
          <div
            className="glass-card w-full max-w-md rounded-3xl border border-[#252932] bg-[#161920] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <span className="font-serif text-base font-bold text-[#f3f0e8]">Search NAfs</span>
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#252932] bg-[#0f1115] text-[#9ca3af]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#529984]" />
              <input
                autoFocus
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Type Surah # (1–114), Bukhari 1, 99 Names, Seerah..."
                className="w-full rounded-2xl border border-[#252932] bg-[#0f1115] py-2.5 pl-10 pr-4 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
              />
            </div>

            <div className="mt-3.5 max-h-72 space-y-2.5 overflow-y-auto pr-0.5 text-xs">
              {directSurahNumber && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({
                      label: `Surah ${directSurahNumber}`,
                      tab: 'quran',
                      surahId: directSurahNumber,
                      quranMode: 'reader',
                    });
                    setSearchModalOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#529984] bg-[#1e2c29] px-3.5 py-2.5 text-left font-semibold text-[#a7d7c5]"
                >
                  <span>Open Surah #{directSurahNumber} in Mushaf Reader</span>
                  <span>→</span>
                </button>
              )}

              {hadithParsed && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({
                      label: `${hadithParsed[1]} #${hadithParsed[2]}`,
                      tab: 'hadith',
                      hadithBook: hadithParsed[1],
                      hadithNum: Number(hadithParsed[2]),
                    });
                    setSearchModalOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#c8a265] bg-[#1f1c16] px-3.5 py-2.5 text-left font-semibold text-[#e5dec9]"
                >
                  <span>
                    Open {hadithParsed[1].toUpperCase()} — Hadith #{hadithParsed[2]}
                  </span>
                  <span>→</span>
                </button>
              )}

              {trimmedQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Quran Study Centre', tab: 'quran', quranMode: 'study' });
                    setSearchModalOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#252932] bg-[#0f1115] px-3.5 py-2.5 text-left text-[#f3f0e8] hover:border-[#529984]"
                >
                  <span>Search “{trimmedQuery}” across all 6,236 Quran Ayahs</span>
                  <span className="text-[#529984]">Study →</span>
                </button>
              )}

              <div className="pt-1 text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                Quick Surahs & Destinations
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {matchedSurahs.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onNavigate({ label: s.name, tab: 'quran', surahId: s.id, quranMode: 'reader' });
                      setSearchModalOpen(false);
                    }}
                    className="rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-2 text-left hover:border-[#529984]"
                  >
                    <div className="font-semibold text-[#f3f0e8]">
                      {s.id}. {s.name}
                    </div>
                    <div className="truncate text-[10px] text-[#9ca3af]">{s.meaning}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2-COLUMN NAVIGATE & 12-THEME STUDIO MODAL */}
      {navModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => setNavModalOpen(false)}
        >
          <div
            className="glass-card w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl border border-[#252932] bg-[#161920] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {modalView !== 'NAVIGATE' && (
                  <button
                    type="button"
                    onClick={() => setModalView('NAVIGATE')}
                    className="inline-flex items-center gap-1 rounded-full border border-[#252932] bg-[#0f1115] px-3 py-1 text-xs font-medium text-[#a7d7c5]"
                  >
                    <ArrowLeft className="h-3 w-3" /> Back
                  </button>
                )}
                <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">
                  {modalView === 'NAVIGATE'
                    ? 'Navigate'
                    : modalView === 'THEMES'
                    ? 'Themes & Reading'
                    : 'Offline & About NAfs'}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setNavModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#252932] bg-[#0f1115] text-[#d6d3cb] hover:border-[#529984]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalView === 'NAVIGATE' && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Home & Salah', tab: 'salah' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'salah'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <Home className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Home & Salah</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModalView('THEMES')}
                  className="flex items-center gap-3 rounded-2xl border border-[#252932] bg-[#0f1115] px-3.5 py-3.5 text-left text-xs font-medium text-[#f3f0e8] transition hover:border-[#c8a265]"
                >
                  <Palette className="h-4 w-4 shrink-0 text-[#c8a265]" />
                  <span>Themes (12)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Al-Quran Reader', tab: 'quran', quranMode: 'map' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'quran'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Al-Quran</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Study & Tafsir', tab: 'quran', quranMode: 'study' });
                    setNavModalOpen(false);
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-[#252932] bg-[#0f1115] px-3.5 py-3.5 text-left text-xs font-medium text-[#f3f0e8] transition hover:border-[#529984]"
                >
                  <GraduationCap className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Study & Tafsir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Hadith Library', tab: 'hadith' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'hadith'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <BookMarked className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Hadith (9 Books)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: '99 Names & Tasbih', tab: 'dhikr' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'dhikr'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#c8a265]" />
                  <span>99 Names & Duas</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Animated Seerah ﷺ', tab: 'seerah' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'seerah'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <ScrollText className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Seerah Map ﷺ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Hijri Calendar', tab: 'calendar' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'calendar'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <Calendar className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Hijri Calendar</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Kalamullah Free Books', tab: 'library' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'library'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <Library className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Free Books PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Scholar Playlists', tab: 'videos' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'videos'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <Tv className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Scholar Videos</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ label: 'Orphan & Relief', tab: 'charity' });
                    setNavModalOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-left text-xs font-medium transition ${
                    activeTab === 'charity'
                      ? 'border-[#529984] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#f3f0e8] hover:border-[#529984]'
                  }`}
                >
                  <HeartHandshake className="h-4 w-4 shrink-0 text-[#c8a265]" />
                  <span>Orphan & Relief</span>
                </button>

                <button
                  type="button"
                  onClick={() => setModalView('ABOUT')}
                  className="flex items-center gap-3 rounded-2xl border border-[#252932] bg-[#0f1115] px-3.5 py-3.5 text-left text-xs font-medium text-[#f3f0e8] transition hover:border-[#529984]"
                >
                  <Info className="h-4 w-4 shrink-0 text-[#529984]" />
                  <span>Offline & About</span>
                </button>
              </div>
            )}

            {modalView === 'THEMES' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#f3f0e8]">Focus Reading Mode</span>
                    <button
                      type="button"
                      onClick={onToggleFocusReading}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        focusReadingMode
                          ? 'bg-[#3d7a68] text-white'
                          : 'border border-[#252932] bg-[#161920] text-[#9ca3af]'
                      }`}
                    >
                      {focusReadingMode ? 'ON (Distraction-Free)' : 'OFF'}
                    </button>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#f3f0e8]">
                      <Type className="h-3.5 w-3.5 text-[#c8a265]" />
                      <span>App Text Size (Youth & Elders)</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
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
                          onClick={() => applyThemeAndScale(activeTheme, sz.id)}
                          className={`rounded-xl border py-2 font-semibold transition ${
                            fontScale === sz.id
                              ? 'border-[#529984] bg-[#3d7a68] text-white'
                              : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                    <Sun className="h-3.5 w-3.5 text-[#c8a265]" />
                    <span>Light & Paper Reading Themes</span>
                  </div>

                  {lightThemes.map((theme) => {
                    const isSelected = activeTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => applyThemeAndScale(theme.id, fontScale)}
                        className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                          isSelected
                            ? 'border-2 border-[#f3f0e8] bg-[#1e2c29]'
                            : 'border-[#252932] bg-[#0f1115] hover:border-[#529984]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/20"
                            style={{ backgroundColor: theme.swatchBg }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: theme.swatchAccent }}
                            />
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-[#f3f0e8]">{theme.label}</div>
                            <div className="text-[10px] text-[#9ca3af]">{theme.subtitle}</div>
                          </div>
                        </div>
                        {isSelected && <Check className="h-4 w-4 shrink-0 text-[#529984]" />}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#f3f0e8]">
                    <Moon className="h-3.5 w-3.5 text-[#529984]" />
                    <span>Dark & Night Reading Themes</span>
                  </div>

                  {darkThemes.map((theme) => {
                    const isSelected = activeTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => applyThemeAndScale(theme.id, fontScale)}
                        className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                          isSelected
                            ? 'border-2 border-[#f3f0e8] bg-[#1e2c29]'
                            : 'border-[#252932] bg-[#0f1115] hover:border-[#529984]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/20"
                            style={{ backgroundColor: theme.swatchBg }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: theme.swatchAccent }}
                            />
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-[#f3f0e8]">{theme.label}</div>
                            <div className="text-[10px] text-[#9ca3af]">{theme.subtitle}</div>
                          </div>
                        </div>
                        {isSelected && <Check className="h-4 w-4 shrink-0 text-[#529984]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {modalView === 'ABOUT' && (
              <div className="space-y-3 text-xs">
                <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-4 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-[#529984]">
                    <WifiOff className="h-4 w-4" />
                    <span>Offline-Ready WebAPK Storage</span>
                  </div>
                  <p className="leading-relaxed text-[#d6d3cb]">
                    Your Salah logs, Sunnat-e-Moakkeda checkmarks, Masjid Jama'at boards, saved Hadiths, study notes, and Tasbih progress are stored locally on your device so they work even without an internet connection.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-4 space-y-1.5">
                  <div className="font-semibold text-[#c8a265]">NAfs Islamic WebAPK • 100% Free</div>
                  <p className="leading-relaxed text-[#9ca3af]">
                    Built with human-first typography, zero API keys, zero ads, and zero platform fees.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}