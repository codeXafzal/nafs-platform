'use client';

import React, { useEffect, useState } from 'react';
import { BookMarked, BookOpen, Bookmark, BookmarkCheck, ExternalLink, Search } from 'lucide-react';

export interface IslamicBook {
  id: string;
  title: string;
  author: string;
  category: 'SEERAH' | 'AQEEDAH' | 'TAZKIYAH' | 'QURAN_HADITH' | 'PROPHETS';
  pages: string;
  summary: string;
  keyTakeaway: string;
  pdfUrl: string;
  kalamullahPageUrl: string;
}

const KALAMULLAH_BOOKS: IslamicBook[] = [
  {
    id: 'sealed-nectar',
    title: 'The Sealed Nectar (Ar-Raheeq Al-Makhtum)',
    author: 'Safiur Rahman Mubarakpuri',
    category: 'SEERAH',
    pages: '588 pages',
    summary:
      'Award-winning complete biography of Prophet Muhammad ﷺ covering pre-Islamic Arabia, Makkah persecutions, the Hijrah, Madinah treaties, and the Farewell Pilgrimage.',
    keyTakeaway: 'Authentic chronological reference for every stage of the Prophet’s ﷺ life and character.',
    pdfUrl: 'https://www.kalamullah.com/Books/The%20Sealed%20Nectar.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/sealed-nectar.html',
  },
  {
    id: 'stories-prophets',
    title: 'Stories of the Prophets (Qasas al-Anbiya)',
    author: 'Imam Ibn Kathir',
    category: 'PROPHETS',
    pages: '460 pages',
    summary:
      'Authentic Quranic and Hadith accounts of the Prophets from Adam (AS) to Nuh, Ibrahim, Musa, Dawud, Sulayman, and Isa (AS).',
    keyTakeaway: 'Timeless lessons in patience, Tawhid, and reliance upon Allah SWT through trials.',
    pdfUrl: 'https://www.kalamullah.com/Books/Stories%20Of%20The%20Prophets%20By%20Ibn%20Kathir.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/stories-of-the-prophets.html',
  },
  {
    id: 'hisn-al-muslim',
    title: 'Fortress of the Muslim (Hisn al-Muslim)',
    author: 'Sa’id bin Ali bin Wahf Al-Qahtani',
    category: 'AQEEDAH',
    pages: '270 pages',
    summary:
      'Essential pocket collection of authentic daily supplications and Adhkar from the Quran and Sunnah for morning, evening, Salah, travel, and distress.',
    keyTakeaway: 'Practical daily remembrance routine for youth and elders alike.',
    pdfUrl: 'https://www.kalamullah.com/Books/Fortress%20of%20the%20Muslim.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/fortress-of-the-muslim.html',
  },
  {
    id: 'purification-soul',
    title: 'Purification of the Soul',
    author: 'Compiled from Ibn Rajab, Ibn al-Qayyim & Al-Ghazali',
    category: 'TAZKIYAH',
    pages: '215 pages',
    summary:
      'Classical treatise on sincerity (Ikhlas), guarding the heart against pride and envy, repentance (Tawbah), and cultivating humility in Salah.',
    keyTakeaway: 'Transforms outward acts of worship into deep inner sincerity for Allah SWT alone.',
    pdfUrl: 'https://www.kalamullah.com/Books/Purification%20of%20the%20Soul.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/purification-of-the-soul.html',
  },
  {
    id: 'dont-be-sad',
    title: 'Don’t Be Sad (La Tahzan)',
    author: 'Dr. Aaidh ibn Abdullah al-Qarni',
    category: 'TAZKIYAH',
    pages: '512 pages',
    summary:
      'Uplifting reflections rooted in Quranic verses, Prophetic wisdom, and practical counsel for overcoming anxiety, grief, and hardship.',
    keyTakeaway: 'Contentment with Allah’s decree brings lasting tranquility to the heart.',
    pdfUrl: 'https://www.kalamullah.com/Books/Dont%20Be%20Sad.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/dont-be-sad.html',
  },
  {
    id: 'riyadh-salihin',
    title: 'Riyadh as-Salihin (Gardens of the Righteous)',
    author: 'Imam Yahya ibn Sharaf an-Nawawi',
    category: 'QURAN_HADITH',
    pages: '740 pages',
    summary:
      'Comprehensive topical compilation of authentic Hadiths paired with Quranic verses covering sincerity, patience, truthfulness, and good character.',
    keyTakeaway: 'One of the most widely read family study books across the Muslim world.',
    pdfUrl: 'https://www.kalamullah.com/Books/Riyad-us-Saliheen.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/riyad-us-saliheen.html',
  },
  {
    id: 'quranic-sciences',
    title: 'An Approach to the Quranic Sciences',
    author: 'Mufti Muhammad Taqi Usmani',
    category: 'QURAN_HADITH',
    pages: '560 pages',
    summary:
      'Clear introduction to revelation (Wahy), preservation of the Mushaf, Makki and Madani chapters, and principles of sound Tafsir.',
    keyTakeaway: 'Builds deep appreciation for how the Holy Quran was preserved letter for letter.',
    pdfUrl: 'https://www.kalamullah.com/Books/An%20Approach%20to%20the%20Quranic%20Sciences.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/quran.html',
  },
  {
    id: 'enjoy-your-life',
    title: 'Enjoy Your Life (Prophetic Social Etiquette)',
    author: 'Dr. Muhammad al-Arifi',
    category: 'SEERAH',
    pages: '570 pages',
    summary:
      'Real-life episodes from the Seerah illustrating how Prophet Muhammad ﷺ spoke gently, resolved family disputes, and won hearts with kindness.',
    keyTakeaway: 'Practical Prophetic communication skills for home, youth, and community life.',
    pdfUrl: 'https://www.kalamullah.com/Books/Enjoy%20Your%20Life.pdf',
    kalamullahPageUrl: 'https://www.kalamullah.com/enjoy-your-life.html',
  },
];

export function KalamullahLibraryView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'ALL' | IslamicBook['category']>('ALL');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('nafs_saved_books');
    if (raw) {
      try {
        setSavedIds(JSON.parse(raw));
      } catch {}
    }
  }, []);

  const toggleSaveBook = (id: string) => {
    const next = savedIds.includes(id) ? savedIds.filter((x) => x !== id) : [id, ...savedIds];
    setSavedIds(next);
    localStorage.setItem('nafs_saved_books', JSON.stringify(next));
  };

  const filteredBooks = KALAMULLAH_BOOKS.filter((book) => {
    if (category !== 'ALL' && book.category !== category) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.summary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const directKalamullahSearchUrl = `https://www.google.com/search?q=site:kalamullah.com+${encodeURIComponent(
    searchQuery.trim() || 'islamic books pdf'
  )}`;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
              Kalamullah.com Open Knowledge Library
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">Free Islamic Books & PDFs</h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-xs text-[#c8a265]">
            <BookMarked className="h-3.5 w-3.5" />
            <span>{savedIds.length} Saved</span>
          </span>
        </div>

        <div className="relative mt-3">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9ca3af]" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books by title, author, or topic..."
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] py-2 pl-9 pr-3 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
          />
        </div>

        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'ALL', label: 'All Books' },
              { id: 'SEERAH', label: 'Seerah ﷺ' },
              { id: 'PROPHETS', label: 'Prophets' },
              { id: 'QURAN_HADITH', label: 'Quran & Hadith' },
              { id: 'TAZKIYAH', label: 'Heart & Tazkiyah' },
              { id: 'AQEEDAH', label: 'Daily Duas & Aqeedah' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium ${
                category === cat.id
                  ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {searchQuery.trim() && (
          <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-[11px]">
            <span className="text-[#9ca3af]">Search full Kalamullah.com archive for “{searchQuery.trim()}”</span>
            <a
              href={directKalamullahSearchUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#529984]"
            >
              <span>Search Archive</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>

      {/* Book Cards */}
      <div className="space-y-3">
        {filteredBooks.map((book) => {
          const isSaved = savedIds.includes(book.id);
          const isExpanded = expandedId === book.id;

          return (
            <div key={book.id} className="rounded-xl border border-[#252932] bg-[#161920] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#c8a265]">
                    {book.author} • {book.pages}
                  </span>
                  <h3 className="mt-0.5 font-serif text-base font-bold text-[#f3f0e8]">{book.title}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSaveBook(book.id)}
                  className="shrink-0 rounded-lg border border-[#252932] bg-[#0f1115] p-2 text-[#a7d7c5]"
                  title={isSaved ? 'Remove from reading shelf' : 'Save to reading shelf'}
                >
                  {isSaved ? <BookmarkCheck className="h-4 w-4 text-[#529984]" /> : <Bookmark className="h-4 w-4" />}
                </button>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#d6d3cb]">{book.summary}</p>

              {isExpanded && (
                <div className="mt-2.5 rounded-lg border border-[#3d7a68]/40 bg-[#0f1115] p-3 text-xs text-[#a7d7c5]">
                  <strong>Key Knowledge Takeaway:</strong> {book.keyTakeaway}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#252932] pt-2.5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : book.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9ca3af] hover:text-[#f3f0e8]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#529984]" />
                  <span>{isExpanded ? 'Hide Summary' : 'Key Takeaway'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href={book.kalamullahPageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-[11px] font-medium text-[#d6d3cb]"
                  >
                    <span>Book Page</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={book.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#3d7a68] px-3 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <span>Free PDF</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}