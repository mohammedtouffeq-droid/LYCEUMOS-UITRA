import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const cookie = 'lyceum_school_session';
const options = { httpOnly: true, sameSite: 'strict' as const, path: '/api/school' };
const routes = /^(me|login|logout|sync(?:\/reset)?|onboarding\/(?:request|requests|redeem|[1-9]\d*\/approve)|recovery\/(?:request|confirm)|institutions\/[1-9]\d*\/(?:sections|invites)|sections\/[1-9]\d*(?:\/enroll|\/remove|\/tasks(?:\/[1-9]\d*\/(?:submit|draft|grade))?|\/questions(?:\/[1-9]\d*\/reply)?)?)$/;

function respond(data: unknown, status: number) {
  return NextResponse.json(data, {status, headers: {'Cache-Control': 'private, no-store'}});
}

// Keep the school account independent of guest mode and browser-stored social identities.
async function school(request: NextRequest, context: {params: Promise<{parts: string[]}>}) {
  const path = (await context.params).parts.join('/');
  const login = path === 'login';
  const logout = path === 'logout';
  const isPublicRecovery = path === 'recovery/request' || path === 'recovery/confirm';
  const post = request.method === 'POST';
  if (!routes.test(path) || (post && /^(me|onboarding\/requests|sections\/\d+)$/.test(path)) || (!post && !/^(me|sync|onboarding\/requests|sections\/\d+)$/.test(path))) {
    return respond({detail: 'Unknown school action.'}, 404);
  }
  if (post && (!request.headers.get('content-type')?.startsWith('application/json') ||
      request.headers.get('x-lyceum-school') !== '1' ||
      (request.headers.get('sec-fetch-site') && request.headers.get('sec-fetch-site') !== 'same-origin'))) {
    return respond({detail: 'Use the school workspace to make changes.'}, 403);
  }
  const token = request.cookies.get(cookie)?.value;
  const unavailable = () => respond({detail: 'School service unavailable. Check the connection before retrying.'}, 503);
  const clear = (result: NextResponse) => {
    result.cookies.set(cookie, '', {...options, maxAge: 0});
    return result;
  };
  if (!login && !isPublicRecovery && !token) return respond({detail: 'Sign in with your school account.'}, 401);
  try {
    const base = process.env.LYCEUM_BACKEND_URL;
    if (!base) return logout ? clear(unavailable()) : unavailable();
    const url = new URL(base);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) {
      return logout ? clear(unavailable()) : unavailable();
    }
    const headers = new Headers({'Content-Type':'application/json'});
    if (!login && token) headers.set('Authorization', 'Bearer ' + token);
    const actor = request.headers.get('x-school-actor');
    if (actor) headers.set('x-school-actor', actor);
    const body = post ? await request.text() : undefined;
    if (body && body.length > 50000) return respond({detail:'Please shorten your response.'}, 413);
    const target = login || logout ? 'auth/' + path : 'school/' + path;
    const upstream = await fetch(base.replace(/\/$/,'') + '/api/' + target, {
      method: request.method, headers, body, cache:'no-store', redirect:'error', signal:AbortSignal.timeout(15000),
    });
    if (logout) return clear(upstream.ok ? respond({signedOut:true},200) : unavailable());
    if (upstream.status >= 500) return unavailable();
    const data = await upstream.json();
    if (!upstream.ok) {
      // Do not echo validation inputs such as passwords.
      const detail = typeof data.detail === 'string' ? data.detail :
        (upstream.status === 422 ? 'Check the form values.' : 'Request refused. Please try again later.');
      const failure = respond({detail}, upstream.status);
      return !login && upstream.status === 401 ? clear(failure) : failure;
    }
    if (login) {
      if (typeof data.token !== 'string' || !data.token) return unavailable();
      const result = respond({signedIn:true}, 200);
      result.cookies.set(cookie, data.token, {...options, secure: !local || request.nextUrl.protocol === 'https:'});
      return result;
    }
    return respond(data, upstream.status);
  } catch {
    return logout ? clear(unavailable()) : unavailable();
  }
}
export const GET = school;
export const POST = school;
