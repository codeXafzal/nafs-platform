'use client';

import React, { useState } from 'react';
import { BookOpen, GraduationCap, ShieldCheck } from 'lucide-react';

interface GuidanceTopic {
  id: string;
  title: string;
  summary: string;
  agreedPractice: string;
  scholarlyDifferences: string;
  sources: string;
}

const WOMENS_GUIDANCE_TOPICS: GuidanceTopic[] = [
  {
    id: 'prayer-menstruation',
    title: 'Salah During Menstruation (Hayd) & Postnatal Bleeding (Nifas)',
    summary:
      'During menstruation and postnatal bleeding, Allah SWT has mercifully exempted women from performing the five daily prayers.',
    agreedPractice:
      'Missed daily prayers during Hayd or Nifas are completely excused and are NOT made up (no Qaza) after purification. Once bleeding stops and Ghusl is performed, regular Salah resumes from that prayer time onward.',
    scholarlyDifferences:
      'If bleeding ceases before the end of a prayer window (for example, shortly before Maghrib), the majority of jurists hold that offering that prayer (and Asr with it according to Maliki, Shafi’i, and Hanbali scholars; or that single prayer according to Hanafi scholars) is required once Ghusl is completed.',
    sources: 'Sahih al-Bukhari 331 • Sahih Muslim 335',
  },
  {
    id: 'ramadan-fasting',
    title: 'Ramadan Fasting & Making Up Missed Days',
    summary:
      'Fasting is not permitted during menstruation or postnatal bleeding, preserving physical well-being and obedience to divine concession.',
    agreedPractice:
      'A woman does not fast during Hayd or Nifas, and makes up (Qaza) the exact number of missed Ramadan days after Ramadan before the next Ramadan arrives.',
    scholarlyDifferences:
      'For pregnant or nursing women who fear harm for themselves or their child, all four Sunni schools permit breaking the fast; Hanafi scholars require making up the fasts (Qaza) only, whereas Shafi’i and Hanbali scholars distinguish between fear for oneself (Qaza only) versus fear solely for the child (Qaza plus Fidyah feeding).',
    sources: 'Surah Al-Baqarah 2:184–185 • Sahih al-Bukhari 1951',
  },
  {
    id: 'quran-dhikr',
    title: 'Reciting Quran, Dhikr & Dua During Menstruation',
    summary:
      'A woman remains in close remembrance of Allah SWT during her cycle through morning/evening Adhkar, Istighfar, Salawat, and personal Dua.',
    agreedPractice:
      'All recognized scholars agree that Dhikr, Dua, listening to Quran recitation, and supplicating with Quranic duas (such as Rabbana atina fid-dunya hasanah) with the intention of Dua are completely permissible.',
    scholarlyDifferences:
      'Regarding reciting Quran verses directly: Hanafi, Shafi’i, and Hanbali jurists hold that reciting Quran aloud without necessity is avoided during major ritual impurity, whereas the Maliki school (and scholars such as Ibn Taymiyyah) permit a menstruating woman to recite Quran without directly touching the physical Arabic Mushaf (using memory, digital screens, or a barrier), especially for teachers and students.',
    sources: 'Al-Muwatta • Al-Mughni • Bidayat al-Mujtahid',
  },
  {
    id: 'purification-istihadah',
    title: 'Purification (Ghusl) & Non-Menstrual Spotting (Istihadah)',
    summary:
      'Distinguishing regular menstrual cycles from prolonged or irregular spotting (Istihadah) ensures clarity and peace of mind in worship.',
    agreedPractice:
      'When regular menstruation ends, a complete ritual bath (Ghusl) with water reaching the entire body restores full ritual purity. Irregular bleeding outside one’s habitual cycle (Istihadah) does not prevent Salah or fasting.',
    scholarlyDifferences:
      'In a state of Istihadah, scholars instruct washing the area and performing a fresh Wudu after the entry of each prayer time, allowing one to offer the obligatory prayer and voluntary prayers within that window.',
    sources: 'Sahih al-Bukhari 228 • Sahih Muslim 333',
  },
];

export function WomensGuidanceView() {
  const [selectedId, setSelectedId] = useState<string>(WOMENS_GUIDANCE_TOPICS[0].id);

  return (
    <div className="space-y-4">
      <div className="glass-reminder rounded-3xl p-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
          <GraduationCap className="h-4 w-4" />
          <span>Sourced Fiqh & Worship Clarity</span>
        </div>
        <h2 className="mt-1 font-serif text-lg font-bold text-[#f3f0e8]">
          Women's Worship Guidance
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#d6d3cb]">
          Grounded in authentic Hadith and classical scholarship—clearly distinguishing agreed practice from recognized differences among the four Sunni schools of jurisprudence.
        </p>
      </div>

      {/* Topic Selector */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {WOMENS_GUIDANCE_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSelectedId(t.id)}
            className={`whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              selectedId === t.id
                ? 'border-[#D6B77A] bg-[#1e2c29] text-[#f3f0e8]'
                : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
            }`}
          >
            {t.title.split('(')[0].trim()}
          </button>
        ))}
      </div>

      {WOMENS_GUIDANCE_TOPICS.filter((t) => t.id === selectedId).map((topic) => (
        <div key={topic.id} className="glass-action rounded-3xl p-4 space-y-3.5 text-xs">
          <div>
            <h3 className="font-serif text-base font-bold text-[#f3f0e8]">{topic.title}</h3>
            <p className="mt-1.5 leading-relaxed text-[#d6d3cb]">{topic.summary}</p>
          </div>

          <div className="rounded-2xl border border-[#529984]/40 bg-[#0f1115] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#529984]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Agreed Prophetic Practice</span>
            </div>
            <p className="leading-relaxed text-[#f3f0e8]">{topic.agreedPractice}</p>
          </div>

          <div className="rounded-2xl border border-[#D6B77A]/35 bg-[#0f1115] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Recognized Scholarly Differences</span>
            </div>
            <p className="leading-relaxed text-[#d6d3cb]">{topic.scholarlyDifferences}</p>
          </div>

          <div className="text-[11px] font-medium text-[#9ca3af]">
            References: {topic.sources}
          </div>
        </div>
      ))}
    </div>
  );
}