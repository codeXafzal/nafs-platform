'use client';

import React, { useEffect, useState } from 'react';
import { Compass, Info, LocateFixed } from 'lucide-react';
import { calculateQiblaBearing, haversineKm } from '@/lib/islamic-core';

interface Props {
  coords: { lat: number; lng: number };
  locationLabel: string;
  onCaptureLocation: () => void;
}

export function QiblaStandaloneView({ coords, locationLabel, onCaptureLocation }: Props) {
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);

  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof ev.webkitCompassHeading === 'number') {
        setDeviceHeading(ev.webkitCompassHeading);
      } else if (typeof e.alpha === 'number') {
        setDeviceHeading(360 - e.alpha);
      }
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const qiblaBearing = Math.round(calculateQiblaBearing(coords.lat, coords.lng));
  const distanceKm = Math.round(haversineKm(coords.lat, coords.lng, 21.4225, 39.8262));
  const needleRotation = deviceHeading !== null ? qiblaBearing - deviceHeading : qiblaBearing;

  return (
    <div className="space-y-4">
      <div className="glass-reminder rounded-3xl p-5 text-center">
        <div className="flex items-center justify-between text-left">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B77A]">
              Direction to Al-Masjid Al-Haram
            </span>
            <h2 className="font-serif text-xl font-bold text-[#f3f0e8]">
              Qibla Bearing: {qiblaBearing}°
            </h2>
            <p className="text-xs text-[#9ca3af]">
              {locationLabel} • {distanceKm.toLocaleString()} km to the Kaaba
            </p>
          </div>
          <button
            type="button"
            onClick={onCaptureLocation}
            className="inline-flex items-center gap-1 rounded-xl border border-[#529984] bg-[#1e2c29] px-3 py-1.5 text-xs font-semibold text-[#a7d7c5]"
          >
            <LocateFixed className="h-3.5 w-3.5" /> GPS
          </button>
        </div>

        {/* Compass Dial */}
        <div className="my-6 flex flex-col items-center justify-center">
          <div className="relative flex h-52 w-52 items-center justify-center rounded-full border-2 border-[#D6B77A]/40 bg-[#0f1115] shadow-2xl">
            <span className="absolute top-3 text-xs font-bold text-[#D6B77A]">N</span>
            <span className="absolute bottom-3 text-xs font-bold text-[#9ca3af]">S</span>
            <span className="absolute left-3.5 text-xs font-bold text-[#9ca3af]">W</span>
            <span className="absolute right-3.5 text-xs font-bold text-[#9ca3af]">E</span>

            <div
              style={{ transform: `rotate(${needleRotation}deg)` }}
              className="flex h-36 w-2 flex-col items-center transition-transform duration-300"
            >
              <div className="h-18 w-2 rounded-t-full bg-[#D6B77A]" />
              <div className="h-18 w-1 rounded-b-full bg-[#374151]" />
            </div>
            <div className="absolute flex h-7 w-7 items-center justify-center rounded-full border border-[#D6B77A] bg-[#102A22] text-[10px] font-bold text-[#D6B77A]">
              🕋
            </div>
          </div>

          <p className="mt-3 text-xs font-medium text-[#f3f0e8]">
            {deviceHeading !== null
              ? 'Live sensor active — rotate phone until the gold needle points straight up'
              : `Fallback Manual Bearing: Face ${qiblaBearing}° clockwise from True North`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#252932] bg-[#0f1115] p-3 text-left text-[11px] text-[#9ca3af] flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D6B77A]" />
          <span>
            <strong>Sensor Calibration:</strong> If your phone compass feels imprecise, move your device gently in a figure-eight (∞) motion away from magnetic cases or metal surfaces.
          </span>
        </div>
      </div>
    </div>
  );
}