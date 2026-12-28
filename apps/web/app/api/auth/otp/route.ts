import { NextRequest, NextResponse } from 'next/server';
import { dispatchEmailOtp, callAuthRpc, otpAvailable } from '../email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body?.action || 'send');
    const email = String(body?.email || '').toLowerCase().trim();

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (!otpAvailable()) {
      const backendBase = process.env.LYCEUM_BACKEND_URL;
      if (backendBase) {
        const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(backendBase);
        if (action === 'send') {
          const up = await fetch(backendBase.replace(/\/$/, '') + '/api/auth/email-otp/request', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
          });
          const data = await up.json();
          if (!up.ok) return NextResponse.json({ error: data?.detail || 'Could not send OTP.' }, { status: up.status });
          return NextResponse.json({ ok: true, step: 'otp_required', email, smtpSent: Boolean(data.delivered), message: data.message });
        }
        if (action === 'verify') {
          const code = String(body?.code || '').trim();
          const displayName = String(body?.displayName || '').trim();
          if (!/^\d{6}$/.test(code)) {
            return NextResponse.json({ error: 'Please enter all 6 digits of your OTP code.' }, { status: 400 });
          }
          const up = await fetch(backendBase.replace(/\/$/, '') + '/api/auth/email-otp/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, code, name: displayName || undefined }),
            cache: 'no-store',
            signal: AbortSignal.timeout(10000),
          });
          const data = await up.json();
          if (!up.ok || !data?.token) {
            return NextResponse.json({ error: data?.detail || 'Invalid or expired 6-digit OTP code.' }, { status: up.status || 401 });
          }
          const res = NextResponse.json({
            ok: true,
            token: data.token,
            isNew: Boolean(data.is_new),
            profile: {
              id: data.user_id,
              username: data.user_id,
              display_name: data.name,
              email: data.email,
              role: data.role,
            },
          });
          res.cookies.set('lyceum_school_session', data.token, {
            httpOnly: true,
            sameSite: 'strict',
            path: '/api/school',
            secure: !isLocal || req.nextUrl.protocol === 'https:',
          });
          return res;
        }
      }
      return NextResponse.json({ error: 'Email verification is not configured. Use an existing password or study as a guest.' }, { status: 503 });
    }
    if (action === 'send') return await dispatchEmailOtp(email);

    if (action === 'verify') {
      const code = String(body?.code || '').trim();
      const displayName = String(body?.displayName || '').trim();
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json({ error: 'Please enter all 6 digits of your OTP code.' }, { status: 400 });
      }

      const verified = await callAuthRpc('rpc_verify_email_or_oauth', {
        p_email: email,
        p_code: code,
        p_display_name: displayName,
        p_oauth_bypass_secret: '',
      });

      if (!verified || verified.error || !verified.token) {
        return NextResponse.json(
          { error: 'Invalid or expired 6-digit OTP code.' },
          { status: 401 }
        );
      }

      return NextResponse.json({
        ok: true,
        token: verified.token,
        profile: verified.profile,
        isNew: Boolean(verified.is_new),
      });
    }

    return NextResponse.json({ error: 'Unsupported OTP action.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'OTP verification failed.' }, { status: 500 });
  }
}
