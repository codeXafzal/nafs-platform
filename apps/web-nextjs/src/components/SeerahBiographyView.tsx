'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { apiGetHadith } from '@/lib/api-client';

interface BiographyChapter {
  chapterNum: string;
  title: string;
  period: string;
  sourceBook: string;
  narrative: string[];
  reflection: string;
}

const BIOGRAPHY_CHAPTERS: BiographyChapter[] = [
  {
    chapterNum: 'Chapter I',
    title: 'Al-Amin: Birth, Orphanhood & Trustworthy Youth',
    period: '570 – 610 CE • Makkah',
    sourceBook: 'Ar-Raheeq Al-Makhtum (The Sealed Nectar)',
    narrative: [
      'Born in Makkah in the Year of the Elephant into the noble clan of Banu Hashim, Muhammad ﷺ grew up knowing the weight of loss early—his father Abdullah passed away before his birth, and his mother Aminah passed away when he was six.',
      'Raised first by his grandfather Abdul-Muttalib and then his uncle Abu Talib, he worked as a shepherd in the valleys of Makkah, learning patience, watchfulness, and gentleness toward every living creature.',
      'Long before prophethood, the people of Makkah—even those who would later oppose him—entrusted him with their valuables and called him Al-Amin (The Trustworthy) and As-Sadiq (The Truthful).',
    ],
    reflection: 'True character is built in quiet honesty before anyone is watching.',
  },
  {
    chapterNum: 'Chapter II',
    title: 'The Cave of Hira & The Weight of Revelation',
    period: '610 – 613 CE • Jabal an-Noor',
    sourceBook: 'Sahih al-Bukhari & Ar-Raheeq Al-Makhtum',
    narrative: [
      'Distressed by the idolatry and injustice around the Kaaba, Rasoolullah ﷺ would retreat to the Cave of Hira with simple provisions of water and barley to reflect upon the Creator of the heavens and the earth.',
      'In Ramadan, Angel Jibril (AS) came to him with the first verses of Surah Al-Alaq: "Read in the name of your Lord who created." Trembling, he returned home to Khadijah (RA), who comforted him: "By Allah, Allah will never disgrace you. You keep good relations with your kin, help the poor, serve your guests generously, and assist those struck by calamity."',
    ],
    reflection: 'When overwhelmed by responsibility, seek solace in prayer and sincere companionship.',
  },
  {
    chapterNum: 'Chapter III',
    title: 'Steadfastness Through Persecution & Taif',
    period: '614 – 621 CE • Makkah & Taif',
    sourceBook: 'Seerah Ibn Hisham & Ar-Raheeq Al-Makhtum',
    narrative: [
      'For thirteen years in Makkah, the Prophet ﷺ and the early believers endured mockery, social boycott in Shib Abi Talib, and the loss of Khadijah (RA) and Abu Talib in the Year of Sorrow.',
      'Walking over 90 kilometres to Taif seeking support, he was met with stones until his sandals were stained with blood. When the Angel of the Mountains offered to crush the city between two mountains, Rasoolullah ﷺ replied: "Rather, I hope that Allah will bring forth from their descendants people who will worship Allah alone."',
    ],
    reflection: 'Respond to harm with long-sighted mercy rather than immediate anger.',
  },
  {
    chapterNum: 'Chapter IV',
    title: 'The Hijrah & Building Brotherhood in Madinah',
    period: '622 – 628 CE • Al-Madinah Al-Munawwarah',
    sourceBook: 'Zad al-Ma\'ad & Ar-Raheeq Al-Makhtum',
    narrative: [
      'Upon arriving in Madinah, the first actions of Rasoolullah ﷺ were building Masjid an-Nabawi with his own hands alongside his companions, establishing brotherhood (Mu\'akhat) between the Muhajirin and Ansar, and drafting the Charter of Madinah guaranteeing justice and civic peace.',
      'Even as leader of the community, he lived in a modest clay-brick room, slept on a woven palm mat that left marks on his side, and shared whatever little food entered his home.',
    ],
    reflection: 'Leadership in Islam is measured by service, humility, and fairness to neighbors.',
  },
  {
    chapterNum: 'Chapter V',
    title: 'Mercy at Makkah & The Farewell Sermon',
    period: '630 – 632 CE • Makkah & Arafat',
    sourceBook: 'Sahih Muslim & Ar-Raheeq Al-Makhtum',
    narrative: [
      'When Rasoolullah ﷺ entered Makkah peacefully after twenty years of hostility, he lowered his head in humility before Allah and pardoned his former persecutors with the words of Prophet Yusuf (AS): "No blame will there be upon you today."',
      'At Arafat during his Farewell Pilgrimage, he stood before over a hundred thousand companions and declared universal human dignity: "An Arab has no superiority over a non-Arab, nor a non-Arab over an Arab, except by piety and good action."',
    ],
    reflection: 'Hold fast to the Quran, guard your daily Salah, and treat every human being with justice.',
  },
];

interface DailyHabitStudy {
  title: string;
  source: string;
  howHeLived: string;
  dailyPractice: string;
}

const DAILY_LIFE_STUDIES: DailyHabitStudy[] = [
  {
    title: 'His Night Prayer & Rising Before Dawn',
    source: 'Shamail al-Muhammadiyya (Imam at-Tirmidhi)',
    howHeLived:
      'Rasoolullah ﷺ slept early after Isha on his right side with his hand beneath his cheek, remembering Allah. He rose in the last third of the night, used the Miswak, and stood in calm, unhurried prayer—reciting each verse distinctly—until his feet swelled, saying: "Should I not be a grateful servant?"',
    dailyPractice: 'Avoid aimless late-night scrolling after Isha and wake 15 minutes before Fajr for quiet two Rakahs.',
  },
  {
    title: 'How He Spoke & Listened to People',
    source: 'Shamail al-Muhammadiyya & Sahih al-Bukhari',
    howHeLived:
      'He never spoke unnecessarily, never interrupted anyone, and turned his entire body toward whoever addressed him. His words were clear, measured, and free of harshness or sarcasm—so clear that a listener could count every word.',
    dailyPractice: 'Put down your phone when someone speaks to you and give them your undivided presence.',
  },
  {
    title: 'Simplicity in Food & Gratitude at the Table',
    source: 'Zad al-Ma\'ad (Ibn al-Qayyim)',
    howHeLived:
      'Rasoolullah ﷺ never once criticized any food; if he liked it he ate it, and if he disliked it he quietly left it without complaint. He ate with his right hand from what was closest to him, praised Allah sincerely afterward, and shared meals with guests and the poor.',
    dailyPractice: 'Say Bismillah before eating, never complain about a meal, and thank Allah aloud when finished.',
  },
  {
    title: 'Gentleness Inside His Home',
    source: 'Sahih al-Bukhari (Narrated by Aisha RA)',
    howHeLived:
      'When asked what the Prophet ﷺ did inside his house, Aisha (RA) replied: "He used to keep himself busy serving his family—mending his shoes, sewing his garment, and helping with household work—and when the call to prayer was heard, he would go out for Salah."',
    dailyPractice: 'Greet your household with Salam and take care of one chore today without waiting to be asked.',
  },
];

export function SeerahBiographyView() {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [habitIdx, setHabitIdx] = useState(0);
  const [book, setBook] = useState('bukhari');
  const [hadithNum, setHadithNum] = useState(1);
  const [hadith, setHadith] = useState<{ en: string; ar: string } | null>(null);
  const [loadingHadith, setLoadingHadith] = useState(false);

  useEffect(() => {
    const savedChapter = Number(localStorage.getItem('nafs_seerah_chapter') || '0');
    if (savedChapter >= 0 && savedChapter < BIOGRAPHY_CHAPTERS.length) {
      setChapterIdx(savedChapter);
    }
  }, []);

  const changeChapter = (nextIdx: number) => {
    setChapterIdx(nextIdx);
    localStorage.setItem('nafs_seerah_chapter', String(nextIdx));
  };

  useEffect(() => {
    let active = true;
    setLoadingHadith(true);
    apiGetHadith(book, hadithNum)
      .then((res) => {
        if (!active) return;
        setHadith({
          en: res.english?.hadiths?.[0]?.text || 'Narration unavailable.',
          ar: res.arabic?.hadiths?.[0]?.text || '',
        });
      })
      .catch(() => {
        if (active) setHadith({ en: 'Unable to fetch Hadith offline.', ar: '' });
      })
      .finally(() => {
        if (active) setLoadingHadith(false);
      });
    return () => { active = false; };
  }, [book, hadithNum]);

  const chapter = BIOGRAPHY_CHAPTERS[chapterIdx];
  const habit = DAILY_LIFE_STUDIES[habitIdx];

  return (
    <div className="space-y-5">
      {/* SECTION 1: SPECIAL BIOGRAPHY OF RASOOLULLAH SAW */}
      <article className="rounded-xl border border-[#252932] bg-[#161920] p-5">
        <div className="flex items-center justify-between border-b border-[#252932] pb-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Seerah Biography • {chapter.chapterNum} of {BIOGRAPHY_CHAPTERS.length}
            </span>
            <p className="mt-0.5 text-xs text-[#9ca3af]">{chapter.period}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              disabled={chapterIdx === 0}
              onClick={() => changeChapter(chapterIdx - 1)}
              className="rounded-lg border border-[#252932] bg-[#0f1115] p-1.5 text-[#d1d5db] disabled:opacity-30"
              aria-label="Previous chapter"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              disabled={chapterIdx === BIOGRAPHY_CHAPTERS.length - 1}
              onClick={() => changeChapter(chapterIdx + 1)}
              className="rounded-lg border border-[#252932] bg-[#0f1115] p-1.5 text-[#d1d5db] disabled:opacity-30"
              aria-label="Next chapter"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h2 className="mt-3.5 font-serif text-lg font-bold leading-snug text-[#f3f0e8]">
          {chapter.title}
        </h2>
        <p className="mt-1 text-xs italic text-[#9ca3af]">Source: {chapter.sourceBook}</p>

        <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-[#d6d3cb]">
          {chapter.narrative.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        <div className="mt-4 border-l-2 border-[#c8a265] bg-[#0f1115] px-3.5 py-2.5 text-xs leading-relaxed text-[#e5dec9]">
          <strong className="text-[#c8a265]">Lesson for Today:</strong> {chapter.reflection}
        </div>
      </article>

      {/* SECTION 2: HOW NABI SAW LIVED HIS DAILY LIFE */}
      <section className="rounded-xl border border-[#252932] bg-[#161920] p-5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
          Daily Life & Character of Rasoolullah ﷺ
        </span>
        <h3 className="mt-1 font-serif text-base font-bold text-[#f3f0e8]">
          Living by the Prophetic Example
        </h3>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {DAILY_LIFE_STUDIES.map((item, idx) => (
            <button
              key={item.title}
              onClick={() => setHabitIdx(idx)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                habitIdx === idx
                  ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
              }`}
            >
              {item.title.split('&')[0].trim()}
            </button>
          ))}
        </div>

        <div className="mt-4 border-t border-[#252932] pt-3.5">
          <h4 className="font-serif text-sm font-bold text-[#f3f0e8]">{habit.title}</h4>
          <p className="mt-0.5 text-[11px] text-[#9ca3af]">Recorded in {habit.source}</p>
          <p className="mt-2.5 text-sm leading-relaxed text-[#d6d3cb]">{habit.howHeLived}</p>
          <div className="mt-3 rounded-lg border border-[#252932] bg-[#0f1115] p-3 text-xs text-[#a7d7c5]">
            <strong>Practical Sunnah Habit:</strong> {habit.dailyPractice}
          </div>
        </div>
      </section>

      {/* SECTION 3: GRADED HADITH COLLECTIONS */}
      <section className="rounded-xl border border-[#252932] bg-[#161920] p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9ca3af]">
            <BookOpen className="h-3.5 w-3.5 text-[#529984]" /> Classical Hadith Reader
          </span>
          <button
            onClick={() => setHadithNum((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1 text-xs font-medium text-[#d1d5db]"
          >
            <RefreshCw className="h-3 w-3" /> Next #{hadithNum + 1}
          </button>
        </div>

        <select
          value={book}
          onChange={(e) => { setBook(e.target.value); setHadithNum(1); }}
          className="mt-3 w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm text-[#f3f0e8]"
        >
          <option value="bukhari">Sahih al-Bukhari</option>
          <option value="muslim">Sahih Muslim</option>
          <option value="tirmidhi">Jami` at-Tirmidhi</option>
          <option value="abudawud">Sunan Abi Dawud</option>
        </select>

        <div className="mt-3.5">
          {loadingHadith ? (
            <p className="text-xs text-[#9ca3af]">Loading Hadith #{hadithNum}...</p>
          ) : (
            hadith && (
              <div>
                <div className="text-xs font-semibold text-[#c8a265]">Hadith #{hadithNum}</div>
                {hadith.ar && <p className="arabic-script my-2.5 text-lg text-[#f3f0e8]">{hadith.ar}</p>}
                <p className="text-sm leading-relaxed text-[#d6d3cb]">{hadith.en}</p>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
}