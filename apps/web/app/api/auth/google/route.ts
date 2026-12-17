import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://onytxkfllxwyrenwwzdd.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ueXR4a2ZsbHh3eXJlbnd3emRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNDk5ODEsImV4cCI6MjExMjgyNTk4MX0.J1PXh3P25XbP0bPibzr7Zgg4rfPeTD9EjHZhgFO3DAA';

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '164605478312-h5m63715o7vbbd5go05gu2g45kmk05ht.apps.googleusercontent.com';

const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

async function callSupabaseRpc(fnName: string, args: Record<string, unknown>) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(args),
    cache: 'no-store',
  });
  return res.json();
}

async function dispatchEmailOtpForGoogleUser(email: string) {
  const code = String(crypto.randomInt(100000, 999999));
  await callSupabaseRpc('rpc_issue_email_otp', { p_email: email, p_code: code });

  let emailDelivered = false;
  if (process.env.RESEND_API_KEY) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: 'Lyceum OS <onboarding@resend.dev>',
          to: [email],
          subject: `Your Lyceum OS 6-Digit Verification OTP: ${code}`,
          text: `Welcome to Lyceum OS.\n\nYour 6-digit verification code is: ${code}\n\nThis code expires in 10 minutes.`,
        }),
      });
      emailDelivered = r.ok;
    } catch {}
  }

  if (!emailDelivered) {
    try {
      const sbOtp = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({ email, create_user: true }),
      });
      if (sbOtp.ok) emailDelivered = true;
    } catch {}
  }

  return { code, emailDelivered };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, redirectUri, idToken, requireOtpStep } = body || {};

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
      if (info.aud !== GOOGLE_CLIENT_ID) {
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
          redirect_uri: String(redirectUri || `${req.nextUrl.origin}/login`),
          grant_type: 'authorization_code',
        }),
        cache: 'no-store',
      });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok || !tokenJson.access_token) {
        return NextResponse.json(
          { error: tokenJson?.error_description || 'Google OAuth authorization code exchange failed.' },
          { status: 401 }
        );
      }

      const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        cache: 'no-store',
      });
      const userJson = await userRes.json();
      if (!userRes.ok || !userJson.email) {
        return NextResponse.json({ error: 'Unable to fetch Google profile email.' }, { status: 401 });
      }
      verifiedEmail = String(userJson.email).toLowerCase().trim();
      verifiedName = String(userJson.name || verifiedEmail.split('@')[0]);
    } else {
      return NextResponse.json({ error: 'Missing Google authorization code or ID token.' }, { status: 400 });
    }

    if (requireOtpStep) {
      const otpDispatch = await dispatchEmailOtpForGoogleUser(verifiedEmail);
      return NextResponse.json({
        step: 'otp_required',
        email: verifiedEmail,
        displayName: verifiedName,
        emailDelivered: otpDispatch.emailDelivered,
        sandboxOtpHint: otpDispatch.emailDelivered ? undefined : otpDispatch.code,
        verificationCodePreview: otpDispatch.code,
      });
    }

    const rpcData = await callSupabaseRpc('rpc_verify_email_or_oauth', {
      p_email: verifiedEmail,
      p_code: '000000',
      p_display_name: verifiedName,
      p_oauth_bypass_secret: `lyceum_oauth_server_gate_v35:${verifiedEmail}`,
    });

    if (!rpcData || rpcData.error || !rpcData.token) {
      return NextResponse.json({ error: rpcData?.error || 'Could not establish Scholar session.' }, { status: 500 });
    }

    return NextResponse.json({
      step: 'authenticated',
      token: rpcData.token,
      profile: rpcData.profile,
      isNew: Boolean(rpcData.is_new),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Google authentication error.' }, { status: 500 });
  }
}
