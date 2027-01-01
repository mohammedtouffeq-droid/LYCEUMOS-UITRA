import { backendOrigin } from '../../../lib/backendOrigin';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Check the configured API directly. This endpoint never serves saved demo data.
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  const unavailable = () => NextResponse.json({ ready: false }, { status: 503, headers });
  const base = backendOrigin();
  if (!base) return unavailable();
  try {
    const response = await fetch(base.replace(/\/$/, '') + '/health/ready', {
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return unavailable();
    const data = await response.json();
    if (data.status !== 'ready' || data.database !== 'ok' ||
        data.database_mode !== 'postgres' || data.redis !== 'ok') return unavailable();
    const revision = /^[a-f0-9]{7,12}$/.test(data.revision) ? data.revision : null;
    return NextResponse.json({ ready: true, postgres: true, redis: true, revision }, { headers });
  } catch {
    return unavailable();
  }
}
