'use client';

import React, { useState } from 'react';
import { ExternalLink, Play, Search, Tv } from 'lucide-react';

interface ScholarPlaylist {
  id: string;
  title: string;
  scholar: string;
  topic: 'SEERAH' | 'QURAN' | 'PROPHETS' | 'FIQH' | 'MOTIVATION';
  description: string;
  embedUrl: string;
  youtubeUrl: string;
}

const SCHOLAR_PLAYLISTS: ScholarPlaylist[] = [
  {
    id: 'yasir-seerah',
    title: 'Complete Seerah of Prophet Muhammad ﷺ',
    scholar: 'Dr. Yasir Qadhi',
    topic: 'SEERAH',
    description: 'In-depth chronological series exploring every year of the Prophet’s ﷺ life in Makkah and Madinah.',
    embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=PLAEA99D24CA2F9A8F',
    youtubeUrl: 'https://www.youtube.com/playlist?list=PLAEA99D24CA2F9A8F',
  },
  {
    id: 'menk-prophets',
    title: 'Stories of the Prophets Series',
    scholar: 'Mufti Ismail Menk',
    topic: 'PROPHETS',
    description: 'Accessible, family-friendly series covering the lives and lessons of the Messengers of Allah.',
    embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=PL9821CA747E7E0674',
    youtubeUrl: 'https://www.youtube.com/playlist?list=PL9821CA747E7E0674',
  },
  {
    id: 'nak-amazed',
    title: 'Amazed by the Quran — Linguistic Reflections',
    scholar: 'Nouman Ali Khan',
    topic: 'QURAN',
    description: 'Short, engaging reflections revealing the precision and beauty of Quranic Arabic.',
    embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=PLf-7422284304538B',
    youtubeUrl: 'https://www.youtube.com/playlist?list=PLf-7422284304538B',
  },
  {
    id: 'israr-bayan',
    title: 'Bayan-ul-Quran & Purpose of Creation',
    scholar: 'Dr. Israr Ahmad',
    topic: 'QURAN',
    description: 'Deep thematic study of the Quran’s message, human responsibility, and spiritual awakening.',
    embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=PL74A2B55806E6D2F7',
    youtubeUrl: 'https://www.youtube.com/playlist?list=PL74A2B55806E6D2F7',
  },
  {
    id: 'assim-salah',
    title: 'How to Pray Salah According to the Sunnah',
    scholar: 'Sheikh Assim Al-Hakeem',
    topic: 'FIQH',
    description: 'Step-by-step practical guide to Wudu, Khushoo, and performing Salah with clarity.',
    embedUrl: 'https://www.youtube-nocookie.com/embed/videoseries?list=PLme2226384B8D4F6C',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Sheikh+Assim+Al+Hakeem+how+to+pray+salah',
  },
];

function extractYoutubeEmbed(input: string): string | null {
  const trimmed = input.trim();
  const listMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${listMatch[1]}`;
  }
  const vidMatch = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  if (vidMatch) {
    return `https://www.youtube-nocookie.com/embed/${vidMatch[1]}`;
  }
  return null;
}

export function ScholarVideosView() {
  const [selectedPlaylist, setSelectedPlaylist] = useState<ScholarPlaylist>(SCHOLAR_PLAYLISTS[0]);
  const [customEmbedUrl, setCustomEmbedUrl] = useState<string | null>(null);
  const [topicFilter, setTopicFilter] = useState<'ALL' | ScholarPlaylist['topic']>('ALL');
  const [searchInput, setSearchInput] = useState('');

  const visiblePlaylists = SCHOLAR_PLAYLISTS.filter(
    (p) => topicFilter === 'ALL' || p.topic === topicFilter
  );

  const handleTopicSearchOrLink = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;

    const embed = extractYoutubeEmbed(q);
    if (embed) {
      setCustomEmbedUrl(embed);
      return;
    }

    const localMatch = SCHOLAR_PLAYLISTS.find(
      (p) =>
        p.title.toLowerCase().includes(q.toLowerCase()) ||
        p.scholar.toLowerCase().includes(q.toLowerCase()) ||
        p.description.toLowerCase().includes(q.toLowerCase())
    );
    if (localMatch) {
      setCustomEmbedUrl(null);
      setSelectedPlaylist(localMatch);
    } else {
      window.open(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(q + ' islamic lecture')}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const activeEmbed = customEmbedUrl || selectedPlaylist.embedUrl;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Distraction-Free Islamic Lectures
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">Scholar Playlists & Topic Search</h2>
          </div>
          <Tv className="h-5 w-5 text-[#529984]" />
        </div>

        {/* Search Topics or Paste Any YouTube Video/Playlist Link */}
        <form onSubmit={handleTopicSearchOrLink} className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9ca3af]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Islamic topic or paste YouTube link..."
              className="w-full rounded-lg border border-[#252932] bg-[#0f1115] py-2 pl-9 pr-3 text-xs text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#3d7a68] px-3.5 py-2 text-xs font-semibold text-white"
          >
            Search
          </button>
        </form>

        {/* Embedded Privacy-Enhanced Player */}
        <div className="mt-3.5 overflow-hidden rounded-xl border border-[#252932] bg-black">
          <div className="aspect-video w-full">
            <iframe
              src={activeEmbed}
              title={selectedPlaylist.title}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="flex items-center justify-between bg-[#0f1115] px-3 py-2 text-xs">
            <div className="min-w-0">
              <div className="truncate font-semibold text-[#f3f0e8]">
                {customEmbedUrl ? 'Custom Lecture / Playlist' : selectedPlaylist.title}
              </div>
              <div className="text-[11px] text-[#c8a265]">
                {customEmbedUrl ? 'Playing via privacy-enhanced embed' : selectedPlaylist.scholar}
              </div>
            </div>
            <a
              href={selectedPlaylist.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1 rounded border border-[#252932] bg-[#161920] px-2.5 py-1 text-[11px] text-[#a7d7c5]"
            >
              <span>YouTube</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Topic Filter Pills */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'ALL', label: 'All Scholars' },
              { id: 'SEERAH', label: 'Seerah ﷺ' },
              { id: 'QURAN', label: 'Quran & Tafsir' },
              { id: 'PROPHETS', label: 'Prophets' },
              { id: 'FIQH', label: 'Salah & Fiqh' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopicFilter(t.id)}
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium ${
                topicFilter === t.id
                  ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                  : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Curated Scholar Playlists List */}
      <div className="space-y-2.5">
        {visiblePlaylists.map((pl) => {
          const isActive = !customEmbedUrl && selectedPlaylist.id === pl.id;
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                setCustomEmbedUrl(null);
                setSelectedPlaylist(pl);
              }}
              className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                isActive
                  ? 'border-[#529984] bg-[#1e2c29]/70'
                  : 'border-[#252932] bg-[#161920] hover:border-[#3d7a68]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#c8a265]">{pl.scholar}</div>
                <div className="mt-0.5 font-serif text-sm font-bold text-[#f3f0e8]">{pl.title}</div>
                <p className="mt-1 text-xs text-[#9ca3af]">{pl.description}</p>
              </div>
              <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#3d7a68] px-2.5 py-1.5 text-[11px] font-semibold text-white">
                <Play className="h-3 w-3" /> Watch
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}