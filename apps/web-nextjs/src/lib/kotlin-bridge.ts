// Bridge to compiled Kotlin Multiplatform ES Module (/kotlin/nafs-kotlin-core.mjs)
// Executes Indian 12h/24h LED board time normalization & Jama'at scheduler rules.

interface NafsKotlinExports {
  parseIndianBoardMinutes: (timeStr: string, prayerKey: string) => number;
  computeNextJamaatIndex: (
    currentMinutesOfDay: number,
    fajrJamaat: string,
    zuhrJamaat: string,
    asrJamaat: string,
    maghribJamaat: string,
    ishaJamaat: string
  ) => number;
  formatMinutesFromMidnight: (totalMinutes: number) => string;
}

let kotlinExports: NafsKotlinExports | null = null;
let kotlinInitAttempted = false;

export async function initKotlinCore(): Promise<boolean> {
  if (kotlinExports) return true;
  if (kotlinInitAttempted || typeof window === 'undefined') return false;
  kotlinInitAttempted = true;

  try {
    const kotlinUrl = '/kotlin/nafs-kotlin-core.mjs';
    const mod = await import(/* webpackIgnore: true */ kotlinUrl);
    kotlinExports = mod as unknown as NafsKotlinExports;
    return true;
  } catch {
    return false;
  }
}

export function isKotlinCoreLoaded(): boolean {
  return kotlinExports !== null;
}

export function kotlinParseBoardMinutes(timeStr: string | undefined, prayerKey: string): number | null {
  if (!timeStr) return null;
  if (kotlinExports) {
    const res = kotlinExports.parseIndianBoardMinutes(timeStr, prayerKey);
    return res >= 0 ? res : null;
  }
  const m = timeStr.match(/(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (prayerKey !== 'FAJR' && h < 12) h += 12;
  return h * 60 + min;
}

export function kotlinFormatMinutes(totalMinutes: number): string {
  if (kotlinExports) {
    return kotlinExports.formatMinutesFromMidnight(Math.round(totalMinutes));
  }
  const norm = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const m = String(norm % 60).padStart(2, '0');
  return `${h}:${m}`;
}