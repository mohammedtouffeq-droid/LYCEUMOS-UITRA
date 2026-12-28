/**
 * Lyceum — Labelled Local Test Stream (Offline Demo Verification Only)
 *
 * Disabled by default outside explicit LYCEUM_LOCAL_DEMO_MODE=true.
 * Emits incremental SSE chunks matching backend/lyceum_ai_engine/routers/tutor_chat.py
 * format (`data: {"text": "..."}`) with explicit non-live header so automated tests
 * can verify incremental streaming, Stop cancellation, and request superseding
 * without paid APIs or falsely claiming live provider output.
 */

import { NextRequest, NextResponse } from 'next/server';
import { disabledDemoApiPayload, isLocalDemoModeEnabled } from '../../../../lib/localDemoGuard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isLocalDemoModeEnabled()) {
    return NextResponse.json(disabledDemoApiPayload(), { status: 403 });
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {}

  const question = String(body?.question || body?.message || 'Matrices check').trim().slice(0, 200);
  const delayMs = Math.min(Math.max(Number(body?.delayMs ?? 140), 20), 600);
  const chunks = [
    `[Local Test Stream] Question received: ${question}\n`,
    'Step 1: Verify inner dimensions match before multiplying matrices.\n',
    'Step 2: Multiply row entries by column entries preserving negative signs.\n',
    'Step 3: Sum the individual products carefully.\n',
    'Step 4: State both the scalar/matrix result and output dimensions.',
  ];

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for (const chunk of chunks) {
          if (req.signal.aborted) {
            break;
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`));
          await new Promise<void>(resolve => {
            const t = setTimeout(resolve, delayMs);
            req.signal.addEventListener(
              'abort',
              () => {
                clearTimeout(t);
                resolve();
              },
              { once: true }
            );
          });
        }
        if (!req.signal.aborted) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ done: true, grounded: false, live: false, testStream: true })}\n\n`)
          );
        }
      } finally {
        try {
          controller.close();
        } catch {}
      }
    },
  });

  return new NextResponse(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      'x-lyceum-test-stream': 'true',
    },
  });
}
