'use client';

import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Moon, Sparkles } from 'lucide-react';

interface DayCell {
  date: Date;
  gregorianDay: number;
  hijriDay: number;
  hijriMonth: string;
  hijriYear: string;
  isToday: boolean;
  isWhiteFast: boolean;
  isMonThuFast: boolean;
  specialEvent?: string;
}

function getHijriParts(d: Date): { day: number; month: string; year: string } {
  try {
    const parts = new Intl.DateTimeFormat('en-TN-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatToParts(d);
    const dayStr = parts.find((p) => p.type === 'day')?.value || '1';
    const month = parts.find((p) => p.type === 'month')?.value || '';
    const year = parts.find((p) => p.type === 'year')?.value || '1448';
    return { day: parseInt(dayStr, 10) || 1, month, year };
  } catch {
    return { day: 1, month: 'Hijri', year: '1448' };
  }
}

function detectIslamicEvent(hijriDay: number, hijriMonth: string): string | undefined {
  const m = hijriMonth.toLowerCase();
  if (m.includes('muharram') && hijriDay === 10) return 'Day of Ashura (10 Muharram — Sunnah Fast)';
  if (m.includes('ramadan') && hijriDay === 1) return 'First Day of Ramadan';
  if (m.includes('ramadan') && hijriDay >= 21 && hijriDay % 2 === 1) return 'Odd Night of Last 10 Days (Seek Laylatul Qadr)';
  if (m.includes('shawwal') && hijriDay === 1) return 'Eid al-Fitr (1 Shawwal)';
  if (m.includes('hijjah') && hijriDay === 9) return 'Day of Arafah (9 Dhul Hijjah — Highly Recommended Fast)';
  if (m.includes('hijjah') && hijriDay === 10) return 'Eid al-Adha (10 Dhul Hijjah)';
  return undefined;
}

export function HijriCalendarView() {
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedCell, setSelectedCell] = useState<DayCell | null>(null);

  const monthData = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayIso = new Date().toLocaleDateString('en-CA');

    const cells: (DayCell | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);

    const monthNames = new Set<string>();
    let hijriYearLabel = '';

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const d = new Date(year, month, dayNum);
      const h = getHijriParts(d);
      monthNames.add(h.month);
      hijriYearLabel = h.year;

      const weekday = d.getDay();
      const isWhiteFast = h.day === 13 || h.day === 14 || h.day === 15;
      const isMonThuFast = weekday === 1 || weekday === 4;
      const specialEvent = detectIslamicEvent(h.day, h.month);

      cells.push({
        date: d,
        gregorianDay: dayNum,
        hijriDay: h.day,
        hijriMonth: h.month,
        hijriYear: h.year,
        isToday: d.toLocaleDateString('en-CA') === todayIso,
        isWhiteFast,
        isMonThuFast,
        specialEvent,
      });
    }

    return {
      gregorianHeader: cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      hijriHeader: `${Array.from(monthNames).join(' / ')} ${hijriYearLabel} AH`,
      cells,
    };
  }, [cursor]);

  const shiftMonth = (delta: number) => {
    setSelectedCell(null);
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
              Dual Islamic & Gregorian Calendar
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">{monthData.gregorianHeader}</h2>
            <p className="text-xs font-medium text-[#c8a265]">{monthData.hijriHeader}</p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="rounded-lg border border-[#252932] bg-[#0f1115] p-2 text-[#d6d3cb]"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursor(new Date())}
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-xs font-medium text-[#a7d7c5]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="rounded-lg border border-[#252932] bg-[#0f1115] p-2 text-[#d6d3cb]"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-3 border-t border-[#252932] pt-2.5 text-[10px] text-[#9ca3af]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#c8a265]" /> Ayyam al-Beed (13–15th Fast)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#529984]" /> Mon/Thu Sunnah Fast
          </span>
        </div>

        <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-[#9ca3af]">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => (
            <div key={w} className="py-1">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {monthData.cells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} className="h-12" />;
            const isSelected = selectedCell?.gregorianDay === cell.gregorianDay;
            return (
              <button
                key={cell.gregorianDay}
                type="button"
                onClick={() => setSelectedCell(cell)}
                className={`flex h-12 flex-col items-center justify-between rounded-lg border p-1 transition ${
                  cell.isToday
                    ? 'border-[#529984] bg-[#1e2c29]'
                    : isSelected
                    ? 'border-[#c8a265] bg-[#1f1c16]'
                    : 'border-[#252932] bg-[#0f1115] hover:border-[#3d7a68]'
                }`}
              >
                <span className="text-xs font-bold text-[#f3f0e8] tabular-nums">{cell.gregorianDay}</span>
                <div className="flex items-center gap-0.5">
                  <span className="text-[10px] font-medium text-[#c8a265] tabular-nums">{cell.hijriDay}</span>
                  {cell.isWhiteFast && <span className="h-1.5 w-1.5 rounded-full bg-[#c8a265]" />}
                  {!cell.isWhiteFast && cell.isMonThuFast && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#529984]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedCell && (
        <div className="rounded-xl border border-[#252932] bg-[#161920] p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-serif text-sm font-bold text-[#f3f0e8]">
              <CalendarIcon className="h-4 w-4 text-[#529984]" />
              <span>
                {selectedCell.date.toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#c8a265]">
              <Moon className="h-3.5 w-3.5" />
              {selectedCell.hijriDay} {selectedCell.hijriMonth} {selectedCell.hijriYear} AH
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5 text-[#d6d3cb]">
            {selectedCell.specialEvent && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#c8a265]/50 bg-[#1f1c16] px-3 py-2 font-semibold text-[#e5dec9]">
                <Sparkles className="h-3.5 w-3.5 text-[#c8a265]" />
                <span>{selectedCell.specialEvent}</span>
              </div>
            )}
            {selectedCell.isWhiteFast && (
              <p className="text-[#a7d7c5]">
                • <strong>Ayyam al-Beed:</strong> One of the three bright-moon days (13th, 14th, 15th) recommended for voluntary fasting.
              </p>
            )}
            {selectedCell.isMonThuFast && (
              <p className="text-[#a7d7c5]">
                • <strong>Sunnah Voluntary Fast:</strong> Prophet Muhammad ﷺ regularly fasted on Mondays and Thursdays.
              </p>
            )}
            {!selectedCell.specialEvent && !selectedCell.isWhiteFast && !selectedCell.isMonThuFast && (
              <p className="text-[#9ca3af]">Standard day — maintain the 5 daily prayers, Quran recitation, and Dhikr.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}