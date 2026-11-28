import { getTodayISO, getWaqtWindow, LocationWaqt, MasjidRecord, parseBoardMinutes, PRAYERS, PrayerKey } from './islamic-core';

export type AlarmStage = 'PRE_AZAN_5M' | 'PRE_SALAH_5M' | 'FAJR_WAKEUP';

export interface ActiveAlarmEvent {
  id: string;
  prayerKey: PrayerKey;
  prayerLabel: string;
  stage: AlarmStage;
  title: string;
  body: string;
  targetTime: string;
  isWakeUpLoop: boolean;
}

class NafsAlarmAudioController {
  private ctx: AudioContext | null = null;
  private loopTimer: ReturnType<typeof setInterval> | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {}
  }

  public playSingleChime(isFajrTone: boolean = false): void {
    this.unlock();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = isFajrTone ? [440, 554.37, 659.25, 880] : [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const start = now + idx * 0.24;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(isFajrTone ? 0.18 : 0.11, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(start);
        osc.stop(start + 0.9);
      });
    } catch {}
  }

  public startFajrWakeUpLoop(): void {
    this.stopWakeUpLoop();
    this.playSingleChime(true);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([500, 250, 500, 250, 800]);
    }
    this.loopTimer = setInterval(() => {
      this.playSingleChime(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([500, 250, 500, 250, 800]);
      }
    }, 3200);
  }

  public stopWakeUpLoop(): void {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(0);
    }
  }
}

export const alarmAudio = new NafsAlarmAudioController();

export async function dispatchMobileNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag,
    renotify: true,
    requireInteraction: true,
    vibrate: [400, 200, 400, 200, 600],
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {}

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export function formatMinsTo12h(totalMinutes: number): string {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

export interface NextDualAlarmPreview {
  nextPreAzanText: string;
  nextPreSalahText: string;
}

export function computeNextDualAlarms(
  waqt: LocationWaqt | null,
  masjid: MasjidRecord | null
): NextDualAlarmPreview {
  const now = new Date();
  const curMins = now.getHours() * 60 + now.getMinutes();

  let nextPreAzanText = 'Fajr Pre-Azan (Tomorrow)';
  let nextPreSalahText = 'Fajr Pre-Salah (Tomorrow)';

  for (const p of PRAYERS) {
    const win = getWaqtWindow(waqt, p.key);
    const boardAzan = masjid ? (masjid[p.azanField] as string | undefined) : undefined;
    const azanStr = boardAzan || win.start;
    const azanMins = parseBoardMinutes(azanStr, p.key);

    if (azanMins !== null && azanMins - 5 > curMins) {
      nextPreAzanText = `${p.label} Azan in 5m alert at ${formatMinsTo12h(azanMins - 5)} (Azan ${azanStr})`;
      break;
    }
  }

  for (const p of PRAYERS) {
    const win = getWaqtWindow(waqt, p.key);
    const boardJamaat = masjid?.is_board_verified
      ? (masjid[p.jamaatField] as string | undefined)
      : undefined;
    const salahStr = boardJamaat || win.start;
    const salahMins = parseBoardMinutes(salahStr, p.key);

    if (salahMins !== null && salahMins - 5 > curMins) {
      nextPreSalahText = `${p.label} ${boardJamaat ? "Jama'at" : 'Salah'} in 5m alert at ${formatMinsTo12h(salahMins - 5)} (${salahStr})`;
      break;
    }
  }

  return { nextPreAzanText, nextPreSalahText };
}

export function hasAlarmFiredToday(alarmId: string): boolean {
  if (typeof window === 'undefined') return false;
  const key = `nafs_fired_${getTodayISO()}`;
  const list: string[] = JSON.parse(localStorage.getItem(key) || '[]');
  return list.includes(alarmId);
}

export function markAlarmFiredToday(alarmId: string): void {
  if (typeof window === 'undefined') return;
  const key = `nafs_fired_${getTodayISO()}`;
  const list: string[] = JSON.parse(localStorage.getItem(key) || '[]');
  if (!list.includes(alarmId)) {
    localStorage.setItem(key, JSON.stringify([...list, alarmId]));
  }
}