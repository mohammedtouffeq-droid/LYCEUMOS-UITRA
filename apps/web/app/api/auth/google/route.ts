import { backendOrigin } from '../../../../lib/backendOrigin';
import { NextRequest, NextResponse } from 'next/server';
import { dispatchEmailOtp, otpAvailable } from '../email';

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '164605478312-h5m63715o7vbbd5go05gu2g45kmk05ht.apps.googleusercontent.com';

const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, idToken } = body || {};

    if (!otpAvailable()) {
      // Unified backend Google ID-Token exchange fallback when LYCEUM_BACKEND_URL is active
      const backendBase = backendOrigin();
      if (idToken && backendBase) {
        const up = await fetch(backendBase.replace(/\/$/, '') + '/api/auth/google/exchange', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_token: String(idToken) }),
          cache: 'no-store',
          signal: AbortSignal.timeout(10000),
        });
        const data = await up.json();
        if (!up.ok || !data?.token) {
          return NextResponse.json({ error: data?.detail || 'Google authentication failed.' }, { status: up.ok ? 401 : up.status });
        }
        const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(backendBase);
        const res = NextResponse.json({ok:true,workspace:true,isNew:Boolean(data.is_new)}, {headers:{'Cache-Control':'private, no-store'}});
          res.cookies.set('lyceum_school_session', data.token, {
          httpOnly: true,
          sameSite: 'strict',
          path: '/api/school',
          secure: !isLocal || req.nextUrl.protocol === 'https:',
        });
        res.cookies.set('lyceum_session',data.token,{httpOnly:true,sameSite:'lax',path:'/api',secure:!isLocal||req.nextUrl.protocol==='https:'});
        return res;
      }
      return NextResponse.json({ error: 'Email verification is not configured. Use an existing password or study as a guest.' }, { status: 503 });
    }
    let verifiedEmail = '';
    let verifiedName = '';

    if (idToken) {
      const infoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(idToken))}`,
        { cache: 'no-store' }
      );
      if (!infoRes.ok) {
        return NextResponse.json({ error: 'Invalid Google credential token.' }, { status: 401 });
      }
      const info = await infoRes.json();
      if (info.aud !== GOOGLE_CLIENT_ID || !info.email || String(info.email_verified) !== 'true' || Number(info.exp) * 1000 <= Date.now()) {
        return NextResponse.json({ error: 'Google token audience mismatch.' }, { status: 401 });
      }
      verifiedEmail = String(info.email || '').toLowerCase().trim();
      verifiedName = String(info.name || info.given_name || verifiedEmail.split('@')[0]);
    } else if (code) {
      if (!GOOGLE_CLIENT_SECRET) {
        return NextResponse.json(
          { error: 'GOOGLE_CLIENT_SECRET is not configured on this server. Use Google One-Tap or 6-Digit Email OTP.' },
          { status: 500 }
        );
      }
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: String(code),
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          redirect_uri: String(`${req.nextUrl.origin}/login`),
          grant_type: 'authorization_code',
        }),
        cache: 'no-store',
      });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok || !tokenJson.access_token) {
        return NextResponse.json(
          { error: 'Google OAuth authorization code exchange failed.' },
          { status: 401 }
        );
      }

      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        cache: 'no-store',
      });
      const userJson = await userRes.json();
      if (!userRes.ok || !userJson.email || userJson.email_verified !== true) {
        return NextResponse.json({ error: 'Unable to fetch Google profile email.' }, { status: 401 });
      }
      verifiedEmail = String(userJson.email).toLowerCase().trim();
      verifiedName = String(userJson.name || verifiedEmail.split('@')[0]);
    } else {
      return NextResponse.json({ error: 'Missing Google authorization code or ID token.' }, { status: 400 });
    }

    return await dispatchEmailOtp(verifiedEmail, verifiedName);
  } catch {
    return NextResponse.json({ error: 'Google authentication unavailable.' }, { status: 502 });
  }
}
