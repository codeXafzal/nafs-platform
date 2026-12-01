'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, Check, Plus, Sparkles } from 'lucide-react';
import { getTodayISO } from '@/lib/islamic-core';

interface WorshipIntention {
  id: string;
  label: string;
  category: string;
}

const DEFAULT_INTENTIONS: WorshipIntention[] = [
  { id: 'five-salah', label: 'Offer all 5 daily Salah with presence of heart (Khushoo)', category: 'Salah' },
  { id: 'quran-portion', label: 'Read and reflect upon a portion of the Holy Quran', category: 'Quran' },
  { id: 'morning-adhkar', label: 'Recite Morning & Evening Adhkar for protection', category: 'Dhikr' },
  { id: 'salawat', label: 'Send Salawat upon Prophet Muhammad ﷺ', category: 'Sunnah' },
  { id: 'kindness-sadaqah', label: 'Perform an act of kindness or quiet Sadaqah today', category: 'Character' },
];

export function WorshipPlannerView() {
  const todayIso = getTodayISO();
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [customItems, setCustomItems] = useState<WorshipIntention[]>([]);
  const [newText, setNewText] = useState('');

  useEffect(() => {
    const savedDone = localStorage.getItem(`nafs_planner_done_${todayIso}`);
    if (savedDone) {
      try {
        setCompletedIds(JSON.parse(savedDone));
      } catch {}
    }
    const savedCustom = localStorage.getItem('nafs_planner_custom');
    if (savedCustom) {
      try {
        setCustomItems(JSON.parse(savedCustom));
      } catch {}
    }
  }, [todayIso]);

  const toggleItem = (id: string) => {
    const next = completedIds.includes(id)
      ? completedIds.filter((x) => x !== id)
      : [...completedIds, id];
    setCompletedIds(next);
    localStorage.setItem(`nafs_planner_done_${todayIso}`, JSON.stringify(next));
  };

  const handleAddIntention = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const item: WorshipIntention = {
      id: `custom-${Date.now()}`,
      label: newText.trim(),
      category: 'Personal',
    };
    const next = [...customItems, item];
    setCustomItems(next);
    localStorage.setItem('nafs_planner_custom', JSON.stringify(next));
    setNewText('');
  };

  const allItems = [...DEFAULT_INTENTIONS, ...customItems];

  return (
    <div className="space-y-4">
      <div className="glass-reminder rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
            <Calendar className="h-4 w-4" />
            <span>Personal Worship Planner</span>
          </span>
          <span className="text-xs font-semibold text-[#a7d7c5] tabular-nums">
            {completedIds.length} of {allItems.length} fulfilled
          </span>
        </div>
        <h2 className="mt-1 font-serif text-lg font-bold text-[#f3f0e8]">
          Sincere Daily Intentions ({todayIso})
        </h2>
        <p className="mt-1 text-xs text-[#d6d3cb]">
          The most beloved deeds to Allah are those done consistently, even if small. <em>(Sahih al-Bukhari 6464)</em>
        </p>
      </div>

      <div className="glass-action divide-y divide-[#252932] rounded-3xl">
        {allItems.map((item) => {
          const done = completedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition ${
                  done
                    ? 'border-[#529984] bg-[#3d7a68] text-white'
                    : 'border-[#252932] bg-[#0f1115]'
                }`}
              >
                {done && <Check className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className={`text-xs font-medium ${done ? 'line-through text-[#9ca3af]' : 'text-[#f3f0e8]'}`}>
                  {item.label}
                </div>
                <div className="text-[10px] text-[#D6B77A]">{item.category}</div>
              </div>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAddIntention} className="flex gap-2">
        <input
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add a personal worship intention for today..."
          className="glass-action flex-1 rounded-2xl px-3.5 py-2.5 text-xs text-[#f3f0e8] focus:border-[#D6B77A] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-2xl bg-[#3d7a68] px-4 py-2.5 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>
    </div>
  );
}