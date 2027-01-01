import { backendOrigin } from '../../../../lib/backendOrigin';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const cookie = 'lyceum_school_session';
const unifiedCookie = 'lyceum_session';
const options = { httpOnly: true, sameSite: 'strict' as const, path: '/api/school' };
const unifiedOptions = { httpOnly: true, sameSite: 'lax' as const, path: '/api' };
const routes = /^(me|login|signup|session|recover|change-password|logout|google-login|otp-request|otp-verify|email-status|privacy\/(?:export|delete-account)|sync(?:\/reset)?|onboarding\/(?:request|requests|redeem|[1-9]\d*\/approve)|recovery\/(?:request|confirm)|institutions\/[1-9]\d*\/(?:sections|invites)|sections\/[1-9]\d*(?:\/enroll|\/remove|\/tasks(?:\/[1-9]\d*\/(?:submit|draft|grade))?|\/questions(?:\/[1-9]\d*\/reply)?)?)$/;

function respond(data: unknown, status: number) {
  return NextResponse.json(data, {status, headers: {'Cache-Control': 'private, no-store'}});
}

// Unified school session proxy with strict CSRF, actor-binding, and HttpOnly cookie isolation.
async function school(request: NextRequest, context: {params: Promise<{parts: string[]}>}) {
  const path = (await context.params).parts.join('/');
  const login = path === 'login' || path === 'signup' || path === 'google-login' || path === 'otp-verify';
  const logout = path === 'logout';
  const deleteAccount = path === 'privacy/delete-account';
  const isPublicAuth = path === 'recover' || path === 'recovery/request' || path === 'recovery/confirm' || path === 'otp-request';
  const post = request.method === 'POST';
  if (!routes.test(path) || (post && /^(me|session|email-status|privacy\/export|onboarding\/requests|sections\/\d+)$/.test(path)) || (!post && !/^(me|session|sync|email-status|privacy\/export|onboarding\/requests|sections\/\d+)$/.test(path))) {
    return respond({detail: 'Unknown school action.'}, 404);
  }
  if (post && (!request.headers.get('content-type')?.startsWith('application/json') ||
      request.headers.get('x-lyceum-school') !== '1' ||
      (request.headers.get('sec-fetch-site') && request.headers.get('sec-fetch-site') !== 'same-origin'))) {
    return respond({detail: 'Use the school workspace to make changes.'}, 403);
  }
  const token = request.cookies.get(cookie)?.value || request.cookies.get(unifiedCookie)?.value;
  const unavailable = () => respond({detail: 'School service unavailable. Check the connection before retrying.'}, 503);
  const clear = (result: NextResponse) => {
    result.cookies.set(cookie, '', {...options, maxAge: 0});
    result.cookies.set(unifiedCookie, '', {...unifiedOptions, maxAge: 0});
    return result;
  };
  if (logout && !token) return clear(respond({signedOut:true},200));
  if (!login && !isPublicAuth && !token) return respond({detail: 'Sign in with your school account.'}, 401);
  try {
    const base = backendOrigin();
    if (!base) return logout ? clear(unavailable()) : unavailable();
    const url = new URL(base);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
      return logout ? clear(unavailable()) : unavailable();
    }
    const headers = new Headers({'Content-Type':'application/json'});
    if (!login && !isPublicAuth && token) headers.set('Authorization', 'Bearer ' + token);
    const actor = request.headers.get('x-school-actor');
    if (actor) headers.set('x-school-actor', actor);
    let body = post ? await request.text() : undefined;
    if (body && body.length > 50000) return respond({detail:'Please shorten your response.'}, 413);
    if (['signup','login','recover','change-password'].includes(path)) {
      let input;
      try { input = JSON.parse(body || ''); } catch { return respond({detail:'Invalid form.'},400); }
      const field = (key:string) => typeof input?.[key] === 'string' ? input[key] : '';
      const user_id = field('user_id').trim();
      const name = field('name').trim();
      const password = field('password');
      const email = field('email').trim().toLowerCase();
      const strong = (value:string) => value.trim().length >= 8 && value.length <= 128;
      if (path === 'signup') {
        if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(user_id) || !strong(password) || !name || name.length>100 ||
            (email && (email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))))
          return respond({detail:'Check your username, name, email and password.'},422);
        body=JSON.stringify({user_id,name,password,role:'student',email:email||null});
      } else if(path === 'login'){
        if(user_id.length<2||user_id.length>150||!password||password.length>128)
          return respond({detail:'Enter your username and password.'},422);
        body=JSON.stringify({user_id,password});
      } else if(path === 'change-password'){
        const current_password=field('current_password'), new_password=field('new_password');
        if (!current_password||current_password.length>128||!strong(new_password)||current_password===new_password)
          return respond({detail:'Use a different password of at least 8 characters.'},422);
        body=JSON.stringify({current_password,new_password});
      } else {
        if(!user_id||user_id.length>150)return respond({detail:'Enter a username or email.'},422);
        body=JSON.stringify({username_or_email:user_id});
      }
    }
    const targetMap: Record<string, string> = {
      login: 'auth/login',
      signup: 'auth/signup',
      session: 'identity/me',
      recover: 'identity/password/recovery',
      'change-password': 'identity/password/change',
      logout: 'auth/logout',
      'google-login': 'auth/google/exchange',
      'otp-request': 'auth/email-otp/request',
      'otp-verify': 'auth/email-otp/verify',
    };
    const target = targetMap[path] ?? ('school/' + path);
    const upstream = await fetch(base.replace(/\/$/,'') + '/api/' + target, {
      method: request.method, headers, body, cache:'no-store', redirect:'error', signal:AbortSignal.timeout(15000),
    });
    if (logout) return clear(upstream.ok ? respond({signedOut:true},200) : unavailable());
    if (upstream.status >= 500) return unavailable();
    const data = await upstream.json();
    if (!upstream.ok) {
      if (login || path === 'recover' || path === 'change-password') {
        const detail = upstream.status===429 ? 'Too many attempts. Please wait and try again.' :
          path==='signup' ? 'Could not create your account. Check the details or try a different username.' :
          path==='change-password' ? 'Could not change your password. Check your current password.' :
          path==='recover' ? 'Recovery is currently unavailable.' : 'Sign-in failed. Check your account and try again.';
        return respond({detail},upstream.status);
      }
      // Do not echo validation inputs such as passwords.
      const detail = typeof data.detail === 'string' ? data.detail :
        (upstream.status === 422 ? 'Check the form values.' : 'Request refused. Please try again later.');
      const failure = respond({detail}, upstream.status);
      return !login && upstream.status === 401 ? clear(failure) : failure;
    }
    if (path==='session') {
      if(typeof data?.username!=='string'||!data.username||typeof data.name!=='string'||typeof data.role!=='string')return unavailable();
      return respond({username:data.username,name:data.name,role:data.role},200);
    }
    if (path==='recover'||path==='change-password')return respond({ok:true},200);
    if (login) {
      if (typeof data.token !== 'string' || !data.token) return unavailable();
      const result = respond({signedIn:true}, 200);
      const sec = !local || request.nextUrl.protocol === 'https:';
      result.cookies.set(cookie, data.token, {...options, secure: sec});
      result.cookies.set(unifiedCookie, data.token, {...unifiedOptions, secure: sec});
      return result;
    }
    if (deleteAccount) {
      return clear(respond(data, upstream.status));
    }
    return respond(data, upstream.status);
  } catch {
    return logout ? clear(unavailable()) : unavailable();
  }
}
export const GET = school;
export const POST = school;
