'use client';

import React, { useEffect, useState } from 'react';
import { Camera, Check, Loader2, LocateFixed, ShieldCheck, X } from 'lucide-react';
import { LocationWaqt, MasjidRecord } from '@/lib/islamic-core';
import { apiPublishMasjid } from '@/lib/api-client';
import { normalizeAnyBoardTime, runFreeLocalBoardOcr } from '@/lib/free-board-ocr';

interface Props {
  open: boolean;
  coords: { lat: number; lng: number };
  locationLabel?: string;
  prefillMasjid?: MasjidRecord | null;
  waqt: LocationWaqt | null;
  onCaptureLocation: () => void;
  onClose: () => void;
  onPublished: (m: MasjidRecord) => void;
}

export function MasjidScannerModal({
  open,
  coords,
  locationLabel,
  prefillMasjid,
  waqt,
  onCaptureLocation,
  onClose,
  onPublished,
}: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [detectedCount, setDetectedCount] = useState<number | null>(null);

  const [form, setForm] = useState<MasjidRecord>({
    name: '',
    locality: '',
    lat: coords.lat,
    lng: coords.lng,
    fajr_azan: '',
    fajr_jamaat: '',
    zuhr_azan: '',
    zuhr_jamaat: '',
    asr_azan: '',
    asr_jamaat: '',
    maghrib_azan: '',
    maghrib_jamaat: '',
    isha_azan: '',
    isha_jamaat: '',
    juma_jamaat: '',
  });

  // Sync live GPS coordinates, locality & prefilled Masjid whenever modal opens
  useEffect(() => {
    if (!open) return;
    setForm((prev) => ({
      ...prev,
      name: prefillMasjid?.name || prev.name,
      locality: prefillMasjid?.locality || locationLabel || waqt?.locationLabel || prev.locality,
      lat: prefillMasjid?.lat ?? coords.lat,
      lng: prefillMasjid?.lng ?? coords.lng,
      fajr_azan: prefillMasjid?.is_board_verified ? prefillMasjid.fajr_azan || '' : prev.fajr_azan,
      fajr_jamaat: prefillMasjid?.is_board_verified ? prefillMasjid.fajr_jamaat || '' : prev.fajr_jamaat,
      zuhr_azan: prefillMasjid?.is_board_verified ? prefillMasjid.zuhr_azan || '' : prev.zuhr_azan,
      zuhr_jamaat: prefillMasjid?.is_board_verified ? prefillMasjid.zuhr_jamaat || '' : prev.zuhr_jamaat,
      asr_azan: prefillMasjid?.is_board_verified ? prefillMasjid.asr_azan || '' : prev.asr_azan,
      asr_jamaat: prefillMasjid?.is_board_verified ? prefillMasjid.asr_jamaat || '' : prev.asr_jamaat,
      maghrib_azan: prefillMasjid?.is_board_verified ? prefillMasjid.maghrib_azan || '' : prev.maghrib_azan,
      maghrib_jamaat: prefillMasjid?.is_board_verified ? prefillMasjid.maghrib_jamaat || '' : prev.maghrib_jamaat,
      isha_azan: prefillMasjid?.is_board_verified ? prefillMasjid.isha_azan || '' : prev.isha_azan,
      isha_jamaat: prefillMasjid?.is_board_verified ? prefillMasjid.isha_jamaat || '' : prev.isha_jamaat,
      juma_jamaat: prefillMasjid?.is_board_verified ? prefillMasjid.juma_jamaat || '' : prev.juma_jamaat,
    }));
  }, [open, coords, locationLabel, prefillMasjid, waqt]);

  if (!open) return null;

  const prepareBoardImage = (file: File): Promise<{ dataUrl: string; base64: string }> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1100 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        resolve({ dataUrl, base64: dataUrl.split(',')[1] });
      };
      img.src = URL.createObjectURL(file);
    });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setDetectedCount(null);
    setStatusMsg('Reading LED digits & Masjid board labels locally...');

    try {
      const { dataUrl, base64 } = await prepareBoardImage(file);
      setPreview(dataUrl);

      const [localResult, serverResult] = await Promise.all([
        runFreeLocalBoardOcr(dataUrl).catch(() => ({ parsed: {} as Partial<MasjidRecord>, rawText: '' })),
        fetch('/api/masjids/scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image_base64: base64, mime_type: 'image/jpeg' }),
        })
          .then((r): Promise<Partial<MasjidRecord>> => (r.ok ? r.json() : Promise.resolve({})))
          .catch((): Partial<MasjidRecord> => ({})),
      ]);

      const merged: Partial<MasjidRecord> = {
        name: serverResult.name || localResult.parsed.name,
        locality: serverResult.locality || localResult.parsed.locality || locationLabel || waqt?.locationLabel,
        fajr_azan: serverResult.fajr_azan || localResult.parsed.fajr_azan,
        fajr_jamaat: serverResult.fajr_jamaat || localResult.parsed.fajr_jamaat,
        zuhr_azan: serverResult.zuhr_azan || localResult.parsed.zuhr_azan,
        zuhr_jamaat: serverResult.zuhr_jamaat || localResult.parsed.zuhr_jamaat,
        asr_azan: serverResult.asr_azan || localResult.parsed.asr_azan,
        asr_jamaat: serverResult.asr_jamaat || localResult.parsed.asr_jamaat,
        maghrib_azan: serverResult.maghrib_azan || localResult.parsed.maghrib_azan,
        maghrib_jamaat: serverResult.maghrib_jamaat || localResult.parsed.maghrib_jamaat,
        isha_azan: serverResult.isha_azan || localResult.parsed.isha_azan,
        isha_jamaat: serverResult.isha_jamaat || localResult.parsed.isha_jamaat,
        juma_jamaat: serverResult.juma_jamaat || localResult.parsed.juma_jamaat,
      };

      setForm((prev) => ({
        ...prev,
        name: merged.name || prev.name,
        locality: merged.locality || prev.locality,
        fajr_azan: merged.fajr_azan || prev.fajr_azan,
        fajr_jamaat: merged.fajr_jamaat || prev.fajr_jamaat,
        zuhr_azan: merged.zuhr_azan || prev.zuhr_azan,
        zuhr_jamaat: merged.zuhr_jamaat || prev.zuhr_jamaat,
        asr_azan: merged.asr_azan || prev.asr_azan,
        asr_jamaat: merged.asr_jamaat || prev.asr_jamaat,
        maghrib_azan: merged.maghrib_azan || prev.maghrib_azan,
        maghrib_jamaat: merged.maghrib_jamaat || prev.maghrib_jamaat,
        isha_azan: merged.isha_azan || prev.isha_azan,
        isha_jamaat: merged.isha_jamaat || prev.isha_jamaat,
        juma_jamaat: merged.juma_jamaat || prev.juma_jamaat,
        lat: coords.lat,
        lng: coords.lng,
      }));

      const foundCount = [
        merged.fajr_jamaat,
        merged.zuhr_jamaat,
        merged.asr_jamaat,
        merged.maghrib_jamaat,
        merged.isha_jamaat,
      ].filter(Boolean).length;

      setDetectedCount(foundCount);
      setStatusMsg(
        foundCount > 0
          ? `Detected ${foundCount}/5 Jama'at timings. Verify any dimmed LED digits below and tap Save.`
          : 'Confirm the Masjid name and 5 Jama\'at timings below, then tap Save.'
      );
    } catch {
      setStatusMsg('Confirm the Masjid timings below and tap Save.');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const fJ = normalizeAnyBoardTime(form.fajr_jamaat, 'FAJR');
    const zJ = normalizeAnyBoardTime(form.zuhr_jamaat, 'DHUHR');
    const aJ = normalizeAnyBoardTime(form.asr_jamaat, 'ASR');
    const mJ = normalizeAnyBoardTime(form.maghrib_jamaat, 'MAGHRIB');
    const iJ = normalizeAnyBoardTime(form.isha_jamaat, 'ISHA');

    if (!cleanName || !fJ || !zJ || !aJ || !mJ || !iJ) {
      setStatusMsg('Please enter Masjid Name and all 5 Jama\'at timings (e.g., 5:50, 1:30, 4:45, 5:55, 8:15).');
      return;
    }

    setSaving(true);
    try {
      const normalizedRecord: MasjidRecord = {
        ...form,
        name: cleanName,
        locality: form.locality?.trim() || locationLabel || waqt?.locationLabel || 'Local Area',
        lat: coords.lat,
        lng: coords.lng,
        fajr_azan: normalizeAnyBoardTime(form.fajr_azan, 'FAJR'),
        fajr_jamaat: fJ,
        zuhr_azan: normalizeAnyBoardTime(form.zuhr_azan, 'DHUHR'),
        zuhr_jamaat: zJ,
        asr_azan: normalizeAnyBoardTime(form.asr_azan, 'ASR'),
        asr_jamaat: aJ,
        maghrib_azan: normalizeAnyBoardTime(form.maghrib_azan, 'MAGHRIB'),
        maghrib_jamaat: mJ,
        isha_azan: normalizeAnyBoardTime(form.isha_azan, 'ISHA'),
        isha_jamaat: iJ,
        juma_jamaat: normalizeAnyBoardTime(form.juma_jamaat, 'JUMA') || zJ,
        is_board_verified: true,
        distance_meters: 0,
      };

      const saved = await apiPublishMasjid(normalizedRecord);
      onPublished(saved);
      onClose();
    } catch {
      setStatusMsg('Unable to save right now — please try again.');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (key: keyof MasjidRecord, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 px-3">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl border border-b-0 border-[#252932] bg-[#161920] p-4 sm:p-5 box-border"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-base sm:text-lg font-bold text-[#f3f0e8]">
              Masjid Board Scan & Save
            </h3>
            <p className="text-[11px] text-[#9ca3af]">
              Pinned to {locationLabel || `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg border border-[#252932] bg-[#0f1115] p-1.5 text-[#9ca3af]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live GPS Pin Bar inside Scanner */}
        <div className="mb-3 flex items-center justify-between rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-[11px]">
          <span className="text-[#9ca3af]">
            GPS: <strong className="text-[#d6d3cb]">{coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</strong>
          </span>
          <button
            type="button"
            onClick={onCaptureLocation}
            className="inline-flex items-center gap-1 rounded border border-[#3d7a68] bg-[#1e2c29] px-2 py-0.5 font-medium text-[#a7d7c5]"
          >
            <LocateFixed className="h-3 w-3" /> Capture GPS
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-dashed border-[#343a46] bg-[#0f1115] p-3.5 text-center">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#3d7a68] px-4 py-2 text-xs font-semibold text-white">
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            <span>{scanning ? 'Reading LED Board...' : 'Capture / Upload Board Photo'}</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
          </label>

          {preview && (
            <img
              src={preview}
              alt="Board preview"
              className="mx-auto mt-3 max-h-40 w-auto rounded-lg border border-[#252932] object-contain"
            />
          )}

          {statusMsg && <p className="mt-2.5 text-xs leading-relaxed text-[#c8a265]">{statusMsg}</p>}

          {detectedCount !== null && detectedCount > 0 && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#3d7a68]/50 bg-[#1e2c29]/60 px-2.5 py-1 text-[11px] text-[#a7d7c5]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#529984]" />
              <span>12h/24h times auto-normalized on save</span>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <input
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
            placeholder="Masjid Name (e.g., Masjid-e-Ali Bin Abi Talib) *"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
          />
          <input
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm text-[#f3f0e8] focus:border-[#529984] focus:outline-none"
            placeholder="Locality / Area"
            value={form.locality || ''}
            onChange={(e) => updateField('locality', e.target.value)}
          />

          <div className="grid grid-cols-2 gap-2">
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Fajr Azan (5:20)" value={form.fajr_azan || ''} onChange={(e) => updateField('fajr_azan', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Fajr Jama'at (5:50) *" value={form.fajr_jamaat} onChange={(e) => updateField('fajr_jamaat', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Zuhr Azan (1:00)" value={form.zuhr_azan || ''} onChange={(e) => updateField('zuhr_azan', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Zuhr Jama'at (1:30) *" value={form.zuhr_jamaat} onChange={(e) => updateField('zuhr_jamaat', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Asr Azan (4:30)" value={form.asr_azan || ''} onChange={(e) => updateField('asr_azan', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Asr Jama'at (4:45) *" value={form.asr_jamaat} onChange={(e) => updateField('asr_jamaat', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Maghrib Azan (5:52)" value={form.maghrib_azan || ''} onChange={(e) => updateField('maghrib_azan', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Maghrib Jama'at (5:55) *" value={form.maghrib_jamaat} onChange={(e) => updateField('maghrib_jamaat', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Isha Azan (8:00)" value={form.isha_azan || ''} onChange={(e) => updateField('isha_azan', e.target.value)} />
            <input className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm" placeholder="Isha Jama'at (8:15) *" value={form.isha_jamaat} onChange={(e) => updateField('isha_jamaat', e.target.value)} />
          </div>

          <input
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-sm"
            placeholder="Juma Jama'at (1:35)"
            value={form.juma_jamaat || ''}
            onChange={(e) => updateField('juma_jamaat', e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#3d7a68] py-2.5 text-sm font-semibold text-white"
        >
          <Check className="h-4 w-4" />
          <span>{saving ? 'Saving Masjid...' : 'Save Masjid & Arm Reminders'}</span>
        </button>
      </form>
    </div>
  );
}