import {NextRequest, NextResponse} from 'next/server';

export const dynamic = 'force-dynamic';

function backendBase() {
  return (process.env.LYCEUM_BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
}

function buildTarget(request: NextRequest, path: string[]) {
  const suffix = path.map(part => encodeURIComponent(part)).join('/');
  return `${backendBase()}/api/${suffix}${request.nextUrl.search}`;
}

async function proxy(request: NextRequest, context: {params: Promise<{path: string[]}>}) {
  const {path} = await context.params;
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');
  headers.delete('connection');

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: 'manual',
    cache: 'no-store',
  };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = await request.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await fetch(buildTarget(request, path), init);
  } catch {
    return NextResponse.json({detail: 'Backend unavailable.'}, {status: 503});
  }

  const responseHeaders = new Headers();
  for (const [key, value] of upstream.headers) {
    if (!['connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length'].includes(key.toLowerCase())) {
      responseHeaders.append(key, value);
    }
  }

  const result = new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });

  const cookies = typeof upstream.headers.getSetCookie === 'function' ? upstream.headers.getSetCookie() : [];
  for (const cookie of cookies) result.headers.append('set-cookie', cookie);
  return result;
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
export const HEAD = proxy;
