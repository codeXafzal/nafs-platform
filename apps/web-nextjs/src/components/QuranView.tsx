'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  GraduationCap,
  NotebookPen,
  Play,
  Search,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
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

interface WordToken {
  id: number;
  position: number;
  char_type_name: string;
  text_uthmani: string;
  text_indopak?: string;
  audio_url?: string | null;
  translation?: { text: string };
  transliteration?: { text: string };
}

interface Verse {
  verse_key: string;
  text_uthmani: string;
  text_indopak?: string;
  words?: WordToken[];
  translations?: { resource_id: number; resource_name?: string; text: string }[];
  audio?: { url: string };
}

interface QuranSearchHit {
  verse_key: string;
  text: string;
  translations?: { name: string; text: string }[];
}

interface Props {
  initialSurah?: number;
  initialMode?: 'map' | 'reader' | 'study';
}

const RECITERS = [
  { id: 7, name: 'Mishary Rashid Alafasy' },
  { id: 2, name: 'Abdul Basit (Murattal)' },
  { id: 6, name: 'Mahmoud Khalil Al-Husary' },
  { id: 9, name: 'Mohamed Siddiq Al-Minshawi' },
];

export function QuranView({ initialSurah, initialMode }: Props) {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [translationsList, setTranslationsList] = useState<TranslationResource[]>([]);
  const [tafsirsList, setTafsirsList] = useState<TafsirResource[]>([]);

  const [viewMode, setViewMode] = useState<'map' | 'reader' | 'study'>(initialMode || 'map');
  const [filterType, setFilterType] = useState<'all' | 'makkah' | 'madinah' | 'revelation'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Simple Reader Settings
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scriptStyle, setScriptStyle] = useState<'indopak' | 'uthmani'>('indopak');
  const [wbwMode, setWbwMode] = useState<'tap' | 'interlinear'>('tap');
  const [selectedTranslations, setSelectedTranslations] = useState<number[]>([131]);
  const [selectedTafsirId, setSelectedTafsirId] = useState<number>(169);
  const [reciterId, setReciterId] = useState<number>(7);
  const [langFilter, setLangFilter] = useState<string>('all');

  const [selectedSurah, setSelectedSurah] = useState<number>(initialSurah || 1);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedWordKey, setSelectedWordKey] = useState<string | null>(null);

  // Study Centre State (114-Surah Keyword Search + Tafsir Explorer + Personal Study Notes)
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
    if (!initialSurah) setSelectedSurah(savedSurah);

    const savedNotes = localStorage.getItem('nafs_quran_study_notes');
    if (savedNotes) {
      try {
        setStudyNotes(JSON.parse(savedNotes));
      } catch {}
    }

    apiGetQuranChapters().then((data) => {
      if (data?.chapters) setChapters(data.chapters);
    });

    apiGetQuranResources().then(({ translations, tafsirs }) => {
      if (Array.isArray(translations)) setTranslationsList(translations);
      if (Array.isArray(tafsirs)) setTafsirsList(tafsirs);
    });
  }, [initialSurah]);

  useEffect(() => {
    if (initialSurah && initialSurah >= 1 && initialSurah <= 114) {
      openSurahReader(initialSurah);
    } else if (initialMode) {
      setViewMode(initialMode);
    }
  }, [initialSurah, initialMode]);

  const fetchSurahContent = (surahId: number, trIds: number[], rId: number) => {
    setLoading(true);
    apiGetSurahVerses(surahId, trIds, rId)
      .then((data) => {
        if (data?.verses) setVerses(data.verses);
      })
      .finally(() => setLoading(false));
  };

  const openSurahReader = (surahId: number) => {
    setSelectedSurah(surahId);
    setViewMode('reader');
    setOpenTafseers({});
    setSelectedWordKey(null);
    localStorage.setItem('nafs_last_surah', String(surahId));
    fetchSurahContent(surahId, selectedTranslations, reciterId);
  };

  const handleStudySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = studyQuery.trim();
    if (!q) return;
    setSearchingStudy(true);
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/search?q=${encodeURIComponent(q)}&size=20&page=1&language=en`
      );
      if (res.ok) {
        const data = await res.json();
        setStudyResults(data?.search?.results || []);
      }
    } catch {
      setStudyResults([]);
    } finally {
      setSearchingStudy(false);
    }
  };

  const saveAyahStudyNote = (verseKey: string, noteText: string) => {
    const next = { ...studyNotes };
    if (noteText.trim()) {
      next[verseKey] = noteText;
    } else {
      delete next[verseKey];
    }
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
    if (viewMode === 'reader') {
      fetchSurahContent(selectedSurah, next, reciterId);
    }
  };

  const handleReciterChange = (newReciterId: number) => {
    setReciterId(newReciterId);
    if (viewMode === 'reader') {
      fetchSurahContent(selectedSurah, selectedTranslations, newReciterId);
    }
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

  const playWordAudio = (audioPath?: string | null) => {
    if (!audioPath) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingKey(null);
    }
    const url = audioPath.startsWith('http') ? audioPath : `https://audio.qurancdn.com/${audioPath}`;
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.play().catch(() => {});
  };

  const handleWordTap = (verseKey: string, word: WordToken) => {
    const key = `${verseKey}:${word.position}`;
    if (selectedWordKey === key) {
      setSelectedWordKey(null);
      return;
    }
    setSelectedWordKey(key);
    playWordAudio(word.audio_url);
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

  const filteredChapters = chapters
    .filter((c) => {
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
    })
    .sort((a, b) => (filterType === 'revelation' ? a.revelation_order - b.revelation_order : a.id - b.id));

  const visibleTranslations = translationsList.filter((t) => {
    if (langFilter === 'all') {
      return ['english', 'urdu', 'hindi', 'bengali', 'tamil', 'malayalam'].includes(
        t.language_name.toLowerCase()
      );
    }
    return t.language_name.toLowerCase() === langFilter;
  });

  const currentChapter = chapters.find((c) => c.id === selectedSurah);
  const activeTafsirMeta = tafsirsList.find((t) => t.id === selectedTafsirId);

  return (
    <div className="space-y-4">
      {/* Top 3-Mode Switcher: 114 Surahs | Simple Mushaf Reader | Quran Study Centre */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#252932] bg-[#161920] p-1.5 text-xs">
        <button
          type="button"
          onClick={() => setViewMode('map')}
          className={`rounded-lg py-2 font-semibold transition ${
            viewMode === 'map' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          114 Surahs
        </button>
        <button
          type="button"
          onClick={() => openSurahReader(selectedSurah)}
          className={`rounded-lg py-2 font-semibold transition ${
            viewMode === 'reader' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          Mushaf Reader
        </button>
        <button
          type="button"
          onClick={() => setViewMode('study')}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 font-semibold transition ${
            viewMode === 'study' ? 'bg-[#3d7a68] text-white' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Study Centre</span>
        </button>
      </div>

      {/* MODE 1: CLEAN 114-SURAH INDEX */}
      {viewMode === 'map' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
                  Al-Quran Al-Kareem • Verified Text
                </span>
                <p className="text-xs text-[#9ca3af]">
                  Simple, distraction-free reading • IndoPak & Uthmani
                </p>
              </div>
              <button
                onClick={() => openSurahReader(selectedSurah)}
                className="rounded-lg bg-[#3d7a68] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Continue Surah {selectedSurah}
              </button>
            </div>

            <div className="relative mt-3">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9ca3af]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find Surah by name or number (1–114)..."
                className="w-full rounded-lg border border-[#252932] bg-[#0f1115] py-2 pl-9 pr-3 text-sm text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All 114' },
                  { id: 'makkah', label: 'Makki' },
                  { id: 'madinah', label: 'Madani' },
                  { id: 'revelation', label: 'Revelation Order' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterType(f.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    filterType === f.id
                      ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                      : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {filteredChapters.map((ch) => (
              <button
                key={ch.id}
                onClick={() => openSurahReader(ch.id)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  ch.id === selectedSurah
                    ? 'border-[#529984] bg-[#1a2224]'
                    : 'border-[#252932] bg-[#161920] hover:border-[#3d7a68]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#252932] bg-[#0f1115] text-xs font-bold text-[#c8a265]">
                    {ch.id}
                  </span>
                  <span className="text-base font-semibold text-[#f3f0e8]">{ch.name_arabic}</span>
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
        </div>
      )}

      {/* MODE 2: SIMPLE, HIGH-CLARITY MUSHAF READER */}
      {viewMode === 'reader' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setViewMode('map')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-xs font-medium text-[#d1d5db]"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Surahs
              </button>

              <button
                onClick={() => setSettingsOpen((o) => !o)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  settingsOpen
                    ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                    : 'border-[#252932] bg-[#0f1115] text-[#d1d5db]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Script, Translation & Tafseer</span>
              </button>
            </div>

            {currentChapter && (
              <div className="mt-3 flex items-baseline justify-between border-t border-[#252932]/70 pt-3">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">
                    {currentChapter.id}. {currentChapter.name_simple}
                  </h2>
                  <p className="text-xs text-[#9ca3af]">
                    {currentChapter.translated_name?.name} • {currentChapter.verses_count} Ayahs
                  </p>
                </div>
                <span className="text-2xl font-semibold text-[#f3f0e8]">{currentChapter.name_arabic}</span>
              </div>
            )}

            {settingsOpen && (
              <div className="mt-3.5 space-y-3.5 border-t border-[#252932] pt-3.5 text-xs">
                <div>
                  <div className="mb-1.5 font-semibold text-[#9ca3af]">Arabic Script Style:</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setScriptStyle('indopak')}
                      className={`rounded-lg border py-1.5 font-medium ${
                        scriptStyle === 'indopak'
                          ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                          : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                      }`}
                    >
                      IndoPak Script
                    </button>
                    <button
                      onClick={() => setScriptStyle('uthmani')}
                      className={`rounded-lg border py-1.5 font-medium ${
                        scriptStyle === 'uthmani'
                          ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                          : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                      }`}
                    >
                      Uthmani Script
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 font-semibold text-[#9ca3af]">Word-by-Word View:</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setWbwMode('tap')}
                      className={`rounded-lg border py-1.5 font-medium ${
                        wbwMode === 'tap'
                          ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                          : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                      }`}
                    >
                      Tap Word (Clean)
                    </button>
                    <button
                      onClick={() => setWbwMode('interlinear')}
                      className={`rounded-lg border py-1.5 font-medium ${
                        wbwMode === 'interlinear'
                          ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                          : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                      }`}
                    >
                      Show Under Every Word
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 font-semibold text-[#9ca3af]">Tafseer Edition:</div>
                  <select
                    value={selectedTafsirId}
                    onChange={(e) => setSelectedTafsirId(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
                  >
                    {tafsirsList.length === 0 && <option value={169}>Tafsir Ibn Kathir (English)</option>}
                    {tafsirsList.map((tf) => (
                      <option key={tf.id} value={tf.id}>
                        [{tf.language_name.toUpperCase()}] {tf.name} — {tf.author_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 font-semibold text-[#9ca3af]">Audio Reciter (Qari):</div>
                  <select
                    value={reciterId}
                    onChange={(e) => handleReciterChange(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
                  >
                    {RECITERS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-semibold text-[#9ca3af]">
                      Translations ({selectedTranslations.length} active):
                    </span>
                    <select
                      value={langFilter}
                      onChange={(e) => setLangFilter(e.target.value)}
                      className="rounded border border-[#252932] bg-[#0f1115] px-2 py-0.5 text-[11px] text-[#c8a265]"
                    >
                      <option value="all">Indian & English</option>
                      <option value="english">English</option>
                      <option value="urdu">Urdu</option>
                      <option value="hindi">Hindi</option>
                      <option value="bengali">Bengali</option>
                      <option value="tamil">Tamil</option>
                      <option value="malayalam">Malayalam</option>
                    </select>
                  </div>

                  <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-[#252932] bg-[#0f1115] p-2">
                    {visibleTranslations.map((tr) => {
                      const active = selectedTranslations.includes(tr.id);
                      return (
                        <button
                          key={tr.id}
                          onClick={() => toggleTranslationId(tr.id)}
                          className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left transition ${
                            active
                              ? 'bg-[#1e2c29] text-[#a7d7c5] font-semibold'
                              : 'text-[#9ca3af] hover:text-[#f3f0e8]'
                          }`}
                        >
                          <span>
                            {tr.name} <span className="text-[10px] opacity-75">({tr.language_name})</span>
                          </span>
                          <span>{active ? '✓' : '+'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Verses List */}
          <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
            {loading ? (
              <p className="text-sm text-[#9ca3af]">Loading verified Quran verses...</p>
            ) : (
              <div className="divide-y divide-[#252932]">
                {verses.map((v) => {
                  const tafseerEntry = openTafseers[v.verse_key];
                  const isLoadingTafseer = loadingTafseerKey === v.verse_key;
                  const fallbackArabicLine =
                    scriptStyle === 'indopak' && v.text_indopak ? v.text_indopak : v.text_uthmani;

                  const activeWord = (v.words || []).find(
                    (w) => selectedWordKey === `${v.verse_key}:${w.position}`
                  );

                  return (
                    <div key={v.verse_key} className="py-5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#c8a265]">{v.verse_key}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => toggleTafseer(v.verse_key)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-xs font-medium text-[#a7d7c5]"
                          >
                            <BookOpen className="h-3 w-3" />
                            <span>
                              {isLoadingTafseer
                                ? 'Loading...'
                                : tafseerEntry?.tafsirId === selectedTafsirId
                                ? 'Hide Tafseer'
                                : 'Tafseer'}
                            </span>
                          </button>
                          {v.audio?.url && (
                            <button
                              onClick={() => toggleAudio(v.audio!.url, v.verse_key)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-xs font-medium text-[#d1d5db]"
                            >
                              {playingKey === v.verse_key ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                              <span>{playingKey === v.verse_key ? 'Stop' : 'Recite'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {v.words && v.words.length > 0 ? (
                        <div
                          dir="rtl"
                          className="my-3.5 flex flex-wrap items-start justify-start gap-x-2 gap-y-2.5"
                        >
                          {v.words.map((w) => {
                            const wordText =
                              scriptStyle === 'indopak' && w.text_indopak ? w.text_indopak : w.text_uthmani;

                            if (w.char_type_name === 'end') {
                              return (
                                <span
                                  key={`${v.verse_key}-end-${w.position}`}
                                  className="px-1 pt-1.5 text-xl text-[#c8a265] select-none"
                                >
                                  {wordText}
                                </span>
                              );
                            }

                            const isSelected = selectedWordKey === `${v.verse_key}:${w.position}`;

                            return (
                              <button
                                key={`${v.verse_key}-w-${w.position}`}
                                type="button"
                                onClick={() => handleWordTap(v.verse_key, w)}
                                className={`flex flex-col items-center rounded-lg border px-2 py-1.5 text-center transition ${
                                  isSelected
                                    ? 'border-[#529984] bg-[#1e2c29]'
                                    : wbwMode === 'interlinear'
                                    ? 'border-[#252932] bg-[#0f1115]/70'
                                    : 'border-transparent hover:border-[#252932]'
                                }`}
                              >
                                <span className="text-2xl leading-relaxed text-[#f3f0e8]">{wordText}</span>

                                {wbwMode === 'interlinear' && (
                                  <span dir="ltr" className="mt-1 flex flex-col items-center">
                                    {w.transliteration?.text && (
                                      <span className="text-[10px] italic text-[#c8a265]">
                                        {w.transliteration.text}
                                      </span>
                                    )}
                                    {w.translation?.text && (
                                      <span className="max-w-[96px] text-[10px] leading-tight text-[#d6d3cb]">
                                        {w.translation.text}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="arabic-script my-3.5 text-2xl text-[#f3f0e8]">{fallbackArabicLine}</p>
                      )}

                      {activeWord && (
                        <div className="mb-3.5 flex items-center justify-between gap-3 rounded-lg border border-[#3d7a68]/60 bg-[#0f1115] px-3.5 py-2.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-lg font-semibold text-[#f3f0e8]">
                                {scriptStyle === 'indopak' && activeWord.text_indopak
                                  ? activeWord.text_indopak
                                  : activeWord.text_uthmani}
                              </span>
                              {activeWord.transliteration?.text && (
                                <span className="text-xs italic text-[#c8a265]">
                                  {activeWord.transliteration.text}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs font-medium text-[#a7d7c5]">
                              {activeWord.translation?.text || 'Word meaning unavailable'}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {activeWord.audio_url && (
                              <button
                                type="button"
                                onClick={() => playWordAudio(activeWord.audio_url)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#252932] bg-[#161920] px-2.5 py-1 text-[11px] font-medium text-[#d1d5db]"
                              >
                                <Volume2 className="h-3.5 w-3.5 text-[#529984]" />
                                <span>Listen</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedWordKey(null)}
                              className="rounded-md border border-[#252932] bg-[#161920] p-1 text-[#9ca3af]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="space-y-3">
                        {(v.translations || []).map((t, idx) => {
                          const meta = translationsList.find((item) => item.id === t.resource_id);
                          const label = t.resource_name || meta?.name || '';
                          return (
                            <div key={`${v.verse_key}-${t.resource_id}-${idx}`}>
                              {label && (
                                <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#9ca3af]">
                                  — {label}
                                </div>
                              )}
                              <p
                                className="text-sm leading-relaxed text-[#d6d3cb]"
                                dangerouslySetInnerHTML={{ __html: t.text || '' }}
                              />
                            </div>
                          );
                        })}
                      </div>

                      {tafseerEntry && (
                        <div className="mt-3.5 rounded-lg border border-[#252932] bg-[#0f1115] p-3.5 text-xs leading-relaxed text-[#d6d3cb]">
                          <div className="mb-1.5 flex items-center justify-between border-b border-[#252932] pb-1.5">
                            <span className="font-semibold uppercase tracking-wider text-[#c8a265]">
                              {activeTafsirMeta?.name || 'Tafsir Ibn Kathir'} — {v.verse_key}
                            </span>
                            {activeTafsirMeta?.author_name && (
                              <span className="text-[10px] text-[#9ca3af]">{activeTafsirMeta.author_name}</span>
                            )}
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
          </div>
        </div>
      )}

      {/* MODE 3: DEDICATED QURAN STUDY CENTRE (114-Surah Research, Tafsir & Personal Notes) */}
      {viewMode === 'study' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Quran Study Centre • Verified Index
            </span>
            <h2 className="mt-0.5 font-serif text-lg font-bold text-[#f3f0e8]">
              Research Topics & Classical Tafseer
            </h2>
            <p className="mt-1 text-xs text-[#9ca3af]">
              Search any topic across all 6,236 verified Ayahs, open classical Tafseer, and record study reflections.
            </p>

            <form onSubmit={handleStudySearch} className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9ca3af]" />
                <input
                  value={studyQuery}
                  onChange={(e) => setStudyQuery(e.target.value)}
                  placeholder="Search topic (e.g., patience, mercy, parents, charity)..."
                  className="w-full rounded-lg border border-[#252932] bg-[#0f1115] py-2 pl-9 pr-3 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searchingStudy}
                className="rounded-lg bg-[#3d7a68] px-4 py-2 text-xs font-semibold text-white"
              >
                {searchingStudy ? 'Searching...' : 'Search'}
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {['Patience', 'Mercy', 'Gratitude', 'Orphans', 'Prayer', 'Knowledge'].map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setStudyQuery(topic);
                  }}
                  className="rounded-md border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-[11px] text-[#a7d7c5]"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {studyResults.length > 0 && (
            <div className="space-y-3">
              {studyResults.map((hit) => {
                const surahId = Number(hit.verse_key.split(':')[0] || '1');
                return (
                  <div key={hit.verse_key} className="rounded-xl border border-[#252932] bg-[#161920] p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#c8a265]">Ayah {hit.verse_key}</span>
                      <button
                        type="button"
                        onClick={() => openSurahReader(surahId)}
                        className="rounded-lg border border-[#3d7a68] bg-[#1e2c29] px-2.5 py-1 text-[11px] font-semibold text-[#a7d7c5]"
                      >
                        Open in Mushaf →
                      </button>
                    </div>
                    <p className="arabic-script mb-2 text-xl text-[#f3f0e8]">{hit.text}</p>
                    {hit.translations?.[0]?.text && (
                      <p
                        className="text-xs leading-relaxed text-[#d6d3cb]"
                        dangerouslySetInnerHTML={{ __html: hit.translations[0].text }}
                      />
                    )}
                    <div className="mt-3 border-t border-[#252932] pt-2.5">
                      <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[#9ca3af]">
                        <NotebookPen className="h-3 w-3 text-[#c8a265]" /> Personal Study Note:
                      </label>
                      <input
                        value={studyNotes[hit.verse_key] || ''}
                        onChange={(e) => saveAyahStudyNote(hit.verse_key, e.target.value)}
                        placeholder="Write your reflection or Tafseer takeaway for this Ayah..."
                        className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-1.5 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {Object.keys(studyNotes).length > 0 && (
            <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
              <h3 className="mb-2.5 font-serif text-sm font-bold text-[#f3f0e8]">
                Saved Study Notes ({Object.keys(studyNotes).length})
              </h3>
              <div className="space-y-2">
                {Object.entries(studyNotes).map(([vKey, note]) => (
                  <div key={vKey} className="rounded-lg border border-[#252932] bg-[#0f1115] p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold text-[#c8a265]">
                      <span>Ayah {vKey}</span>
                      <button
                        type="button"
                        onClick={() => openSurahReader(Number(vKey.split(':')[0] || '1'))}
                        className="text-[11px] text-[#529984]"
                      >
                        Read Surah →
                      </button>
                    </div>
                    <p className="mt-1 text-[#d6d3cb]">{note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}