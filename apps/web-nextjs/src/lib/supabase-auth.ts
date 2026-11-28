import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { getDeviceId, getLast7Days, SalahLogRecord } from './islamic-core';
import { apiSaveSalahLog } from './api-client';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://aidsrowkntxxfioxrlph.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_2hNe9Ykx3KUPfDwDpOOubw_0OnUTGI-';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;
  if (!client && SUPABASE_URL && SUPABASE_ANON_KEY) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export async function getCurrentUser(): Promise<User | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function getActiveOwnerId(): Promise<string> {
  const user = await getCurrentUser();
  return user?.id || getDeviceId();
}

export async function sendMagicLinkSignIn(email: string): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) throw new Error('Supabase client unavailable');
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw error;
}

export async function signOutAccount(): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.auth.signOut();
}

export async function migrateGuestRecordsToUser(userId: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const guestId = getDeviceId();
  if (!guestId || guestId === userId) return;

  const days = getLast7Days();
  for (const d of days) {
    const guestKey = `nafs_salah_${guestId}_${d.iso}`;
    const guestRaw = localStorage.getItem(guestKey);
    if (guestRaw) {
      const guestLogs = JSON.parse(guestRaw) as Record<string, SalahLogRecord>;
      const userKey = `nafs_salah_${userId}_${d.iso}`;
      const existingUserLogs = JSON.parse(localStorage.getItem(userKey) || '{}') as Record<string, SalahLogRecord>;

      for (const [pKey, rec] of Object.entries(guestLogs)) {
        if (!existingUserLogs[pKey] && rec && typeof rec === 'object') {
          const migrated: SalahLogRecord = { ...rec, owner_id: userId };
          existingUserLogs[pKey] = migrated;
          await apiSaveSalahLog(migrated);
        }
      }
      localStorage.setItem(userKey, JSON.stringify(existingUserLogs));
    }

    const guestUnitsRaw = localStorage.getItem(`nafs_units_${guestId}_${d.iso}`);
    if (guestUnitsRaw && !localStorage.getItem(`nafs_units_${userId}_${d.iso}`)) {
      localStorage.setItem(`nafs_units_${userId}_${d.iso}`, guestUnitsRaw);
    }
  }
}