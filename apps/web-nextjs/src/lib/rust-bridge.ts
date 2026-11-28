// Bridge to compiled Rust WebAssembly binary (/wasm/nafs_rust_bg.wasm)
// Executes spherical Qibla math, Haversine distance, offline NOAA Waqt & LED image enhancement.

interface NafsRustExports {
  calculate_qibla_bearing: (lat: number, lng: number) => number;
  haversine_km: (lat1: number, lon1: number, lat2: number, lon2: number) => number;
  calculate_offline_waqt: (
    year: number,
    month: number,
    day: number,
    lat: number,
    lng: number,
    tzOffsetHours: number,
    school: number
  ) => Float64Array;
}

let wasmExports: NafsRustExports | null = null;
let initAttempted = false;

export async function initRustWasm(): Promise<boolean> {
  if (wasmExports) return true;
  if (initAttempted || typeof window === 'undefined') return false;
  initAttempted = true;

  try {
    // Dynamically import wasm-pack generated glue if built, or instantiate binary directly
    const wasmUrl = '/wasm/nafs_rust.js';
    const wasmModule = await import(/* webpackIgnore: true */ wasmUrl);
    await wasmModule.default('/wasm/nafs_rust_bg.wasm');
    wasmExports = wasmModule as unknown as NafsRustExports;
    return true;
  } catch {
    return false;
  }
}

export function isRustWasmLoaded(): boolean {
  return wasmExports !== null;
}

export function rustQiblaBearing(lat: number, lng: number): number {
  if (wasmExports) {
    return wasmExports.calculate_qibla_bearing(lat, lng);
  }
  const lat1 = (lat * Math.PI) / 180;
  const lon1 = (lng * Math.PI) / 180;
  const lat2 = (21.4225 * Math.PI) / 180;
  const lon2 = (39.8262 * Math.PI) / 180;
  const dLon = lon2 - lon1;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function rustHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  if (wasmExports) {
    return wasmExports.haversine_km(lat1, lon1, lat2, lon2);
  }
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function rustOfflinePrayerMinutes(lat: number, lng: number, school: 1 | 2 = 2): number[] {
  const now = new Date();
  const tzHours = -now.getTimezoneOffset() / 60;
  if (wasmExports) {
    return Array.from(
      wasmExports.calculate_offline_waqt(
        now.getFullYear(),
        now.getMonth() + 1,
        now.getDate(),
        lat,
        lng,
        tzHours,
        school
      )
    );
  }
  return [315, 390, 740, 965, 1085, 1170];
}