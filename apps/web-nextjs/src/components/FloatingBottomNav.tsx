'use client';

import React from 'react';
import { BookOpen, Home, Landmark, MoreHorizontal } from 'lucide-react';

export type PrimaryNavPosition = 'home' | 'salah' | 'nafs' | 'quran' | 'more';

interface Props {
  activePosition: PrimaryNavPosition;
  onSelectHome: () => void;
  onSelectSalah: () => void;
  onSelectNafsCentre: () => void;
  onSelectQuran: () => void;
  onSelectMore: () => void;
}

export function FloatingBottomNav({
  activePosition,
  onSelectHome,
  onSelectSalah,
  onSelectNafsCentre,
  onSelectQuran,
  onSelectMore,
}: Props) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-3 left-0 right-0 z-40 px-4 pointer-events-none"
    >
      <div className="glass-nav pointer-events-auto mx-auto grid max-w-lg grid-cols-5 items-center rounded-3xl border px-2 py-2 shadow-2xl">
        {/* 1. HOME */}
        <button
          type="button"
          onClick={onSelectHome}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition ${
            activePosition === 'home' ? 'text-[#D6B77A] font-semibold' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </button>

        {/* 2. SALAH */}
        <button
          type="button"
          onClick={onSelectSalah}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition ${
            activePosition === 'salah' ? 'text-[#D6B77A] font-semibold' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          <Landmark className="h-4 w-4" />
          <span>Salah</span>
        </button>

        {/* 3. NAFS — FLOATING CENTRE GATEWAY */}
        <div className="flex flex-col items-center justify-center -mt-6">
          <button
            type="button"
            onClick={onSelectNafsCentre}
            aria-label="Open Nafs Experience Gateway"
            className={`glass-nafs-orb flex h-14 w-14 flex-col items-center justify-center rounded-full transition-transform duration-200 active:scale-95 ${
              activePosition === 'nafs' ? 'ring-2 ring-[#D6B77A] ring-offset-2 ring-offset-[#0A1914]' : ''
            }`}
          >
            <span className="arabic-ui text-base font-bold leading-none text-[#D6B77A]">نفس</span>
            <span className="mt-0.5 text-[9px] font-bold tracking-widest text-[#FFFFFF]">NAFS</span>
          </button>
        </div>

        {/* 4. QURAN */}
        <button
          type="button"
          onClick={onSelectQuran}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition ${
            activePosition === 'quran' ? 'text-[#D6B77A] font-semibold' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Quran</span>
        </button>

        {/* 5. MORE */}
        <button
          type="button"
          onClick={onSelectMore}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition ${
            activePosition === 'more' ? 'text-[#D6B77A] font-semibold' : 'text-[#9ca3af] hover:text-[#f3f0e8]'
          }`}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}