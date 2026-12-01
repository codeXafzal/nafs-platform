'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  NotebookPen,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  apiGetAyahTafseer,
  apiGetQuranChapters,
  apiGetQuranResources,
  apiGetSurahVerses,
} from '@/lib/api-client';

interface Chapter {
  id: number;
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  revelation_place: 'makkah' | 'madinah';
  revelation_order: number;
  translated_name?: { name: string };
}

interface TranslationResource {
  id: number;
  name: string;
  author_name: string;
  language_name: string;
}

interface TafsirResource {
  id: number;
  name: string;
  author_name: string;
  language_name: string;
}

interface Verse {
  verse_key: string;
  text_uthmani: string;
  text_indopak?: string;
  translations?: { resource_id: number; resource_name?: string; text: string }[];
  audio?: { url: string };
}

interface SavedVerseBookmark {
  verseKey: string;
  surahName: string;
  arabic: string;
  translation: string;
}

interface QuranSearchHit {
  verse_key: string;
  text: string;
  translations?: { name: string; text: string }[];
}

interface Props {
  initialSurah?: number;
  initialMode?: 'map' | 'reader' | 'study';
  initialHifz?: boolean;
}

const RECITERS = [
  { id: 7, name: 'Mishary Rashid Alafasy' },
  { id: 2, name: 'Abdul Basit (Murattal)' },
  { id: 6, name: 'Mahmoud Khalil Al-Husary' },
  { id: 9, name: 'Mohamed Siddiq Al-Minshawi' },
];

// Verified starting Surah for each of the 30 Juz of the Holy Quran
const JUZ_START_SURAH: number[] = [
  1, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9, 11, 12, 15, 17, 18, 21, 23, 25, 27, 29, 33, 36, 39, 41, 46, 51, 58, 67, 78,
];

export function QuranView({ initialSurah, initialMode, initialHifz = false }: Props) {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [translationsList, setTranslationsList] = useState<TranslationResource[]>([]);
  const [tafsirsList, setTafsirsList] = useState<TafsirResource[]>([]);

  const [viewMode, setViewMode] = useState<'map' | 'reader' | 'study'>(initialMode || 'map');
  const [directoryTab, setDirectoryTab] = useState<'surahs' | 'juz' | 'bookmarks'>('surahs');
  const [filterType, setFilterType] = useState<'all' | 'makkah' | 'madinah'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Human-First Reading & Hifz Controls
  const [arabicFontPx, setArabicFontPx] = useState<number>(28);
  const [translationFontPx, setTranslationFontPx] = useState<number>(15);
  const [hifzMode, setHifzMode] = useState<boolean>(initialHifz);
  const [revealedHifzKeys, setRevealedHifzKeys] = useState<Record<string, boolean>>({});
  const [verseBookmarks, setVerseBookmarks] = useState<SavedVerseBookmark[]>([]);
  const [readSurahs, setReadSurahs] = useState<number[]>([]);
  const [copiedKey, setCopiedKey] = useState<string>('');

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedTranslations, setSelectedTranslations] = useState<number[]>([131]);
  const [selectedTafsirId, setSelectedTafsirId] = useState<number>(170);
  const [reciterId, setReciterId] = useState<number>(7);
  const [langFilter, setLangFilter] = useState<string>('all');

  const [selectedSurah, setSelectedSurah] = useState<number>(initialSurah || 1);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);

  const [studyQuery, setStudyQuery] = useState('');
  const [studyResults, setStudyResults] = useState<QuranSearchHit[]>([]);
  const [searchingStudy, setSearchingStudy] = useState(false);
  const [studyNotes, setStudyNotes] = useState<Record<string, string>>({});

  const [openTafseers, setOpenTafseers] = useState<Record<string, { tafsirId: number; html: string }>>({});
  const [loadingTafseerKey, setLoadingTafseerKey] = useState<string | null>(null);

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const savedSurah = Number(localStorage.getItem('nafs_last_surah') || '1');
    const savedArSize = Number(localStorage.getItem('nafs_quran_ar_px') || '28');
    const savedTrSize = Number(localStorage.getItem('nafs_quran_tr_px') || '15');
    setArabicFontPx(savedArSize);
    setTranslationFontPx(savedTrSize);
    if (!initialSurah) setSelectedSurah(savedSurah);

    try {
      const bm = JSON.parse(localStorage.getItem('nafs_verse_bookmarks') || '[]');
      if (Array.isArray(bm)) setVerseBookmarks(bm);
      const rs = JSON.parse(localStorage.getItem('nafs_read_surahs') || '[]');
      if (Array.isArray(rs)) setReadSurahs(rs);
      const sn = JSON.parse(localStorage.getItem('nafs_quran_study_notes') || '{}');
      if (sn) setStudyNotes(sn);
    } catch {}

    apiGetQuranChapters().then((data) => {
      if (data?.chapters) setChapters(data.chapters);
    });

    apiGetQuranResources().then(({ translations, tafsirs }) => {
      if (Array.isArray(translations)) setTranslationsList(translations);
      if (Array.isArray(tafsirs)) setTafsirsList(tafsirs);
    });
  }, [initialSurah]);

  useEffect(() => {
    setHifzMode(initialHifz);
    if (initialSurah && initialSurah >= 1 && initialSurah <= 114) {
      openSurahReader(initialSurah);
    } else if (initialMode) {
      setViewMode(initialMode);
    }
  }, [initialSurah, initialMode, initialHifz]);

  const fetchSurahContent = (surahId: number, trIds: number[], rId: number) => {
    setLoading(true);
    apiGetSurahVerses(surahId, trIds, rId)
      .then((data) => {
        if (data?.verses) setVerses(data.verses);
      })
      .finally(() => setLoading(false));
  };

  const openSurahReader = (surahId: number) => {
    const normalized = Math.min(114, Math.max(1, surahId));
    setSelectedSurah(normalized);
    setViewMode('reader');
    setOpenTafseers({});
    setRevealedHifzKeys({});
    localStorage.setItem('nafs_last_surah', String(normalized));

    setReadSurahs((prev) => {
      const next = prev.includes(normalized) ? prev : [...prev, normalized];
      localStorage.setItem('nafs_read_surahs', JSON.stringify(next));
      return next;
    });

    fetchSurahContent(normalized, selectedTranslations, reciterId);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toggleVerseBookmark = (v: Verse, surahName: string) => {
    const exists = verseBookmarks.some((b) => b.verseKey === v.verse_key);
    const cleanTr = (v.translations?.[0]?.text || '').replace(/<[^>]+>/g, '');
    const next = exists
      ? verseBookmarks.filter((b) => b.verseKey !== v.verse_key)
      : [
          {
            verseKey: v.verse_key,
            surahName,
            arabic: v.text_uthmani,
            translation: cleanTr,
          },
          ...verseBookmarks,
        ];
    setVerseBookmarks(next);
    localStorage.setItem('nafs_verse_bookmarks', JSON.stringify(next));
  };

  const copyVerseFormatted = (v: Verse, surahName: string) => {
    const cleanTr = (v.translations?.[0]?.text || '').replace(/<[^>]+>/g, '');
    const formatted = `${v.text_uthmani}\n\n"${cleanTr}"\n— Quran (${surahName} ${v.verse_key})`;
    navigator.clipboard?.writeText(formatted).catch(() => {});
    setCopiedKey(v.verse_key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleStudySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = studyQuery.trim();
    if (!q) return;
    setSearchingStudy(true);
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(q)}/all/en.sahih`);
      if (res.ok) {
        const json = await res.json();
        const matches = Array.isArray(json?.data?.matches) ? json.data.matches : [];
        setStudyResults(
          matches.slice(0, 20).map((m: { surah?: { number: number }; numberInSurah: number; text: string }) => ({
            verse_key: `${m.surah?.number || 1}:${m.numberInSurah}`,
            text: '',
            translations: [{ name: 'Saheeh International', text: m.text }],
          }))
        );
      }
    } catch {
      setStudyResults([]);
    } finally {
      setSearchingStudy(false);
    }
  };

  const saveAyahStudyNote = (verseKey: string, noteText: string) => {
    const next = { ...studyNotes };
    if (noteText.trim()) next[verseKey] = noteText;
    else delete next[verseKey];
    setStudyNotes(next);
    localStorage.setItem('nafs_quran_study_notes', JSON.stringify(next));
  };

  const toggleTranslationId = (id: number) => {
    let next: number[];
    if (selectedTranslations.includes(id)) {
      if (selectedTranslations.length === 1) return;
      next = selectedTranslations.filter((x) => x !== id);
    } else {
      next = [...selectedTranslations, id];
    }
    setSelectedTranslations(next);
    if (viewMode === 'reader') fetchSurahContent(selectedSurah, next, reciterId);
  };

  const handleReciterChange = (newReciterId: number) => {
    setReciterId(newReciterId);
    if (viewMode === 'reader') fetchSurahContent(selectedSurah, selectedTranslations, newReciterId);
  };

  const toggleTafseer = async (verseKey: string) => {
    const existing = openTafseers[verseKey];
    if (existing && existing.tafsirId === selectedTafsirId) {
      setOpenTafseers((prev) => {
        const copy = { ...prev };
        delete copy[verseKey];
        return copy;
      });
      return;
    }
    setLoadingTafseerKey(verseKey);
    const html = await apiGetAyahTafseer(verseKey, selectedTafsirId);
    setOpenTafseers((prev) => ({
      ...prev,
      [verseKey]: { tafsirId: selectedTafsirId, html },
    }));
    setLoadingTafseerKey(null);
  };

  const toggleAudio = (rawUrl: string, key: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (playingKey === key) {
      setPlayingKey(null);
      return;
    }
    const url = rawUrl.startsWith('http') ? rawUrl : `https://verses.quran.com/${rawUrl}`;
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingKey(key);
    audio.onended = () => setPlayingKey(null);
    audio.play().catch(() => setPlayingKey(null));
  };

  const filteredChapters = chapters.filter((c) => {
    if (filterType === 'makkah' && c.revelation_place !== 'makkah') return false;
    if (filterType === 'madinah' && c.revelation_place !== 'madinah') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        c.name_simple.toLowerCase().includes(q) ||
        String(c.id) === q ||
        (c.translated_name?.name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const visibleTranslations = translationsList.filter((t) => {
    if (langFilter === 'all') return true;
    return t.language_name.toLowerCase() === langFilter;
  });

  const currentChapter = chapters.find((c) => c.id === selectedSurah);
  const activeTafsirMeta = tafsirsList.find((t) => t.id === selectedTafsirId);
  const progressPct = Math.round((readSurahs.length / 114) * 100);

  return (
    <div className="space-y-4">
      {/* Top 3-Mode Switcher */}
      <div className="glass-action grid grid-cols-3 gap-1.5 rounded-2xl p-1.5 text-xs">
        <button
          type="button"
          onClick={() => setViewMode('map')}
          className={`rounded-xl py-2 font-semibold transition ${
            viewMode === 'map' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          Surahs & Juz
        </button>
        <button
          type="button"
          onClick={() => openSurahReader(selectedSurah)}
          className={`rounded-xl py-2 font-semibold transition ${
            viewMode === 'reader' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          Mushaf Reader
        </button>
        <button
          type="button"
          onClick={() => setViewMode('study')}
          className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 font-semibold transition ${
            viewMode === 'study' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Study Centre</span>
        </button>
      </div>

      {/* MODE 1: SURAH LIST, JUZ 1–30 & BOOKMARKS */}
      {viewMode === 'map' && (
        <div className="space-y-4">
          <div className="glass-reminder rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
                  Al-Quran Al-Kareem • Reading Progress {progressPct}%
                </span>
                <p className="text-xs text-[#d6d3cb]">
                  {readSurahs.length} of 114 Surahs visited • Last read: Surah {selectedSurah}
                </p>
              </div>
              <button
                onClick={() => openSurahReader(selectedSurah)}
                className="rounded-xl bg-[#3d7a68] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Resume {selectedSurah} →
              </button>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f1115]">
              <div style={{ width: `${progressPct}%` }} className="h-full rounded-full bg-[#D6B77A]" />
            </div>

            {/* Sub-tabs: 114 Surahs | 30 Juz | Saved Ayahs */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
              {(
                [
                  { id: 'surahs', label: '114 Surahs' },
                  { id: 'juz', label: '30 Juz' },
                  { id: 'bookmarks', label: `Bookmarks (${verseBookmarks.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDirectoryTab(t.id)}
                  className={`rounded-xl border py-1.5 font-medium ${
                    directoryTab === t.id
                      ? 'border-[#D6B77A] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {directoryTab === 'surahs' && (
            <>
              <div className="relative">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#9ca3af]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find Surah by name or number (1–114)..."
                  className="glass-action w-full rounded-2xl py-2 pl-10 pr-3 text-xs text-[#f3f0e8] focus:border-[#D6B77A] focus:outline-none"
                />
              </div>

              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All 114' },
                    { id: 'makkah', label: 'Makki' },
                    { id: 'madinah', label: 'Madani' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterType(f.id)}
                    className={`rounded-xl border px-3 py-1 text-xs font-medium ${
                      filterType === f.id
                        ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                        : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {filteredChapters.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => openSurahReader(ch.id)}
                    className={`glass-action rounded-2xl p-3.5 text-left transition ${
                      ch.id === selectedSurah ? 'border-[#D6B77A]' : 'hover:border-[#529984]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-[#252932] bg-[#0f1115] text-xs font-bold text-[#D6B77A]">
                        {ch.id}
                      </span>
                      <span className="arabic-ui text-base font-semibold text-[#f3f0e8]">{ch.name_arabic}</span>
                    </div>
                    <div className="mt-2 font-serif text-sm font-bold text-[#f3f0e8]">{ch.name_simple}</div>
                    <div className="text-[11px] text-[#9ca3af]">{ch.translated_name?.name}</div>
                    <div className="mt-2 flex items-center justify-between border-t border-[#252932]/70 pt-1.5 text-[10px] text-[#9ca3af]">
                      <span className="uppercase">{ch.revelation_place}</span>
                      <span>{ch.verses_count} Ayahs</span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {directoryTab === 'juz' && (
            <div className="grid grid-cols-3 gap-2">
              {JUZ_START_SURAH.map((startSurahId, idx) => {
                const juzNum = idx + 1;
                const surahMeta = chapters.find((c) => c.id === startSurahId);
                return (
                  <button
                    key={juzNum}
                    type="button"
                    onClick={() => openSurahReader(startSurahId)}
                    className="glass-action rounded-2xl p-3 text-left transition hover:border-[#D6B77A]"
                  >
                    <div className="text-xs font-bold text-[#D6B77A]">Juz {juzNum}</div>
                    <div className="mt-1 truncate text-[11px] font-medium text-[#f3f0e8]">
                      {surahMeta?.name_simple || `Surah ${startSurahId}`}
                    </div>
                    <div className="text-[10px] text-[#9ca3af]">Starts Surah {startSurahId}</div>
                  </button>
                );
              })}
            </div>
          )}

          {directoryTab === 'bookmarks' && (
            <div className="space-y-2.5">
              {verseBookmarks.length === 0 ? (
                <div className="glass-action rounded-2xl p-6 text-center text-xs text-[#9ca3af]">
                  No bookmarked Ayahs yet. Tap the bookmark icon beside any Ayah while reading to save it offline.
                </div>
              ) : (
                verseBookmarks.map((bm) => (
                  <div
                    key={bm.verseKey}
                    onClick={() => openSurahReader(Number(bm.verseKey.split(':')[0] || '1'))}
                    className="glass-action cursor-pointer rounded-2xl p-4 hover:border-[#D6B77A]"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#D6B77A]">
                      <span>{bm.surahName} ({bm.verseKey})</span>
                      <span>Open →</span>
                    </div>
                    <p className="arabic-script mt-2 text-lg text-[#f3f0e8]">{bm.arabic}</p>
                    <p className="mt-1 text-xs text-[#d6d3cb]">{bm.translation}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: DEDICATED MUSHAF & HIFZ READER */}
      {viewMode === 'reader' && (
        <div className="space-y-4">
          <div className="glass-action rounded-3xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => setViewMode('map')}
                className="inline-flex items-center gap-1 rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-1.5 text-xs font-medium text-[#d1d5db]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Surahs
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Memorisation (Hifz) Recall Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setHifzMode((h) => !h);
                    setRevealedHifzKeys({});
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    hifzMode
                      ? 'border-[#D6B77A] bg-[#1f1c16] text-[#D6B77A]'
                      : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                  }`}
                  title="Hide Arabic verses to test memorisation"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{hifzMode ? 'Hifz ON' : 'Hifz'}</span>
                </button>

                {/* Arabic Font Size */}
                <div className="inline-flex items-center rounded-xl border border-[#252932] bg-[#0f1115] px-2 py-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(20, arabicFontPx - 2);
                      setArabicFontPx(next);
                      localStorage.setItem('nafs_quran_ar_px', String(next));
                    }}
                    className="px-1.5 font-bold text-[#f3f0e8]"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(44, arabicFontPx + 2);
                      setArabicFontPx(next);
                      localStorage.setItem('nafs_quran_ar_px', String(next));
                    }}
                    className="px-1.5 font-bold text-[#f3f0e8]"
                  >
                    A+
                  </button>
                </div>

                <button
                  onClick={() => setSettingsOpen((o) => !o)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                    settingsOpen
                      ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                      : 'border-[#252932] bg-[#0f1115] text-[#d1d5db]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {currentChapter && (
              <div className="mt-3.5 flex items-baseline justify-between border-t border-[#252932]/70 pt-3">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">
                    {currentChapter.id}. {currentChapter.name_simple}
                  </h2>
                  <p className="text-xs text-[#9ca3af]">
                    {currentChapter.translated_name?.name} • {currentChapter.verses_count} Ayahs
                  </p>
                </div>
                <span className="arabic-ui text-2xl font-semibold text-[#D6B77A]">{currentChapter.name_arabic}</span>
              </div>
            )}

            {settingsOpen && (
              <div className="mt-3.5 space-y-3 border-t border-[#252932] pt-3.5 text-xs">
                <div>
                  <div className="mb-1 font-semibold text-[#9ca3af]">Tafseer Commentary:</div>
                  <select
                    value={selectedTafsirId}
                    onChange={(e) => setSelectedTafsirId(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
                  >
                    {tafsirsList.map((tf) => (
                      <option key={tf.id} value={tf.id}>
                        [{tf.language_name.toUpperCase()}] {tf.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1 font-semibold text-[#9ca3af]">Reciter (Qari):</div>
                  <select
                    value={reciterId}
                    onChange={(e) => handleReciterChange(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
                  >
                    {RECITERS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-semibold text-[#9ca3af]">Translations:</span>
                    <select
                      value={langFilter}
                      onChange={(e) => setLangFilter(e.target.value)}
                      className="rounded border border-[#252932] bg-[#0f1115] px-2 py-0.5 text-[11px] text-[#D6B77A]"
                    >
                      <option value="all">All Languages</option>
                      <option value="english">English</option>
                      <option value="urdu">Urdu</option>
                      <option value="hindi">Hindi</option>
                      <option value="bengali">Bengali</option>
                      <option value="tamil">Tamil</option>
                      <option value="malayalam">Malayalam</option>
                    </select>
                  </div>
                  <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-[#252932] bg-[#0f1115] p-2">
                    {visibleTranslations.map((tr) => {
                      const active = selectedTranslations.includes(tr.id);
                      return (
                        <button
                          key={tr.id}
                          onClick={() => toggleTranslationId(tr.id)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left ${
                            active ? 'bg-[#1e2c29] text-[#a7d7c5] font-semibold' : 'text-[#9ca3af]'
                          }`}
                        >
                          <span>{tr.name} ({tr.language_name})</span>
                          <span>{active ? '✓' : '+'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="glass-action rounded-3xl p-4 sm:p-5">
            {loading ? (
              <p className="py-8 text-center text-sm text-[#9ca3af]">Loading verified Quran text...</p>
            ) : (
              <div className="divide-y divide-[#252932]">
                {verses.map((v) => {
                  const tafseerEntry = openTafseers[v.verse_key];
                  const isLoadingTafseer = loadingTafseerKey === v.verse_key;
                  const isBookmarked = verseBookmarks.some((b) => b.verseKey === v.verse_key);
                  const isArabicHidden = hifzMode && !revealedHifzKeys[v.verse_key];

                  return (
                    <div key={v.verse_key} className="py-5 first:pt-1 last:pb-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-0.5 text-xs font-semibold text-[#D6B77A] tabular-nums">
                          {v.verse_key}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleVerseBookmark(v, currentChapter?.name_simple || 'Surah')}
                            className="rounded-lg border border-[#252932] bg-[#0f1115] p-1.5 text-[#D6B77A]"
                            title="Bookmark Ayah"
                          >
                            {isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => copyVerseFormatted(v, currentChapter?.name_simple || 'Surah')}
                            className="rounded-lg border border-[#252932] bg-[#0f1115] p-1.5 text-[#9ca3af]"
                            title="Copy Ayah"
                          >
                            {copiedKey === v.verse_key ? <Check className="h-3.5 w-3.5 text-[#529984]" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>

                          <button
                            onClick={() => toggleTafseer(v.verse_key)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-xs font-medium text-[#a7d7c5]"
                          >
                            <BookOpen className="h-3 w-3" />
                            <span>{isLoadingTafseer ? '...' : 'Tafseer'}</span>
                          </button>

                          {v.audio?.url && (
                            <button
                              onClick={() => toggleAudio(v.audio!.url, v.verse_key)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-xs font-medium text-[#d1d5db]"
                            >
                              {playingKey === v.verse_key ? <Square className="h-3 w-3 text-[#D6B77A]" /> : <Play className="h-3 w-3 text-[#529984]" />}
                              <span>{playingKey === v.verse_key ? 'Stop' : 'Listen'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isArabicHidden ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHifzKeys((p) => ({ ...p, [v.verse_key]: true }))
                          }
                          className="my-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D6B77A]/50 bg-[#0f1115] py-5 text-xs font-semibold text-[#D6B77A]"
                        >
                          <Eye className="h-4 w-4" />
                          <span>Recite from memory, then tap to reveal Ayah {v.verse_key}</span>
                        </button>
                      ) : (
                        <div className="relative">
                          <p
                            className="arabic-script my-4 text-[#f3f0e8]"
                            style={{ fontSize: `${arabicFontPx}px` }}
                          >
                            {v.text_uthmani}
                          </p>
                          {hifzMode && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedHifzKeys((p) => ({ ...p, [v.verse_key]: false }))
                              }
                              className="mb-2 inline-flex items-center gap-1 text-[11px] text-[#9ca3af]"
                            >
                              <EyeOff className="h-3 w-3" /> Hide again
                            </button>
                          )}
                        </div>
                      )}

                      <div className="space-y-3">
                        {(v.translations || []).map((t, idx) => (
                          <p
                            key={`${v.verse_key}-${t.resource_id}-${idx}`}
                            className="leading-relaxed text-[#d6d3cb]"
                            style={{ fontSize: `${translationFontPx}px` }}
                            dangerouslySetInnerHTML={{ __html: t.text || '' }}
                          />
                        ))}
                      </div>

                      {tafseerEntry && (
                        <div className="mt-4 rounded-2xl border border-[#252932] bg-[#0f1115] p-3.5 text-xs leading-relaxed text-[#d6d3cb]">
                          <div className="mb-1.5 font-semibold uppercase tracking-wider text-[#D6B77A]">
                            {activeTafsirMeta?.name || 'Tafseer'} — {v.verse_key}
                          </div>
                          <div
                            className="space-y-2 [&_p]:mb-2"
                            dangerouslySetInnerHTML={{ __html: tafseerEntry.html }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-[#252932] pt-4">
              <button
                type="button"
                disabled={selectedSurah <= 1}
                onClick={() => openSurahReader(selectedSurah - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#252932] bg-[#0f1115] px-3.5 py-2 text-xs font-medium text-[#d6d3cb] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous Surah
              </button>

              <span className="text-xs font-semibold text-[#D6B77A] tabular-nums">
                Surah {selectedSurah} / 114
              </span>

              <button
                type="button"
                disabled={selectedSurah >= 114}
                onClick={() => openSurahReader(selectedSurah + 1)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#3d7a68] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Next Surah <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: QURAN STUDY CENTRE */}
      {viewMode === 'study' && (
        <div className="space-y-4">
          <div className="glass-action rounded-3xl p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              Quran Study Centre
            </span>
            <h2 className="mt-0.5 font-serif text-lg font-bold text-[#f3f0e8]">
              Search Verses & Save Study Reflections
            </h2>

            <form onSubmit={handleStudySearch} className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9ca3af]" />
                <input
                  value={studyQuery}
                  onChange={(e) => setStudyQuery(e.target.value)}
                  placeholder="Search topic (e.g., patience, mercy, parents, charity)..."
                  className="w-full rounded-xl border border-[#252932] bg-[#0f1115] py-2 pl-9 pr-3 text-xs text-[#f3f0e8]"
                />
              </div>
              <button
                type="submit"
                disabled={searchingStudy}
                className="rounded-xl bg-[#3d7a68] px-4 py-2 text-xs font-semibold text-white"
              >
                {searchingStudy ? '...' : 'Search'}
              </button>
            </form>
          </div>

          {studyResults.map((hit) => {
            const surahId = Number(hit.verse_key.split(':')[0] || '1');
            return (
              <div key={hit.verse_key} className="glass-action rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#D6B77A]">Ayah {hit.verse_key}</span>
                  <button
                    type="button"
                    onClick={() => openSurahReader(surahId)}
                    className="rounded-xl border border-[#3d7a68] bg-[#1e2c29] px-2.5 py-1 text-[11px] font-semibold text-[#a7d7c5]"
                  >
                    Open in Mushaf →
                  </button>
                </div>
                {hit.translations?.[0]?.text && (
                  <p className="text-xs leading-relaxed text-[#d6d3cb]">{hit.translations[0].text}</p>
                )}
                <div className="pt-1">
                  <label className="mb-1 flex items-center gap-1 text-[11px] text-[#9ca3af]">
                    <NotebookPen className="h-3 w-3 text-[#D6B77A]" /> Personal Note:
                  </label>
                  <input
                    value={studyNotes[hit.verse_key] || ''}
                    onChange={(e) => saveAyahStudyNote(hit.verse_key, e.target.value)}
                    placeholder="Write reflection..."
                    className="w-full rounded-xl border border-[#252932] bg-[#0f1115] px-3 py-1.5 text-xs text-[#f3f0e8]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}