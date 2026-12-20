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
