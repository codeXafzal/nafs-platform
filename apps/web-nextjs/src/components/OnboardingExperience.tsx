'use client';

import React, { useState } from 'react';
import { Bell, Check, Compass, Globe, MapPin, ShieldCheck } from 'lucide-react';

interface Props {
  fiqhSchool: 'HANAFI' | 'SHAFI';
  methodId: number;
  onChangeFiqh: (school: 'HANAFI' | 'SHAFI') => void;
  onChangeMethod: (id: number) => void;
  onRequestLocation: () => void;
  onComplete: () => void;
}

export function OnboardingExperience({
  fiqhSchool,
  methodId,
  onChangeFiqh,
  onChangeMethod,
  onRequestLocation,
  onComplete,
}: Props) {
  const [step, setStep] = useState<'WELCOME' | 'PREFS'>('WELCOME');
  const [langPref, setLangPref] = useState<string>('English + Arabic');
  const [locGranted, setLocGranted] = useState<boolean>(false);
  const [notifGranted, setNotifGranted] = useState<boolean>(false);

  const handleEnableLocation = () => {
    onRequestLocation();
    setLocGranted(true);
  };

  const handleEnableNotifications = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const res = await Notification.requestPermission().catch(() => 'denied');
      if (res === 'granted') setNotifGranted(true);
    }
  };

  const finishOnboarding = () => {
    localStorage.setItem('nafs_onboarded_v1', 'true');
    localStorage.setItem('nafs_lang_pref', langPref);
    onComplete();
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-between px-5 py-10">
      {step === 'WELCOME' ? (
        <div className="my-auto space-y-6">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl glass-nafs-orb">
            <span className="arabic-ui text-2xl font-bold text-[#D6B77A]">نفس</span>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D6B77A]">
              Bismillahir Rahmanir Rahim
            </p>
            <h1 className="font-serif text-3xl font-bold leading-tight text-[#f3f0e8]">
              A calm space for Salah, Quran, and remembering Allah SWT.
            </h1>
            <p className="text-sm leading-relaxed text-[#9ca3af]">
              Nafs is built without noise, advertisements, or social distractions—designed to support sincere daily worship across generations.
            </p>
          </div>

          <div className="glass-action rounded-2xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#f3f0e8]">
              <Globe className="h-4 w-4 text-[#D6B77A]" />
              <span>Preferred Reading Language</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {['English + Arabic', 'Urdu + Arabic', 'Hindi + Arabic', 'Bengali + Arabic'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLangPref(lang)}
                  className={`rounded-xl border px-3 py-2 text-left font-medium transition ${
                    langPref === lang
                      ? 'border-[#D6B77A] bg-[#1e2c29] text-[#f3f0e8]'
                      : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => setStep('PREFS')}
              className="w-full rounded-2xl bg-[#3d7a68] py-3.5 text-sm font-semibold text-white transition"
            >
              Personalise Worship Settings
            </button>
            <button
              type="button"
              onClick={finishOnboarding}
              className="w-full rounded-2xl border border-[#252932] bg-[#161920] py-3 text-xs font-medium text-[#9ca3af]"
            >
              Continue Directly to Dashboard
            </button>
          </div>
        </div>
      ) : (
        <div className="my-auto space-y-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#D6B77A]">
              Prayer & Privacy Setup
            </span>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#f3f0e8]">
              Tailored to your local horizon
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9ca3af]">
              Permissions are optional and stay on your device. You can adjust any setting anytime.
            </p>
          </div>

          {/* Prayer Calculation & Fiqh */}
          <div className="glass-action rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#f3f0e8]">
              <Compass className="h-4 w-4 text-[#D6B77A]" />
              <span>Prayer Calculation & Asr School</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeFiqh('HANAFI')}
                className={`rounded-xl border py-2 font-semibold ${
                  fiqhSchool === 'HANAFI'
                    ? 'border-[#D6B77A] bg-[#1e2c29] text-[#f3f0e8]'
                    : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
                }`}
              >
                Hanafi Asr
              </button>
              <button
                type="button"
                onClick={() => onChangeFiqh('SHAFI')}
                className={`rounded-xl border py-2 font-semibold ${
                  fiqhSchool === 'SHAFI'
                    ? 'border-[#D6B77A] bg-[#1e2c29] text-[#f3f0e8]'
                    : 'border-[#252932] bg-[#161920] text-[#9ca3af]'
                }`}
              >
                Shafi / Standard Asr
              </button>
            </div>

            <select
              value={methodId}
              onChange={(e) => onChangeMethod(Number(e.target.value))}
              className="w-full rounded-xl border border-[#252932] bg-[#161920] px-3 py-2 text-xs text-[#f3f0e8]"
            >
              <option value={1}>University of Islamic Sciences, Karachi (India / South Asia)</option>
              <option value={4}>Umm Al-Qura University, Makkah</option>
              <option value={2}>Islamic Society of North America (ISNA)</option>
              <option value={3}>Muslim World League (MWL)</option>
            </select>
          </div>

          {/* Optional Location Explanation */}
          <div className="glass-action rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#f3f0e8]">
                <MapPin className="h-4 w-4 text-[#529984]" />
                <span>Local Prayer & Qibla Location</span>
              </div>
              <p className="text-[11px] text-[#9ca3af]">
                Used only to calculate exact local Waqt, Qibla direction, and nearby mosques.
              </p>
            </div>
            <button
              type="button"
              onClick={handleEnableLocation}
              className="shrink-0 rounded-xl border border-[#529984] bg-[#1e2c29] px-3 py-2 font-semibold text-[#a7d7c5]"
            >
              {locGranted ? <Check className="h-4 w-4" /> : 'Allow'}
            </button>
          </div>

          {/* Optional Notification Explanation */}
          <div className="glass-action rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#f3f0e8]">
                <Bell className="h-4 w-4 text-[#D6B77A]" />
                <span>Gentle Salah Reminders</span>
              </div>
              <p className="text-[11px] text-[#9ca3af]">
                Optional 5-minute pre-Azan and Fajr wake-up alerts when you enable them.
              </p>
            </div>
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="shrink-0 rounded-xl border border-[#252932] bg-[#161920] px-3 py-2 font-semibold text-[#d6d3cb]"
            >
              {notifGranted ? <Check className="h-4 w-4 text-[#529984]" /> : 'Enable'}
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#9ca3af]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#529984]" />
            <span>Your prayer logs, Quran bookmarks, and notes stay private on your device.</span>
          </div>

          <button
            type="button"
            onClick={finishOnboarding}
            className="w-full rounded-2xl bg-[#3d7a68] py-3.5 text-sm font-semibold text-white"
          >
            Enter Nafs
          </button>
        </div>
      )}
    </div>
  );
}