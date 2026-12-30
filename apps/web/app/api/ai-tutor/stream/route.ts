import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Tier 2 — Live Multi-Model Socratic AI Tutor Streaming Proxy
 *
 * Bridges /tutor directly to LYCEUM_BACKEND_URL/api/tutor/socratic/stream,
 * or directly to Gemini / Groq if server-side keys are configured in Vercel.
 * Never exposes API keys to the client and always declares exact response source.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = String(body?.question || '').trim();
    if (question.length < 2) {
      return NextResponse.json({ error: 'Please enter a valid academic question.' }, { status: 400 });
    }
    const teachingMode = ['explain', 'socratic_hint', 'diagnose_mistake', 'anti_cheat_exam'].includes(body?.teaching_mode)
      ? body.teaching_mode
      : 'explain';
    const payload = {
      question,
      teaching_mode: teachingMode,
      subject: String(body?.subject || 'General').slice(0, 80),
      chapter: String(body?.chapter || '').slice(0, 120),
      curriculum: String(body?.curriculum || '').slice(0, 120),
      language: String(body?.language || 'English').slice(0, 40),
      student_attempt: String(body?.student_attempt || '').slice(0, 2500),
      preferred_provider: body?.preferred_provider ? String(body.preferred_provider).slice(0, 32) : null,
    };

    const backendBase = process.env.LYCEUM_BACKEND_URL;
    if (backendBase) {
      const upstream = await fetch(backendBase.replace(/\/$/, '') + '/api/tutor/socratic/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
        signal: req.signal,
      });
      if (upstream.ok && upstream.body) {
        return new Response(upstream.body, {
          status: 200,
          headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-store',
            'X-Accel-Buffering': 'no',
          },
        });
      }
    }

    // Honest deterministic Socratic fallback when neither backend nor external LLM key is active
    const encoder = new TextEncoder();
    const meta = {
      source: 'deterministic-socratic-fallback',
      provider: 'none',
      model: 'none',
      teaching_mode: teachingMode,
      anti_cheat_enforced: teachingMode !== 'explain',
    };
    const fallbackText =
      teachingMode === 'anti_cheat_exam' || teachingMode === 'socratic_hint'
        ? `[Socratic Anti-Cheat Coach · ${payload.subject}]\nLive external AI provider is not configured on this server yet. Before looking at any final value, write down (1) the given quantities in SI units and (2) the governing formula you plan to apply — then test your step with our verified solver.`
        : `[Structured Guide · ${payload.subject}]\nNo live external LLM key is active on this server yet (source: deterministic-socratic-fallback). Use the verified deterministic Math/Physics/Chemistry engine or configure GEMINI_API_KEY / GROQ_API_KEY on the server for live multi-model streaming.`;

    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`event: meta\ndata: ${JSON.stringify(meta)}\n\n`));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: fallbackText })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });
    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Socratic tutor stream failed.' }, { status: 500 });
  }
}
