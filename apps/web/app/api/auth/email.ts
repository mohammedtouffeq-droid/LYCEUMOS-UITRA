import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';

export function otpAvailable() {
  return Boolean(process.env.RESEND_API_KEY && process.env.LYCEUM_OTP_FROM &&
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function callAuthRpc(name: 'rpc_issue_email_otp' | 'rpc_verify_email_or_oauth', args: Record<string, string>) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !otpAvailable()) throw new Error('Email verification unavailable');
  const result = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + key },
    body: JSON.stringify(args), cache: 'no-store', signal: AbortSignal.timeout(6000),
  });
  if (!result.ok) throw new Error('Account service unavailable');
  return result.json();
}

export async function dispatchEmailOtp(email: string, displayName?: string) {
  const code = String(randomInt(100000, 1000000));
  const result = await callAuthRpc('rpc_issue_email_otp', { p_email: email, p_code: code });
  if (!result?.issued) {
    return NextResponse.json({ error: 'Unable to issue a code. Wait before trying again.' }, { status: 429 });
  }
  const delivered = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.RESEND_API_KEY },
    body: JSON.stringify({
      from: process.env.LYCEUM_OTP_FROM, to: [email], subject: 'Lyceum sign-in code',
      text: 'Your Lyceum sign-in code is ' + code + '. Do not share this code with anyone.',
    }),
    cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (!delivered.ok) {
    return NextResponse.json({ error: 'Email delivery failed. Please try again later.' }, { status: 502 });
  }
  return NextResponse.json({
    ok: true, step: 'otp_required', email, displayName, smtpSent: true,
    message: 'Check your inbox for your six-digit code.',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
