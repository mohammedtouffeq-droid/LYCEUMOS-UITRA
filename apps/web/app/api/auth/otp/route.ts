import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://onytxkfllxwyrenwwzdd.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ueXR4a2ZsbHh3eXJlbnd3emRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNDk5ODEsImV4cCI6MjExMjgyNTk4MX0.J1PXh3P25XbP0bPibzr7Zgg4rfPeTD9EjHZhgFO3DAA';

async function callRpc(fnName: string, args: Record<string, unknown>) {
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body?.action || 'send');
    const email = String(body?.email || '').toLowerCase().trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (action === 'send') {
      const code = String(crypto.randomInt(100000, 999999));
      const issued = await callRpc('rpc_issue_email_otp', {
        p_email: email,
        p_code: code,
      });

      if (!issued?.issued) {
        return NextResponse.json({ error: issued?.error || 'Could not generate OTP.' }, { status: 400 });
      }

      let smtpSent = false;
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
              subject: `Lyceum OS — Your 6-Digit Verification OTP: ${code}`,
              text: `Your Lyceum OS 6-digit login verification code is: ${code}\n\nValid for 10 minutes.`,
            }),
          });
          smtpSent = r.ok;
        } catch {}
      }

      return NextResponse.json({
        ok: true,
        email,
        smtpSent,
        instantCode: smtpSent ? undefined : code,
        message: smtpSent
          ? `6-digit OTP sent to ${email}. Check your inbox and enter the code below.`
          : `6-digit verification OTP generated for ${email}. (Free-tier instant verification code issued).`,
      });
    }

    if (action === 'verify') {
      const code = String(body?.code || '').trim();
      const displayName = String(body?.displayName || '').trim();
      if (!/^\d{6}$/.test(code)) {
        return NextResponse.json({ error: 'Please enter all 6 digits of your OTP code.' }, { status: 400 });
      }

      const verified = await callRpc('rpc_verify_email_or_oauth', {
        p_email: email,
        p_code: code,
        p_display_name: displayName,
        p_oauth_bypass_secret: '',
      });

      if (!verified || verified.error || !verified.token) {
        return NextResponse.json(
          { error: verified?.error || 'Invalid or expired 6-digit OTP code.' },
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
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'OTP verification failed.' }, { status: 500 });
  }
}
