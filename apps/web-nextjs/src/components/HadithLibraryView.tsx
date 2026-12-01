'use client';

import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Hash,
  Search,
} from 'lucide-react';
import { apiGetHadith } from '@/lib/api-client';

export interface HadithBookMeta {
  id: string;
  title: string;
  arabicTitle: string;
  compiler: string;
  maxNumber: number;
}

export const HADITH_BOOKS: HadithBookMeta[] = [
  { id: 'bukhari', title: 'Sahih al-Bukhari', arabicTitle: 'صحيح البخاري', compiler: 'Imam Muhammad al-Bukhari', maxNumber: 7563 },
  { id: 'muslim', title: 'Sahih Muslim', arabicTitle: 'صحيح مسلم', compiler: 'Imam Muslim ibn al-Hajjaj', maxNumber: 3033 },
  { id: 'nawawi', title: '40 Hadith Nawawi', arabicTitle: 'الأربعون النووية', compiler: 'Imam Yahya an-Nawawi', maxNumber: 42 },
  { id: 'riyadussalihin', title: 'Riyadh as-Salihin', arabicTitle: 'رياض الصالحين', compiler: 'Imam Yahya an-Nawawi', maxNumber: 1896 },
  { id: 'abudawud', title: 'Sunan Abi Dawud', arabicTitle: 'سنن أبي داود', compiler: 'Imam Abu Dawud', maxNumber: 5274 },
  { id: 'tirmidhi', title: 'Jami` at-Tirmidhi', arabicTitle: 'جامع الترمذي', compiler: 'Imam at-Tirmidhi', maxNumber: 3956 },
  { id: 'nasai', title: "Sunan an-Nasa'i", arabicTitle: 'سنن النسائي', compiler: "Imam an-Nasa'i", maxNumber: 5758 },
  { id: 'ibnmajah', title: 'Sunan Ibn Majah', arabicTitle: 'سنن ابن ماجه', compiler: 'Imam Ibn Majah', maxNumber: 4341 },
  { id: 'malik', title: 'Muwatta Malik', arabicTitle: 'موطأ مالك', compiler: 'Imam Malik ibn Anas', maxNumber: 1858 },
];

const CURATED_TOPICS = [
  { label: 'Sincerity & Intentions', book: 'bukhari', num: 1 },
  { label: 'Pillars of Islam', book: 'nawawi', num: 3 },
  { label: 'Good Character', book: 'riyadussalihin', num: 625 },
  { label: 'Kindness to Parents', book: 'bukhari', num: 5971 },
  { label: 'Caring for Orphans', book: 'bukhari', num: 5304 },
  { label: 'Jama\'at Salah', book: 'muslim', num: 650 },
];

interface SavedHadith {
  key: string;
  bookId: string;
  bookTitle: string;
  num: number;
  englishText: string;
  arabicText?: string;
}

interface Props {
  initialBook?: string;
  initialNum?: number;
}

export function HadithLibraryView({ initialBook, initialNum }: Props) {
  const [selectedBook, setSelectedBook] = useState<string>(initialBook || 'bukhari');
  const [hadithNum, setHadithNum] = useState<number>(initialNum || 1);
  const [jumpInput, setJumpInput] = useState<string>(String(initialNum || 1));

  // Reading Typography Comfort Controls
  const [arabicFontPx, setArabicFontPx] = useState<number>(24);
  const [englishFontPx, setEnglishFontPx] = useState<number>(15);
  const [copiedHadith, setCopiedHadith] = useState<boolean>(false);

  const [englishText, setEnglishText] = useState<string>('');
  const [arabicText, setArabicText] = useState<string>('');
  const [chapterInfo, setChapterInfo] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [bookmarks, setBookmarks] = useState<SavedHadith[]>([]);
  const [showBookmarks, setShowBookmarks] = useState<boolean>(false);

  useEffect(() => {
    const savedAr = Number(localStorage.getItem('nafs_hadith_ar_px') || '24');
    const savedEn = Number(localStorage.getItem('nafs_hadith_en_px') || '15');
    setArabicFontPx(savedAr);
    setEnglishFontPx(savedEn);

    const raw = localStorage.getItem('nafs_hadith_bookmarks');
    if (raw) {
      try {
        setBookmarks(JSON.parse(raw));
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (initialBook) setSelectedBook(initialBook);
    if (initialNum && initialNum > 0) {
      setHadithNum(initialNum);
      setJumpInput(String(initialNum));
    }
  }, [initialBook, initialNum]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');

    apiGetHadith(selectedBook, hadithNum)
      .then((res) => {
        if (!active) return;
        const enObj = res?.english?.hadiths?.[0];
        const arObj = res?.arabic?.hadiths?.[0];
        const metaSection = res?.english?.metadata?.section;

        if (!enObj?.text) {
          setErrorMsg(`Hadith #${hadithNum} was not found in this edition. Try another number.`);
          setEnglishText('');
          setArabicText('');
          setChapterInfo('');
          return;
        }

        setEnglishText(enObj.text);
        setArabicText(arObj?.text || '');
        if (metaSection && typeof metaSection === 'object') {
          const firstVal = Object.values(metaSection)[0];
          setChapterInfo(typeof firstVal === 'string' ? firstVal : '');
        } else {
          setChapterInfo('');
        }
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg('Unable to load Hadith right now. Check connection and retry.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedBook, hadithNum]);

  const currentBookMeta = HADITH_BOOKS.find((b) => b.id === selectedBook) || HADITH_BOOKS[0];
  const currentKey = `${selectedBook}:${hadithNum}`;
  const isBookmarked = bookmarks.some((b) => b.key === currentKey);

  const toggleBookmark = () => {
    if (!englishText) return;
    let next: SavedHadith[];
    if (isBookmarked) {
      next = bookmarks.filter((b) => b.key !== currentKey);
    } else {
      next = [
        {
          key: currentKey,
          bookId: selectedBook,
          bookTitle: currentBookMeta.title,
          num: hadithNum,
          englishText,
          arabicText,
        },
        ...bookmarks,
      ];
    }
    setBookmarks(next);
    localStorage.setItem('nafs_hadith_bookmarks', JSON.stringify(next));
  };

  const copyHadithFormatted = () => {
    if (!englishText) return;
    const text = `${arabicText ? `${arabicText}\n\n` : ''}"${englishText}"\n— ${currentBookMeta.title} #${hadithNum}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedHadith(true);
    setTimeout(() => setCopiedHadith(false), 2000);
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(jumpInput, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= currentBookMeta.maxNumber) {
      setHadithNum(parsed);
      setShowBookmarks(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
              9 Authentic Hadith Books
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">
              {currentBookMeta.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowBookmarks((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
              showBookmarks
                ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                : 'border-[#252932] bg-[#0f1115] text-[#d6d3cb]'
            }`}
          >
            <BookMarked className="h-3.5 w-3.5 text-[#c8a265]" />
            <span>Saved ({bookmarks.length})</span>
          </button>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {HADITH_BOOKS.map((b) => {
            const active = b.id === selectedBook && !showBookmarks;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBook(b.id);
                  setHadithNum(1);
                  setJumpInput('1');
                  setShowBookmarks(false);
                }}
                className={`whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                    : 'border-[#252932] bg-[#0f1115] text-[#9ca3af] hover:text-[#f3f0e8]'
                }`}
              >
                {b.title}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleJumpSubmit} className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Hash className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9ca3af]" />
            <input
              type="number"
              min={1}
              max={currentBookMeta.maxNumber}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder={`Hadith # (1 – ${currentBookMeta.maxNumber})`}
              className="w-full rounded-xl border border-[#252932] bg-[#0f1115] py-2 pl-8 pr-3 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-[#3d7a68] px-4 py-2 text-xs font-semibold text-white"
          >
            <Search className="h-3.5 w-3.5" /> Go
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {CURATED_TOPICS.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => {
                setSelectedBook(t.book);
                setHadithNum(t.num);
                setJumpInput(String(t.num));
                setShowBookmarks(false);
              }}
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-[11px] text-[#c8a265] hover:border-[#c8a265]"
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {showBookmarks ? (
        <div className="space-y-3">
          {bookmarks.length === 0 ? (
            <div className="glass-card rounded-2xl border border-[#252932] bg-[#161920] p-6 text-center text-xs text-[#9ca3af]">
              No saved Hadiths yet. Tap “Save” on any narration to keep it here.
            </div>
          ) : (
            bookmarks.map((bm) => (
              <div
                key={bm.key}
                onClick={() => {
                  setSelectedBook(bm.bookId);
                  setHadithNum(bm.num);
                  setJumpInput(String(bm.num));
                  setShowBookmarks(false);
                }}
                className="glass-card cursor-pointer rounded-2xl border border-[#252932] bg-[#161920] p-4 hover:border-[#529984]"
              >
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#c8a265]">
                  <span>{bm.bookTitle} — Hadith #{bm.num}</span>
                  <span className="text-[11px] text-[#529984]">Open →</span>
                </div>
                <p className="line-clamp-3 text-xs leading-relaxed text-[#d6d3cb]">{bm.englishText}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="glass-card rounded-2xl border border-[#252932] bg-[#161920] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#252932] pb-3">
            <div>
              <span className="text-xs font-bold text-[#c8a265]">
                {currentBookMeta.title} • Hadith #{hadithNum}
              </span>
              {chapterInfo && <p className="mt-0.5 text-[11px] text-[#9ca3af]">{chapterInfo}</p>}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Reading Font Comfort Controls */}
              <div className="inline-flex items-center rounded-xl border border-[#252932] bg-[#0f1115] px-2 py-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setArabicFontPx((p) => Math.max(18, p - 2));
                    setEnglishFontPx((p) => Math.max(13, p - 1));
                  }}
                  className="px-1.5 font-bold text-[#f3f0e8]"
                  title="Smaller font"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setArabicFontPx((p) => Math.min(38, p + 2));
                    setEnglishFontPx((p) => Math.min(22, p + 1));
                  }}
                  className="px-1.5 font-bold text-[#f3f0e8]"
                  title="Larger font"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={copyHadithFormatted}
                disabled={!englishText}
                className="inline-flex items-center gap-1 rounded-xl border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-xs font-medium text-[#d6d3cb]"
                title="Copy Hadith with Citation"
              >
                {copiedHadith ? <Check className="h-3.5 w-3.5 text-[#529984]" /> : <Copy className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={toggleBookmark}
                disabled={!englishText}
                className="inline-flex items-center gap-1 rounded-xl border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-xs font-medium text-[#a7d7c5]"
              >
                {isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                <span>{isBookmarked ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-[#9ca3af]">Loading authentic narration...</p>
          ) : errorMsg ? (
            <p className="py-6 text-xs text-[#c8a265]">{errorMsg}</p>
          ) : (
            <div className="py-4 space-y-4">
              {arabicText && (
                <p
                  className="arabic-script rounded-xl border border-[#252932]/70 bg-[#0f1115] p-4 text-[#f3f0e8]"
                  style={{ fontSize: `${arabicFontPx}px` }}
                >
                  {arabicText}
                </p>
              )}
              <p
                className="leading-relaxed text-[#f3f0e8]"
                style={{ fontSize: `${englishFontPx}px` }}
              >
                {englishText}
              </p>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between border-t border-[#252932] pt-3">
            <button
              type="button"
              disabled={hadithNum <= 1}
              onClick={() => {
                const prev = Math.max(1, hadithNum - 1);
                setHadithNum(prev);
                setJumpInput(String(prev));
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#252932] bg-[#0f1115] px-3.5 py-2 text-xs font-medium text-[#d6d3cb] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>

            <span className="text-[11px] text-[#9ca3af] tabular-nums">
              {hadithNum} of {currentBookMeta.maxNumber}
            </span>

            <button
              type="button"
              disabled={hadithNum >= currentBookMeta.maxNumber}
              onClick={() => {
                const next = Math.min(currentBookMeta.maxNumber, hadithNum + 1);
                setHadithNum(next);
                setJumpInput(String(next));
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[#3d7a68] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Next Hadith <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}