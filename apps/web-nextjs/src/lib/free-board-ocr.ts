import { MasjidRecord } from './islamic-core';

export function normalizeAnyBoardTime(raw: string | undefined, prayer: 'FAJR' | 'DHUHR' | 'ASR' | 'MAGHRIB' | 'ISHA' | 'JUMA'): string {
  if (!raw) return '';
  const cleaned = raw.trim().replace(/[.\-]/g, ':');
  const m = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (!m) return raw.trim();

  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (isNaN(h) || isNaN(min) || h > 23 || min > 59) return raw.trim();

  if (prayer !== 'FAJR' && h >= 1 && h <= 11) {
    h += 12;
  }
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function normalizeBoardTime(rawH: string, rawM: string, prayer: 'FAJR' | 'DHUHR' | 'ASR' | 'MAGHRIB' | 'ISHA' | 'JUMA'): string | null {
  let h = parseInt(rawH, 10);
  const m = parseInt(rawM, 10);
  if (isNaN(h) || isNaN(m) || h > 23 || m > 59) return null;

  if (prayer === 'FAJR') {
    if (h < 3 || h > 7) return null;
  } else {
    if (h >= 1 && h <= 11) h += 12;
    if (prayer === 'DHUHR' || prayer === 'JUMA') {
      if (h < 12 || h > 15) return null;
    } else if (prayer === 'ASR') {
      if (h < 15 || h > 18) return null;
    } else if (prayer === 'MAGHRIB') {
      if (h < 17 || h > 20) return null;
    } else if (prayer === 'ISHA') {
      if (h < 19 || h > 23) return null;
    }
  }

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseIndianMasjidText(rawText: string): Partial<MasjidRecord> {
  const result: Partial<MasjidRecord> = {};
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Detect Masjid Name
  const nameLine = lines.find((l) => /\b(masjid|mosque|jamia|markaz|idgah|madarsa)\b/i.test(l));
  if (nameLine) {
    const cleanedName = nameLine
      .replace(/[^a-zA-Z0-9\s\-'.]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanedName.length >= 4) {
      result.name = cleanedName;
    }
  }

  const extractTimePair = (line: string): [string, string] | null => {
    const m = line.match(/\b([0-2]?\d)\s*[:.\-]\s*([0-5]\d)\b/) || line.match(/\b([1-9]|1[0-2])\s+([0-5]\d)\b/);
    return m ? [m[1], m[2]] : null;
  };

  // 2. Match explicit prayer labels on each line
  for (const line of lines) {
    const upper = line.toUpperCase();
    const pair = extractTimePair(upper);
    if (!pair) continue;

    if (/\bAZAN\b/.test(upper)) {
      const fAzan = normalizeBoardTime(pair[0], pair[1], 'FAJR');
      if (fAzan && !result.fajr_azan) result.fajr_azan = fAzan;
      continue;
    }

    if (/\b(FAJR|FAJAR)\b/.test(upper)) {
      const t = normalizeBoardTime(pair[0], pair[1], 'FAJR');
      if (t && !result.fajr_jamaat) result.fajr_jamaat = t;
    } else if (/\b(ZUHAR|ZUHR|DHUHR|ZOHAR)\b/.test(upper)) {
      const t = normalizeBoardTime(pair[0], pair[1], 'DHUHR');
      if (t && !result.zuhr_jamaat) result.zuhr_jamaat = t;
    } else if (/\b(ASR|ASAR)\b/.test(upper)) {
      const t = normalizeBoardTime(pair[0], pair[1], 'ASR');
      if (t && !result.asr_jamaat) result.asr_jamaat = t;
    } else if (/\b(MAGHRIB|MAGRIB)\b/.test(upper)) {
      const t = normalizeBoardTime(pair[0], pair[1], 'MAGHRIB');
      if (t && !result.maghrib_jamaat) result.maghrib_jamaat = t;
    } else if (/\b(ISHA|ESHA)\b/.test(upper) && !/\b(START|END)\b/.test(upper)) {
      const t = normalizeBoardTime(pair[0], pair[1], 'ISHA');
      if (t && !result.isha_jamaat) result.isha_jamaat = t;
    } else if (/\b(JUMA|JUMUAH|JUMMA)\b/.test(upper)) {
      const t = normalizeBoardTime(pair[0], pair[1], 'JUMA');
      if (t && !result.juma_jamaat) result.juma_jamaat = t;
    }
  }

  // 3. Column-separated LED fallback: collect all valid time tokens across text and assign missing slots
  const allPairs = Array.from(rawText.matchAll(/\b([0-2]?\d)\s*[:.\-]\s*([0-5]\d)\b/g)).map((m) => [m[1], m[2]] as [string, string]);
  for (const [hStr, mStr] of allPairs) {
    if (!result.fajr_jamaat) {
      const cand = normalizeBoardTime(hStr, mStr, 'FAJR');
      if (cand) { result.fajr_jamaat = cand; continue; }
    }
    if (!result.zuhr_jamaat) {
      const cand = normalizeBoardTime(hStr, mStr, 'DHUHR');
      if (cand) { result.zuhr_jamaat = cand; continue; }
    }
    if (!result.asr_jamaat) {
      const cand = normalizeBoardTime(hStr, mStr, 'ASR');
      if (cand) { result.asr_jamaat = cand; continue; }
    }
    if (!result.maghrib_jamaat) {
      const cand = normalizeBoardTime(hStr, mStr, 'MAGHRIB');
      if (cand) { result.maghrib_jamaat = cand; continue; }
    }
    if (!result.isha_jamaat) {
      const cand = normalizeBoardTime(hStr, mStr, 'ISHA');
      if (cand) { result.isha_jamaat = cand; continue; }
    }
  }

  return result;
}

function buildLedSegmentedCanvas(img: HTMLImageElement): string {
  const scale = Math.min(1.5, 1280 / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const mask = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    const isRedLed = r > 135 && r - Math.max(g, b) > 45;
    const isGreenLed = g > 135 && g - Math.max(r, b) > 40;
    const isBrightText = r > 185 && g > 185 && b > 185;
    mask[i] = isRedLed || isGreenLed || isBrightText ? 1 : 0;
  }

  const dilated = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pos = y * w + x;
      if (mask[pos] || mask[pos - 1] || mask[pos + 1] || mask[pos - w] || mask[pos + w]) {
        dilated[pos] = 1;
      }
    }
  }

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const val = dilated[i] ? 0 : 255;
    data[idx] = val;
    data[idx + 1] = val;
    data[idx + 2] = val;
    data[idx + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function runFreeLocalBoardOcr(imageDataUrl: string): Promise<{
  parsed: Partial<MasjidRecord>;
  rawText: string;
}> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageDataUrl;
  });

  const ledDataUrl = buildLedSegmentedCanvas(img);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');

  try {
    const [origRes, ledRes] = await Promise.all([
      worker.recognize(imageDataUrl),
      worker.recognize(ledDataUrl),
    ]);

    const combinedText = `${origRes.data.text}\n${ledRes.data.text}`;
    const parsedFromCombined = parseIndianMasjidText(combinedText);
    const parsedFromOrig = parseIndianMasjidText(origRes.data.text);
    const parsedFromLed = parseIndianMasjidText(ledRes.data.text);

    return {
      parsed: {
        ...parsedFromOrig,
        ...parsedFromLed,
        ...parsedFromCombined,
      },
      rawText: combinedText,
    };
  } finally {
    await worker.terminate();
  }
}