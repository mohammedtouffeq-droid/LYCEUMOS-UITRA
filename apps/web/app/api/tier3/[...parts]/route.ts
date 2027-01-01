import { backendOrigin } from '../../../../lib/backendOrigin';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ALLOWED_PREFIX = /^(doubt-world|leagues|channels|study-rooms|blueprint)(\/[A-Za-z0-9._-]+)*$/;

/**
 * Secure Next.js proxy for Tier 3 PostgreSQL-persisted Multiplayer APIs
 * (Doubt World, Live Study Rooms Pomodoro/Whiteboard, Academic Leagues, Safe Channels & DMs).
 * Authenticates via the unified HttpOnly `lyceum_school_session` or `lyceum_session` cookie.
 */
async function proxyTier3(request: NextRequest, context: { params: Promise<{ parts: string[] }> }) {
  const path = (await context.params).parts.join('/');
  if (!ALLOWED_PREFIX.test(path)) {
    return NextResponse.json({ detail: 'Unknown Tier 3 resource.' }, { status: 404 });
  }
  const token =
    request.cookies.get('lyceum_school_session')?.value ||
    request.cookies.get('lyceum_session')?.value;
  if (!token) {
    return NextResponse.json({ detail: 'Sign in at /school or /login to access live multiplayer collaboration.' }, { status: 401 });
  }
  const base = backendOrigin();
  if (!base) {
    return NextResponse.json({ detail: 'Multiplayer backend service unavailable.' }, { status: 503 });
  }

  const method = request.method;
  const headers = new Headers({
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  });
  const body = method === 'POST' || method === 'PUT' ? await request.text() : undefined;
  const qs = request.nextUrl.search || '';
  try {
    const upstream = await fetch(`${base.replace(/\/$/, '')}/api/${path}${qs}`, {
      method,
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const text = await upstream.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = { detail: text || 'Upstream response error.' };
    }
    return NextResponse.json(json, {
      status: upstream.status,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return NextResponse.json({ detail: 'Multiplayer backend unreachable.' }, { status: 503 });
  }
}

export const GET = proxyTier3;
export const POST = proxyTier3;
export const DELETE = proxyTier3;
