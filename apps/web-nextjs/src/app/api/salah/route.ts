import { NextResponse } from 'next/server';

const SB_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ownerId = searchParams.get('owner_id') || '';
  const date = searchParams.get('date') || '';

  if (!ownerId || !date) {
    return NextResponse.json([], { status: 200 });
  }

  if (SB_URL && SB_KEY) {
    try {
      const res = await fetch(
        `${SB_URL}/rest/v1/salah_logs?owner_id=eq.${encodeURIComponent(ownerId)}&prayer_date=eq.${encodeURIComponent(date)}`,
        {
          headers: {
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        return NextResponse.json(Array.isArray(rows) ? rows : []);
      }
    } catch {}
  }

  return NextResponse.json([]);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.owner_id || !body?.prayer_date || !body?.prayer_name) {
      return NextResponse.json({ error: 'Missing required Salah log fields' }, { status: 400 });
    }

    if (SB_URL && SB_KEY) {
      try {
        const dbPayload = {
          owner_id: body.owner_id,
          prayer_date: body.prayer_date,
          prayer_name: body.prayer_name,
          status: body.status,
          personal_note: body.personal_note || null,
          updated_at: body.updated_at || new Date().toISOString(),
        };

        await fetch(`${SB_URL}/rest/v1/salah_logs`, {
          method: 'POST',
          headers: {
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify(dbPayload),
        });
      } catch {}
    }

    return NextResponse.json({ status: 'saved', record: body });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Save error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}