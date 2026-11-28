import { NextResponse } from 'next/server';

const SB_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const record = {
      name: body.name,
      locality: body.locality || '',
      lat: Number(body.lat),
      lng: Number(body.lng),
      fajr_azan: body.fajr_azan || null,
      fajr_jamaat: body.fajr_jamaat,
      zuhr_azan: body.zuhr_azan || null,
      zuhr_jamaat: body.zuhr_jamaat,
      asr_azan: body.asr_azan || null,
      asr_jamaat: body.asr_jamaat,
      maghrib_azan: body.maghrib_azan || null,
      maghrib_jamaat: body.maghrib_jamaat,
      isha_azan: body.isha_azan || null,
      isha_jamaat: body.isha_jamaat,
      juma_jamaat: body.juma_jamaat || body.zuhr_jamaat,
      location: `SRID=4326;POINT(${Number(body.lng)} ${Number(body.lat)})`,
    };

    if (SB_URL && SB_KEY) {
      const sbRes = await fetch(`${SB_URL}/rest/v1/masjids`, {
        method: 'POST',
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${SB_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify(record),
      });
      if (sbRes.ok) {
        const rows = await sbRes.json();
        if (Array.isArray(rows) && rows[0]) {
          return NextResponse.json(rows[0]);
        }
      }
    }

    return NextResponse.json({
      ...body,
      id: `saved-${Date.now()}`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Save error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}