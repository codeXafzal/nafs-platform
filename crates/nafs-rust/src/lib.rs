use std::f64::consts::PI;
use wasm_bindgen::prelude::*;

const KAABA_LAT_DEG: f64 = 21.4225;
const KAABA_LNG_DEG: f64 = 39.8262;
const EARTH_RADIUS_KM: f64 = 6371.0;

#[wasm_bindgen]
pub fn calculate_qibla_bearing(lat_deg: f64, lng_deg: f64) -> f64 {
    let lat1 = lat_deg.to_radians();
    let lon1 = lng_deg.to_radians();
    let lat2 = KAABA_LAT_DEG.to_radians();
    let lon2 = KAABA_LNG_DEG.to_radians();
    let d_lon = lon2 - lon1;

    let y = d_lon.sin() * lat2.cos();
    let x = lat1.cos() * lat2.sin() - lat1.sin() * lat2.cos() * d_lon.cos();
    (y.atan2(x).to_degrees() + 360.0) % 360.0
}

#[wasm_bindgen]
pub fn haversine_km(lat1_deg: f64, lon1_deg: f64, lat2_deg: f64, lon2_deg: f64) -> f64 {
    let d_lat = (lat2_deg - lat1_deg).to_radians();
    let d_lon = (lon2_deg - lon1_deg).to_radians();
    let lat1 = lat1_deg.to_radians();
    let lat2 = lat2_deg.to_radians();

    let a = (d_lat / 2.0).sin().powi(2)
        + lat1.cos() * lat2.cos() * (d_lon / 2.0).sin().powi(2);
    EARTH_RADIUS_KM * 2.0 * a.sqrt().atan2((1.0 - a).sqrt())
}

/// Offline NOAA astronomical Salah Waqt calculator (returns minutes from midnight local time).
/// school: 1 = Shafi/Maliki/Hanbali (shadow = 1x), 2 = Hanafi (shadow = 2x).
#[wasm_bindgen]
pub fn calculate_offline_waqt(
    year: i32,
    month: i32,
    day: i32,
    lat_deg: f64,
    lng_deg: f64,
    tz_offset_hours: f64,
    school: i32,
) -> Vec<f64> {
    let jd = julian_day(year, month, day);
    let n = jd - 2451545.0;

    let g = (357.529 + 0.98560028 * n).rem_euclid(360.0).to_radians();
    let q = (280.459 + 0.98564736 * n).rem_euclid(360.0);
    let l = (q + 1.915 * g.sin() + 0.020 * (2.0 * g).sin())
        .rem_euclid(360.0)
        .to_radians();
    let e = (23.439 - 0.00000036 * n).to_radians();

    let decl = (e.sin() * l.sin()).asin();
    let ra = (e.cos() * l.sin()).atan2(l.cos()).to_degrees() / 15.0;
    let eq_time = (q / 15.0) - ra.rem_euclid(24.0);

    let transit = 12.0 + tz_offset_hours - (lng_deg / 15.0) - eq_time;
    let lat = lat_deg.to_radians();

    let sunrise_angle = (-0.833_f64).to_radians();
    let fajr_angle = (-18.0_f64).to_radians();
    let isha_angle = (-18.0_f64).to_radians();

    let shadow_factor = if school == 2 { 2.0 } else { 1.0 };
    let asr_alt = (1.0 / (shadow_factor + (lat - decl).abs().tan())).atan();

    let sunrise_h = hour_angle(lat, decl, sunrise_angle);
    let fajr_h = hour_angle(lat, decl, fajr_angle);
    let isha_h = hour_angle(lat, decl, isha_angle);
    let asr_h = hour_angle(lat, decl, asr_alt);

    vec![
        (transit - fajr_h) * 60.0,    // 0: Fajr start
        (transit - sunrise_h) * 60.0, // 1: Sunrise
        transit * 60.0,               // 2: Dhuhr start
        (transit + asr_h) * 60.0,     // 3: Asr start
        (transit + sunrise_h) * 60.0, // 4: Maghrib start
        (transit + isha_h) * 60.0,    // 5: Isha start
    ]
}

fn julian_day(year: i32, month: i32, day: i32) -> f64 {
    let (y, m) = if month <= 2 {
        ((year - 1) as f64, (month + 12) as f64)
    } else {
        (year as f64, month as f64)
    };
    let a = (y / 100.0).floor();
    let b = 2.0 - a + (a / 4.0).floor();
    (365.25 * (y + 4716.0)).floor() + (30.6001 * (m + 1.0)).floor() + (day as f64) + b - 1524.5
}

fn hour_angle(lat: f64, decl: f64, alt: f64) -> f64 {
    let cos_h = (alt.sin() - lat.sin() * decl.sin()) / (lat.cos() * decl.cos());
    cos_h.clamp(-1.0, 1.0).acos() * (180.0 / PI) / 15.0
}

/// Enhances contrast on glowing red/green 7-segment Indian Masjid LED boards in-place.
#[wasm_bindgen]
pub fn enhance_led_board_rgba(pixels: &mut [u8]) {
    for chunk in pixels.chunks_exact_mut(4) {
        let r = chunk[0] as f32;
        let g = chunk[1] as f32;
        let b = chunk[2] as f32;
        // Boost red/green LED segment luminance against dark board background
        let lum = (0.55 * r + 0.35 * g + 0.10 * b - 128.0) * 1.35 + 128.0;
        let clamped = lum.clamp(0.0, 255.0) as u8;
        chunk[0] = clamped;
        chunk[1] = clamped;
        chunk[2] = clamped;
    }
}