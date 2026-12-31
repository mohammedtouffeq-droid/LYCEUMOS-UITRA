import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function buildSystemPrompt(opts: {
  teachingMode: string;
  subject: string;
  chapter: string;
  curriculum: string;
  language: string;
}): string {
  const modeRule =
    opts.teachingMode === 'hint' || opts.teachingMode === 'socratic_hint'
      ? 'Give ONLY a crisp Socratic hint and guiding question. Do NOT reveal the final numerical answer yet.'
      : opts.teachingMode === 'test-me' || opts.teachingMode === 'anti_cheat_exam'
        ? 'Quiz the student with a clear unassisted check question and wait for their attempt before revealing the final answer.'
        : opts.teachingMode === 'find-mistake' || opts.teachingMode === 'diagnose_mistake'
          ? 'Diagnose the exact conceptual or algebraic mistake step-by-step and guide the student to correct it.'
          : opts.teachingMode === 'simpler'
            ? 'Explain in ultra-simple everyday intuition first, then show the clean formula and 1 short example.'
            : opts.teachingMode === 'exam-prep'
              ? 'Give an exam-ready structured answer with formula, marking steps, common traps, and a quick practice check.'
              : 'Teach clearly step-by-step like a world-class personal mentor. Be warm, concise, accurate, and never invent fake textbook page numbers.';

  return [
    'You are Lyceum AI Academic Tutor — a clear, honest, world-class mentor for global school, board, entrance (JEE/NEET/SAT/IB/IGCSE), and university students.',
    `Preferred explanation language: ${opts.language}.`,
    `Active curriculum context: ${opts.curriculum || 'Global Syllabus'} | Subject: ${opts.subject || 'General'} | Chapter: ${opts.chapter || 'General'}.`,
    `Teaching mode (${opts.teachingMode}): ${modeRule}`,
    'If the student greets you casually (like "hi", "yoo", "whats up"), respond warmly like a real human tutor and ask what subject or chapter they want to master today.',
  ].join('\n');
}

function makeSseTextResponse(text: string, provider: string, model: string, isLive: boolean): Response {
  const encoder = new TextEncoder();
  const chunks = text.match(/[\s\S]{1,120}/g) || [text];
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({ source: isLive ? `live-${provider}` : 'deterministic-socratic-fallback', provider, model, live: isLive })}\n\n`
        )
      );
      for (const chunk of chunks) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ text: chunk, token: chunk, live: isLive, grounded: isLive })}\n\n`)
        );
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
  const headers: Record<string, string> = {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-store',
    'X-Accel-Buffering': 'no',
  };
  if (isLive) {
    headers['x-lyceum-live-provider'] = provider;
  }
  return new Response(stream, { status: 200, headers });
}

async function callGemini(apiKey: string, systemPrompt: string, question: string, signal: AbortSignal): Promise<string | null> {
  const model = 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: question }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 1400 },
    }),
    signal,
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p?.text || '').join('') || '';
  return text.trim() || null;
}

async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  question: string,
  signal: AbortSignal,
  extraHeaders?: Record<string, string>
): Promise<string | null> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(extraHeaders || {}),
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 1400,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
    }),
    signal,
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return String(text).trim() || null;
}

/**
 * Live Multi-Model Socratic AI Tutor Streaming Proxy
 *
 * Priority:
 * 1. User's own BYOK key via x-user-api-key header (never logged, never stored on server)
 * 2. Server env keys (GEMINI_API_KEY / GROQ_API_KEY / OPENROUTER_API_KEY)
 * 3. FastAPI backend LYCEUM_BACKEND_URL/api/tutor/socratic/stream
 * 4. Honest 503 so client cleanly falls back to the Verified Offline STEM Engine
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = String(body?.question || body?.message || '').trim();
    if (question.length < 1) {
      return NextResponse.json({ error: 'Please enter a valid question.' }, { status: 400 });
    }

    const teachingMode = String(body?.teaching_mode || body?.mode || 'basics').slice(0, 40);
    const subject = String(body?.subject || 'General').slice(0, 80);
    const chapter = String(body?.chapter || '').slice(0, 120);
    const curriculum = String(body?.curriculum || '').slice(0, 120);
    const language = String(body?.language || 'English').slice(0, 40);
    const preferredProvider = String(body?.preferred_provider || req.headers.get('x-user-provider') || '').toLowerCase();

    const systemPrompt = buildSystemPrompt({ teachingMode, subject, chapter, curriculum, language });

    // 1. User BYOK key (strictly isolated — if user provides a personal key, NEVER fall back to server keys)
    const userKey = (req.headers.get('x-user-api-key') || '').trim();
    if (userKey) {
      const detectedProvider =
        preferredProvider ||
        (userKey.startsWith('gsk_') ? 'groq' : userKey.startsWith('sk-or-') ? 'openrouter' : 'gemini');

      let reply: string | null = null;
      let modelUsed = 'gemini-2.5-flash';

      if (detectedProvider === 'groq') {
        modelUsed = 'llama-3.3-70b-versatile';
        reply = await callOpenAiCompatible(
          'https://api.groq.com/openai/v1/chat/completions',
          userKey,
          modelUsed,
          systemPrompt,
          question,
          req.signal
        );
      } else if (detectedProvider === 'openrouter') {
        modelUsed = 'meta-llama/llama-3.3-70b-instruct:free';
        reply = await callOpenAiCompatible(
          'https://openrouter.ai/api/v1/chat/completions',
          userKey,
          modelUsed,
          systemPrompt,
          question,
          req.signal,
          { 'HTTP-Referer': 'https://lyceumos-uitra-murex.vercel.app', 'X-Title': 'Lyceum AI Tutor' }
        );
      } else {
        reply = await callGemini(userKey, systemPrompt, question, req.signal);
      }

      if (reply) {
        return makeSseTextResponse(reply, `byok-${detectedProvider}`, modelUsed, true);
      }
      return NextResponse.json(
        { error: `Your personal ${detectedProvider} API key was rejected or rate-limited. Check the key or switch to Verified Offline Mode.` },
        { status: 502 }
      );
    }

    // 2. Server-configured free-tier AI keys (if set in Vercel/Render env)
    const serverGemini = (process.env.GEMINI_API_KEY || '').trim();
    if (serverGemini) {
      const reply = await callGemini(serverGemini, systemPrompt, question, req.signal);
      if (reply) return makeSseTextResponse(reply, 'gemini', 'gemini-2.5-flash', true);
    }

    const serverGroq = (process.env.GROQ_API_KEY || '').trim();
    if (serverGroq) {
      const reply = await callOpenAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        serverGroq,
        'llama-3.3-70b-versatile',
        systemPrompt,
        question,
        req.signal
      );
      if (reply) return makeSseTextResponse(reply, 'groq', 'llama-3.3-70b-versatile', true);
    }

    const serverOpenRouter = (process.env.OPENROUTER_API_KEY || '').trim();
    if (serverOpenRouter) {
      const reply = await callOpenAiCompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        serverOpenRouter,
        'meta-llama/llama-3.3-70b-instruct:free',
        systemPrompt,
        question,
        req.signal,
        { 'HTTP-Referer': 'https://lyceumos-uitra-murex.vercel.app', 'X-Title': 'Lyceum AI Tutor' }
      );
      if (reply) return makeSseTextResponse(reply, 'openrouter', 'llama-3.3-70b-instruct:free', true);
    }

    // 3. FastAPI backend streaming proxy (if configured)
    const backendBase = (process.env.LYCEUM_BACKEND_URL || '').trim();
    if (backendBase) {
      const upstream = await fetch(backendBase.replace(/\/$/, '') + '/api/tutor/socratic/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          teaching_mode: teachingMode,
          subject,
          chapter,
          curriculum,
          language,
        }),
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

    // 4. Honestly report unavailable so UI seamlessly uses Verified Offline STEM + Greeting Engine
    return NextResponse.json(
      { error: 'No live AI provider key configured on server or browser.' },
      { status: 503 }
    );
  } catch {
    return NextResponse.json({ error: 'Tutor stream request failed.' }, { status: 500 });
  }
}
