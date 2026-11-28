'use client';

import React, { useEffect, useState } from 'react';
import { AlarmClock, Bell, BellRing, CheckCircle2, Play, Smartphone, Volume2, X } from 'lucide-react';
import {
  getWaqtWindow,
  LocationWaqt,
  MasjidRecord,
  parseBoardMinutes,
  PRAYERS,
} from '@/lib/islamic-core';
import {
  ActiveAlarmEvent,
  alarmAudio,
  computeNextDualAlarms,
  dispatchMobileNotification,
  hasAlarmFiredToday,
  markAlarmFiredToday,
} from '@/lib/salah-alarm-engine';

interface Props {
  waqt: LocationWaqt | null;
  selectedMasjid: MasjidRecord | null;
  locationLabel: string;
  onNotifyToast: (msg: string) => void;
}

export function SalahAlarmPanel({ waqt, selectedMasjid, locationLabel, onNotifyToast }: Props) {
  const [preAzanEnabled, setPreAzanEnabled] = useState(false);
  const [preSalahEnabled, setPreSalahEnabled] = useState(false);
  const [fajrWakeUpEnabled, setFajrWakeUpEnabled] = useState(true);
  const [permissionState, setPermissionState] = useState<string>('default');
  const [isIosNonStandalone, setIsIosNonStandalone] = useState(false);

  const [testCountdown, setTestCountdown] = useState<{ label: string; secondsLeft: number } | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarmEvent | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const azanSaved = localStorage.getItem('nafs_alarm_pre_azan') === 'true';
    const salahSaved = localStorage.getItem('nafs_alarm_pre_salah') === 'true';
    const fajrSaved = localStorage.getItem('nafs_alarm_fajr_wakeup');

    setPreAzanEnabled(azanSaved);
    setPreSalahEnabled(salahSaved);
    if (fajrSaved !== null) setFajrWakeUpEnabled(fajrSaved === 'true');

    if ('Notification' in window) {
      setPermissionState(Notification.permission);
    } else {
      setPermissionState('unsupported');
    }

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsIosNonStandalone(isIos && !isStandalone);
  }, []);

  const requestMobilePermission = async (): Promise<boolean> => {
    alarmAudio.unlock();
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onNotifyToast('In-app audio alarm armed (system push unsupported in this browser)');
      return false;
    }
    if (Notification.permission === 'granted') {
      setPermissionState('granted');
      return true;
    }
    const res = await Notification.requestPermission();
    setPermissionState(res);
    if (res !== 'granted') {
      onNotifyToast('Allow Notifications in phone browser settings for lock-screen banners');
      return false;
    }
    return true;
  };

  const togglePreAzan = async () => {
    const next = !preAzanEnabled;
    if (next) await requestMobilePermission();
    setPreAzanEnabled(next);
    localStorage.setItem('nafs_alarm_pre_azan', String(next));
    onNotifyToast(next ? '5-min Pre-Azan alerts armed for all 5 Salah' : '5-min Pre-Azan alerts paused');
  };

  const togglePreSalah = async () => {
    const next = !preSalahEnabled;
    if (next) await requestMobilePermission();
    setPreSalahEnabled(next);
    localStorage.setItem('nafs_alarm_pre_salah', String(next));
    onNotifyToast(next ? '5-min Pre-Salah / Jama\'at alerts armed' : '5-min Pre-Salah alerts paused');
  };

  const toggleFajrWakeUp = () => {
    alarmAudio.unlock();
    const next = !fajrWakeUpEnabled;
    setFajrWakeUpEnabled(next);
    localStorage.setItem('nafs_alarm_fajr_wakeup', String(next));
    onNotifyToast(next ? 'Morning Fajr Wake-Up Ringtone enabled' : 'Morning Fajr Wake-Up Ringtone muted');
  };

  const triggerAlarmEvent = async (event: ActiveAlarmEvent) => {
    setActiveAlarm(event);
    if (event.isWakeUpLoop) {
      alarmAudio.startFajrWakeUpLoop();
    } else {
      alarmAudio.playSingleChime(event.prayerKey === 'FAJR');
    }
    await dispatchMobileNotification(event.title, event.body, event.id);
  };

  const dismissActiveAlarm = () => {
    alarmAudio.stopWakeUpLoop();
    setActiveAlarm(null);
  };

  const snoozeActiveAlarm5Min = () => {
    const prev = activeAlarm;
    alarmAudio.stopWakeUpLoop();
    setActiveAlarm(null);
    if (!prev) return;
    onNotifyToast('Snoozed for 5 minutes');
    setTimeout(() => {
      triggerAlarmEvent({
        ...prev,
        id: `${prev.id}_snooze_${Date.now()}`,
        title: `Snooze Complete: ${prev.title}`,
      });
    }, 5 * 60 * 1000);
  };

  useEffect(() => {
    if (!preAzanEnabled && !preSalahEnabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const curMins = now.getHours() * 60 + now.getMinutes();

      for (const p of PRAYERS) {
        const win = getWaqtWindow(waqt, p.key);
        const boardAzan = selectedMasjid ? (selectedMasjid[p.azanField] as string | undefined) : undefined;
        const boardJamaat = selectedMasjid?.is_board_verified
          ? (selectedMasjid[p.jamaatField] as string | undefined)
          : undefined;

        const azanStr = boardAzan || win.start;
        const salahStr = boardJamaat || win.start;

        if (preAzanEnabled) {
          const azanMins = parseBoardMinutes(azanStr, p.key);
          if (azanMins !== null && curMins === azanMins - 5) {
            const alarmId = `pre_azan_${p.key}`;
            if (!hasAlarmFiredToday(alarmId)) {
              markAlarmFiredToday(alarmId);
              triggerAlarmEvent({
                id: alarmId,
                prayerKey: p.key,
                prayerLabel: p.label,
                stage: 'PRE_AZAN_5M',
                title: `${p.label} Azan in 5 Minutes (${azanStr})`,
                body: `Prepare Wudu now • ${locationLabel}`,
                targetTime: azanStr,
                isWakeUpLoop: p.key === 'FAJR' && fajrWakeUpEnabled,
              });
            }
          }
        }

        if (preSalahEnabled) {
          const salahMins = parseBoardMinutes(salahStr, p.key);
          if (salahMins !== null && curMins === salahMins - 5) {
            const alarmId = `pre_salah_${p.key}`;
            if (!hasAlarmFiredToday(alarmId)) {
              markAlarmFiredToday(alarmId);
              triggerAlarmEvent({
                id: alarmId,
                prayerKey: p.key,
                prayerLabel: p.label,
                stage: 'PRE_SALAH_5M',
                title: `${p.label} ${boardJamaat ? "Jama'at" : 'Salah'} in 5 Minutes (${salahStr})`,
                body: `${selectedMasjid?.name || locationLabel} • Stand for Salah & Takbir-e-Ula`,
                targetTime: salahStr,
                isWakeUpLoop: p.key === 'FAJR' && fajrWakeUpEnabled,
              });
            }
          }
        }
      }
    };

    checkSchedule();
    const interval = setInterval(checkSchedule, 10000);
    return () => clearInterval(interval);
  }, [preAzanEnabled, preSalahEnabled, fajrWakeUpEnabled, waqt, selectedMasjid, locationLabel]);

  const startMobileTest = async (mode: 'PRE_AZAN' | 'FAJR_WAKEUP') => {
    await requestMobilePermission();
    const delaySec = mode === 'PRE_AZAN' ? 5 : 10;
    const label = mode === 'PRE_AZAN' ? 'Pre-Azan 5m Test' : 'Morning Fajr Wake-Up Test';
    setTestCountdown({ label, secondsLeft: delaySec });
    onNotifyToast(`${label} firing in ${delaySec}s — you can lock or minimize your phone now`);

    let remaining = delaySec;
    const timer = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setTestCountdown({ label, secondsLeft: remaining });
      } else {
        clearInterval(timer);
        setTestCountdown(null);
        const fajrWin = getWaqtWindow(waqt, 'FAJR');
        const fajrTime = selectedMasjid?.fajr_jamaat || fajrWin.start || '05:30';

        if (mode === 'PRE_AZAN') {
          triggerAlarmEvent({
            id: `test_azan_${Date.now()}`,
            prayerKey: 'DHUHR',
            prayerLabel: 'Zuhr',
            stage: 'PRE_AZAN_5M',
            title: 'Zuhr Azan in 5 Minutes (Test)',
            body: `Time for Wudu • ${locationLabel}`,
            targetTime: '5 mins',
            isWakeUpLoop: false,
          });
        } else {
          triggerAlarmEvent({
            id: `test_fajr_${Date.now()}`,
            prayerKey: 'FAJR',
            prayerLabel: 'Fajr',
            stage: 'FAJR_WAKEUP',
            title: `Fajr Wake-Up: Salah in 5 Minutes (${fajrTime})`,
            body: `As-salatu khayrun minan-nawm • ${selectedMasjid?.name || locationLabel}`,
            targetTime: fajrTime,
            isWakeUpLoop: true,
          });
        }
      }
    }, 1000);
  };

  const previews = computeNextDualAlarms(waqt, selectedMasjid);

  return (
    <>
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f3f0e8]">
              <AlarmClock className="h-4 w-4 text-[#c8a265]" />
              <span>Dual 5-Min Salah & Fajr Wake-Up Alarms</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#9ca3af]">
              Alerts 5 mins before Azan (Wudu) + 5 mins before Salah / Jama'at
            </p>
          </div>

          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
              permissionState === 'granted'
                ? 'border-[#3d7a68] bg-[#1e2c29] text-[#a7d7c5]'
                : 'border-[#c8a265]/40 bg-[#1f1c16] text-[#c8a265]'
            }`}
          >
            {permissionState === 'granted' ? 'Push Ready' : 'Tap Toggle to Arm'}
          </span>
        </div>

        {isIosNonStandalone && (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#c8a265]/40 bg-[#1f1c16] p-2.5 text-[11px] text-[#e5dec9]">
            <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c8a265]" />
            <span>
              On iPhone/iPad, tap <strong>Share → Add to Home Screen</strong> first so Apple enables mobile push notifications.
            </span>
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={togglePreAzan}
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
              preAzanEnabled
                ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
            }`}
          >
            <div>
              <div className="font-semibold">5m Before Azan</div>
              <div className="text-[10px] opacity-80">Wudu reminder</div>
            </div>
            {preAzanEnabled ? <BellRing className="h-4 w-4 text-[#529984]" /> : <Bell className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={togglePreSalah}
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
              preSalahEnabled
                ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
            }`}
          >
            <div>
              <div className="font-semibold">5m Before Salah</div>
              <div className="text-[10px] opacity-80">Jama'at / Takbir</div>
            </div>
            {preSalahEnabled ? <BellRing className="h-4 w-4 text-[#529984]" /> : <Bell className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleFajrWakeUp}
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
              fajrWakeUpEnabled
                ? 'border-[#c8a265] bg-[#1f1c16] text-[#e5dec9]'
                : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
            }`}
          >
            <div>
              <div className="font-semibold">Fajr Wake-Up</div>
              <div className="text-[10px] opacity-80">Looping alarm</div>
            </div>
            <Volume2 className="h-4 w-4 text-[#c8a265]" />
          </button>
        </div>

        <div className="mt-2.5 space-y-1 rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-[11px] text-[#9ca3af]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#d6d3cb]">Next Pre-Azan:</span>
            <span className="truncate text-right text-[#a7d7c5]">{previews.nextPreAzanText}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#d6d3cb]">Next Pre-Salah:</span>
            <span className="truncate text-right text-[#c8a265]">{previews.nextPreSalahText}</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#252932] pt-2.5">
          <span className="text-[11px] font-medium text-[#9ca3af]">
            {testCountdown
              ? `${testCountdown.label} in ${testCountdown.secondsLeft}s...`
              : 'Test notifications on your phone:'}
          </span>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => startMobileTest('PRE_AZAN')}
              disabled={testCountdown !== null}
              className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#0f1115] px-2.5 py-1.5 text-[11px] font-medium text-[#a7d7c5] hover:border-[#529984] disabled:opacity-50"
            >
              <Play className="h-3 w-3" /> Test 5m Pre-Azan (5s)
            </button>

            <button
              type="button"
              onClick={() => startMobileTest('FAJR_WAKEUP')}
              disabled={testCountdown !== null}
              className="inline-flex items-center gap-1 rounded-lg bg-[#3d7a68] px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
            >
              <AlarmClock className="h-3 w-3" /> Test Fajr Wake-Up (10s)
            </button>
          </div>
        </div>
      </div>

      {activeAlarm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#c8a265]/60 bg-[#161920] p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#c8a265] bg-[#1f1c16] text-[#c8a265]">
              <AlarmClock className="h-6 w-6 animate-bounce" />
            </div>

            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
              {activeAlarm.stage === 'FAJR_WAKEUP'
                ? 'Morning Fajr Wake-Up Alarm'
                : activeAlarm.stage === 'PRE_AZAN_5M'
                ? '5-Minute Pre-Azan Wudu Alert'
                : '5-Minute Pre-Salah Jama\'at Alert'}
            </div>

            <h3 className="mt-1.5 font-serif text-xl font-bold text-[#f3f0e8]">{activeAlarm.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#d6d3cb]">{activeAlarm.body}</p>

            {activeAlarm.prayerKey === 'FAJR' && (
              <p className="mt-3 rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs italic text-[#c8a265]">
                “Prayer is better than sleep — As-salatu khayrun minan-nawm”
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={dismissActiveAlarm}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3d7a68] py-3 text-sm font-semibold text-white"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{activeAlarm.prayerKey === 'FAJR' ? "I'm Awake — Going for Fajr" : 'Dismiss Alert'}</span>
              </button>

              <button
                type="button"
                onClick={snoozeActiveAlarm5Min}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#252932] bg-[#0f1115] py-2.5 text-xs font-medium text-[#9ca3af]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Snooze 5 Minutes</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}