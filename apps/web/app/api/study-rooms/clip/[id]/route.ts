import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://onytxkfllxwyrenwwzdd.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ueXR4a2ZsbHh3eXJlbnd3emRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNDk5ODEsImV4cCI6MjExMjgyNTk4MX0.J1PXh3P25XbP0bPibzr7Zgg4rfPeTD9EjHZhgFO3DAA';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return new NextResponse('Invalid media clip ID', { status: 400 });
  }

  try {
    const resp = await fetch(
      `${SUPABASE_URL}/rest/v1/doubt_media_clips?id=eq.${encodeURIComponent(id)}&select=mime_type,data_base64`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        cache: 'no-store',
      }
    );
    if (!resp.ok) {
      return new NextResponse('Clip unavailable', { status: 404 });
    }
    const rows = await resp.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row?.data_base64) {
      return new NextResponse('Clip expired or not found', { status: 404 });
    }

    const cleanB64 = String(row.data_base64).replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(cleanB64, 'base64');
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': row.mime_type || 'video/webm',
        'Content-Length': String(buf.byteLength),
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new NextResponse('Error loading clip', { status: 500 });
  }
}
