'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, BarChart3, CheckCircle2, Flame, Users } from 'lucide-react';
import { getDeviceId, getLast7Days, PRAYERS, SalahLogRecord } from '@/lib/islamic-core';

interface Props {
  weekLogs: Record<string, Record<string, SalahLogRecord>>;
}

export function SalahDashboardView({ weekLogs }: Props) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stats = useMemo(() => {
    const ownerId = mounted ? getDeviceId() : 'server';
    const last7 = getLast7Days();

    const allDaysLogs: Record<string, Record<string, SalahLogRecord>> = { ...weekLogs };
    if (mounted) {
      for (let i = 0; i < 30; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iso = d.toLocaleDateString('en-CA');
        if (!allDaysLogs[iso]) {
          const raw = localStorage.getItem(`nafs_salah_${ownerId}_${iso}`);
          if (raw) {
            try {
              allDaysLogs[iso] = JSON.parse(raw);
            } catch {}
          }
        }
      }
    }

    let jamaatCount = 0;
    let onTimeCount = 0;
    let qazaCount = 0;
    let totalLogged = 0;

    const perPrayer7d: Record<string, number> = {
      FAJR: 0,
      DHUHR: 0,
      ASR: 0,
      MAGHRIB: 0,
      ISHA: 0,
    };

    let moakkedaDone7d = 0;
    const totalMoakkedaPossible7d = 7 * 12;

    last7.forEach((day) => {
      const dayMap = allDaysLogs[day.iso] || {};
      PRAYERS.forEach((p) => {
        const entry = dayMap[p.key];
        if (entry) {
          totalLogged += 1;
          if (entry.status === 'JAMAAT') {
            jamaatCount += 1;
            perPrayer7d[p.key] += 1;
          } else if (entry.status === 'ONTIME') {
            onTimeCount += 1;
            perPrayer7d[p.key] += 1;
          } else if (entry.status === 'QAZA') {
            qazaCount += 1;
          }

          const units = entry.completed_units || [];
          p.rakahUnits.forEach((u) => {
            if (u.category === 'MOAKKEDA' && units.includes(u.id)) {
              moakkedaDone7d += u.rakahs;
            }
          });
        }
      });
    });

    let streakDays = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toLocaleDateString('en-CA');
      const dayMap = allDaysLogs[iso] || {};
      const fiveDone = PRAYERS.every(
        (p) => dayMap[p.key]?.status === 'JAMAAT' || dayMap[p.key]?.status === 'ONTIME'
      );
      if (fiveDone) {
        streakDays += 1;
      } else if (i > 0) {
        break;
      }
    }

    const totalPossible7d = 35;
    const onTimeOrJamaatTotal = jamaatCount + onTimeCount;
    const completionPct = Math.round((onTimeOrJamaatTotal / totalPossible7d) * 100);
    const jamaatSharePct = onTimeOrJamaatTotal > 0 ? Math.round((jamaatCount / onTimeOrJamaatTotal) * 100) : 0;
    const moakkedaPct = Math.round((moakkedaDone7d / totalMoakkedaPossible7d) * 100);

    return {
      streakDays,
      jamaatCount,
      onTimeCount,
      qazaCount,
      totalLogged,
      completionPct,
      jamaatSharePct,
      moakkedaDone7d,
      moakkedaPct,
      perPrayer7d,
    };
  }, [weekLogs, mounted]);

  return (
    <div className="rounded-xl border border-[#252932] bg-[#161920] p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#529984]">
            7-Day Muhasabah Analytics
          </span>
          <h3 className="font-serif text-base font-bold text-[#f3f0e8]">Salah Consistency Dashboard</h3>
        </div>
        <BarChart3 className="h-4 w-4 text-[#c8a265]" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#252932] bg-[#0f1115] p-3">
          <div className="flex items-center gap-1 text-[10px] text-[#9ca3af]">
            <Flame className="h-3.5 w-3.5 text-[#c8a265]" />
            <span>5/5 Streak</span>
          </div>
          <div className="mt-1 font-serif text-lg font-bold text-[#f3f0e8] tabular-nums">
            {stats.streakDays} {stats.streakDays === 1 ? 'Day' : 'Days'}
          </div>
        </div>

        <div className="rounded-xl border border-[#252932] bg-[#0f1115] p-3">
          <div className="flex items-center gap-1 text-[10px] text-[#9ca3af]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#529984]" />
            <span>7-Day Rate</span>
          </div>
          <div className="mt-1 font-serif text-lg font-bold text-[#a7d7c5] tabular-nums">
            {stats.completionPct}%
          </div>
        </div>

        <div className="rounded-xl border border-[#252932] bg-[#0f1115] p-3">
          <div className="flex items-center gap-1 text-[10px] text-[#9ca3af]">
            <Users className="h-3.5 w-3.5 text-[#529984]" />
            <span>In Jama'at</span>
          </div>
          <div className="mt-1 font-serif text-lg font-bold text-[#f3f0e8] tabular-nums">
            {stats.jamaatSharePct}%
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#252932] bg-[#0f1115] p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-medium text-[#d6d3cb]">Prayer Quality Breakdown (Last 7 Days)</span>
          <span className="text-[#9ca3af] tabular-nums">{stats.totalLogged}/35 logged</span>
        </div>

        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#1f242e]">
          <div
            style={{ width: `${(stats.jamaatCount / 35) * 100}%` }}
            className="bg-[#3d7a68] transition-all"
            title={`Jama'at: ${stats.jamaatCount}`}
          />
          <div
            style={{ width: `${(stats.onTimeCount / 35) * 100}%` }}
            className="bg-[#78b8a4] transition-all"
            title={`On Time: ${stats.onTimeCount}`}
          />
          <div
            style={{ width: `${(stats.qazaCount / 35) * 100}%` }}
            className="bg-[#c8a265] transition-all"
            title={`Qaza: ${stats.qazaCount}`}
          />
        </div>

        <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-[#9ca3af]">
          <span>● Jama'at: <strong className="text-[#f3f0e8]">{stats.jamaatCount}</strong></span>
          <span>✓ On Time: <strong className="text-[#a7d7c5]">{stats.onTimeCount}</strong></span>
          <span>◐ Qaza: <strong className="text-[#c8a265]">{stats.qazaCount}</strong></span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-[#9ca3af]">5 Daily Prayers Consistency (7 Days)</div>
        {PRAYERS.map((p) => {
          const count = stats.perPrayer7d[p.key] || 0;
          const pct = Math.round((count / 7) * 100);
          return (
            <div key={p.key} className="flex items-center gap-2.5 text-xs">
              <span className="w-16 font-medium text-[#d6d3cb]">{p.label}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0f1115]">
                <div
                  style={{ width: `${pct}%` }}
                  className="h-full rounded-full bg-[#529984] transition-all"
                />
              </div>
              <span className="w-10 text-right text-[11px] text-[#9ca3af] tabular-nums">{count}/7</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[#c8a265]/40 bg-[#1f1c16] px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#e5dec9]">
          <Award className="h-4 w-4 text-[#c8a265]" />
          <span>Sunnat-e-Moakkeda Rakahs (7d)</span>
        </span>
        <span className="font-bold text-[#c8a265] tabular-nums">
          {stats.moakkedaDone7d} / 84 ({stats.moakkedaPct}%)
        </span>
      </div>
    </div>
  );
}