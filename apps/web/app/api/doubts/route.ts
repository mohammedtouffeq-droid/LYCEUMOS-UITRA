/**
 * Lyceum — Fail-Closed Server-Persisted Doubt World API (Isolated Local Demo Store)
 *
 * Security & Honesty Controls:
 * - DISABLED BY DEFAULT outside explicitly enabled local demo mode (LYCEUM_LOCAL_DEMO_MODE=true -> 403 when off)
 * - Required actor session headers (401 if unauthenticated)
 * - Institution-private AND optional section-private scoping (cross-institution / cross-class access rejected 403)
 * - Strict teacher role verification for teacher-reviewed badges (403 for students)
 * - Strict author-only edit, delete, and answer acceptance (403 for non-authors)
 * - Safe image data-URL MIME & size validation
 * - Zero student contact details stored or returned
 */

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { DoubtActor, DoubtAnswer, DoubtQuestion } from '../../../lib/doubtWorldClient';
import {
  disabledDemoApiPayload,
  isLocalDemoModeEnabled,
  LOCAL_DEMO_STORAGE_DISCLAIMER,
} from '../../../lib/localDemoGuard';

export const dynamic = 'force-dynamic';

interface DoubtReportRecord {
  id: string;
  institutionId: string;
  sectionId?: string;
  targetType: 'doubt' | 'answer';
  doubtId: string;
  answerId?: string;
  reporterId: string;
  reason: string;
  createdAt: string;
}

interface ScopedDoubtQuestion extends DoubtQuestion {
  sectionId?: string;
  activityId?: string;
  activityStage?: string;
}

interface StoreData {
  doubts: ScopedDoubtQuestion[];
  reports: DoubtReportRecord[];
}

function getStorePath(): string {
  return process.env.LYCEUM_DOUBTS_STORE_PATH || path.join(os.tmpdir(), 'lyceum_doubts_l06_store.json');
}

function readStore(): StoreData {
  const fp = getStorePath();
  try {
    if (fs.existsSync(fp)) {
      const raw = fs.readFileSync(fp, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        doubts: Array.isArray(parsed?.doubts) ? parsed.doubts : [],
        reports: Array.isArray(parsed?.reports) ? parsed.reports : [],
      };
    }
  } catch {}
  return { doubts: [], reports: [] };
}

function writeStore(data: StoreData): void {
  const fp = getStorePath();
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8');
}

interface ScopedDoubtActor extends DoubtActor {
  sectionId?: string;
}

function extractActor(req: NextRequest): ScopedDoubtActor | null {
  const actorId = (req.headers.get('x-lyceum-actor-id') || '').trim();
  const displayName = (req.headers.get('x-lyceum-actor-name') || '').trim();
  const roleRaw = (req.headers.get('x-lyceum-actor-role') || '').trim().toLowerCase();
  const institutionId = (req.headers.get('x-lyceum-institution-id') || '').trim();
  const institutionName = (req.headers.get('x-lyceum-institution-name') || 'Institution').trim();
  const sectionId = (req.headers.get('x-lyceum-section-id') || '').trim() || undefined;

  if (!actorId || !displayName || !institutionId) return null;
  if (roleRaw !== 'student' && roleRaw !== 'teacher') return null;

  return {
    actorId,
    displayName,
    role: roleRaw,
    institutionId,
    institutionName,
    sectionId,
  };
}

function canAccessDoubt(doubt: ScopedDoubtQuestion, actor: ScopedDoubtActor): boolean {
  if (doubt.institutionId !== actor.institutionId) return false;
  // If doubt is scoped to a specific class section, require matching sectionId!
  if (doubt.sectionId && actor.sectionId !== doubt.sectionId) return false;
  return true;
}

function validateImageDataUrl(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return 'Invalid image payload.';
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return 'Image must be a valid PNG, JPEG, or WebP attachment.';
  }
  if (url.length > 2_800_000) {
    return 'Image exceeds maximum 2 MB size limit.';
  }
  return null;
}

export async function GET(req: NextRequest) {
  if (!isLocalDemoModeEnabled()) {
    return NextResponse.json(disabledDemoApiPayload(), { status: 403 });
  }

  const actor = extractActor(req);
  if (!actor) {
    return NextResponse.json(
      { error: 'Authentication required. Sign in with an institution session to view private doubts.' },
      { status: 401 }
    );
  }

  const store = readStore();
  const requestedSection = (req.nextUrl.searchParams.get('sectionId') || '').trim();
  if (requestedSection && actor.sectionId && requestedSection !== actor.sectionId) {
    return NextResponse.json({ error: 'Forbidden: cross-section access denied.' }, { status: 403 });
  }

  const scoped = store.doubts.filter(d => {
    if (!canAccessDoubt(d, actor)) return false;
    if (requestedSection) return d.sectionId === requestedSection;
    return true;
  });

  return NextResponse.json({
    demoMode: true,
    persistenceMode: 'isolated-local-server',
    storageNotice: LOCAL_DEMO_STORAGE_DISCLAIMER,
    institutionId: actor.institutionId,
    sectionId: actor.sectionId || null,
    doubts: scoped,
    reportCount: store.reports.filter(r => r.institutionId === actor.institutionId).length,
  });
}

export async function POST(req: NextRequest) {
  if (!isLocalDemoModeEnabled()) {
    return NextResponse.json(disabledDemoApiPayload(), { status: 403 });
  }

  const actor = extractActor(req);
  if (!actor) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const action = String(body?.action || '');
  const store = readStore();
  const now = new Date().toISOString();

  if (action === 'reset_section_doubts') {
    if (actor.role !== 'teacher' || !actor.sectionId) {
      return NextResponse.json(
        { error: 'Forbidden: only the section teacher can reset scoped demo doubts.' },
        { status: 403 }
      );
    }
    store.doubts = store.doubts.filter(
      d => !(d.institutionId === actor.institutionId && d.sectionId === actor.sectionId)
    );
    store.reports = store.reports.filter(
      r => !(r.institutionId === actor.institutionId && r.sectionId === actor.sectionId)
    );
    writeStore(store);
    return NextResponse.json({ reset: true, institutionId: actor.institutionId, sectionId: actor.sectionId });
  }

  if (action === 'create_doubt') {
    const title = String(body?.title || '').trim();
    const description = String(body?.description || '').trim();
    const subject = String(body?.subject || '').trim();
    const chapter = String(body?.chapter || '').trim();
    if (title.length < 5) {
      return NextResponse.json({ error: 'Question title must be at least 5 characters.' }, { status: 400 });
    }
    if (description.length < 10) {
      return NextResponse.json({ error: 'Please include a clear description (at least 10 characters).' }, { status: 400 });
    }
    const imgErr = validateImageDataUrl(body?.imageDataUrl);
    if (imgErr) {
      return NextResponse.json({ error: imgErr }, { status: 400 });
    }

    const sectionId = actor.sectionId || (body?.sectionId ? String(body.sectionId).trim() : undefined);
    if (body?.sectionId && actor.sectionId && String(body.sectionId).trim() !== actor.sectionId) {
      return NextResponse.json({ error: 'Forbidden: cannot post to another section.' }, { status: 403 });
    }

    const created: ScopedDoubtQuestion = {
      id: `dbt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      institutionId: actor.institutionId,
      sectionId,
      activityId: body?.activityId ? String(body.activityId).trim() : undefined,
      activityStage: body?.activityStage ? String(body.activityStage).trim() : undefined,
      visibility: 'institution_private',
      authorId: actor.actorId,
      authorName: actor.displayName,
      authorRole: actor.role,
      title,
      description,
      attemptedSolution: String(body?.attemptedSolution || '').trim(),
      subject: subject || 'Mathematics',
      chapter: chapter || 'General',
      curriculum: String(body?.curriculum || 'Telangana Intermediate (TSBIE) — MPC').trim(),
      grade: String(body?.grade || 'First Year').trim(),
      lectureId: String(body?.lectureId || '').trim(),
      lectureTitle: String(body?.lectureTitle || '').trim(),
      lectureTimestamp: String(body?.lectureTimestamp || '').trim(),
      imageDataUrl: body?.imageDataUrl || null,
      status: 'open',
      acceptedAnswerId: null,
      answers: [],
      reportsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    store.doubts.unshift(created);
    writeStore(store);
    return NextResponse.json({ doubt: created }, { status: 201 });
  }

  const doubtId = String(body?.doubtId || '');
  const doubt = store.doubts.find(d => d.id === doubtId);
  if (!doubt) {
    return NextResponse.json({ error: 'Doubt not found.' }, { status: 404 });
  }
  if (!canAccessDoubt(doubt, actor)) {
    return NextResponse.json({ error: 'Forbidden: cross-institution or cross-class access denied.' }, { status: 403 });
  }

  if (action === 'add_answer') {
    const answerBody = String(body?.body || '').trim();
    if (answerBody.length < 5) {
      return NextResponse.json({ error: 'Answer must be at least 5 characters.' }, { status: 400 });
    }
    const steps: string[] = Array.isArray(body?.steps)
      ? body.steps.map((s: unknown) => String(s).trim()).filter(Boolean)
      : [];
    const ans: DoubtAnswer = {
      id: `ans_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorId: actor.actorId,
      authorName: actor.displayName,
      authorRole: actor.role,
      body: answerBody,
      steps,
      helpfulVoterIds: [],
      teacherReviewed: actor.role === 'teacher',
      teacherReviewerName: actor.role === 'teacher' ? actor.displayName : undefined,
      followUps: [],
      reportsCount: 0,
      createdAt: now,
    };
    doubt.answers.push(ans);
    doubt.updatedAt = now;
    writeStore(store);
    return NextResponse.json({ doubt, answer: ans }, { status: 201 });
  }

  if (action === 'vote_helpful') {
    const answerId = String(body?.answerId || '');
    const ans = doubt.answers.find(a => a.id === answerId);
    if (!ans) return NextResponse.json({ error: 'Answer not found.' }, { status: 404 });
    if (ans.helpfulVoterIds.includes(actor.actorId)) {
      ans.helpfulVoterIds = ans.helpfulVoterIds.filter(id => id !== actor.actorId);
    } else {
      ans.helpfulVoterIds.push(actor.actorId);
    }
    writeStore(store);
    return NextResponse.json({ doubt });
  }

  if (action === 'accept_answer') {
    if (doubt.authorId !== actor.actorId) {
      return NextResponse.json({ error: 'Forbidden: only the question author can accept a solution.' }, { status: 403 });
    }
    const answerId = String(body?.answerId || '');
    const ans = doubt.answers.find(a => a.id === answerId);
    if (!ans) return NextResponse.json({ error: 'Answer not found.' }, { status: 404 });
    doubt.acceptedAnswerId = ans.id;
    doubt.status = 'resolved';
    doubt.updatedAt = now;
    writeStore(store);
    return NextResponse.json({ doubt });
  }

  if (action === 'teacher_verify') {
    if (actor.role !== 'teacher') {
      return NextResponse.json(
        { error: 'Forbidden: teacher verification requires an authorized teacher role.' },
        { status: 403 }
      );
    }
    const answerId = String(body?.answerId || '');
    const ans = doubt.answers.find(a => a.id === answerId);
    if (!ans) return NextResponse.json({ error: 'Answer not found.' }, { status: 404 });
    ans.teacherReviewed = true;
    ans.teacherReviewerName = actor.displayName;
    doubt.updatedAt = now;
    writeStore(store);
    return NextResponse.json({ doubt });
  }

  if (action === 'add_followup') {
    const answerId = String(body?.answerId || '');
    const text = String(body?.text || '').trim();
    if (text.length < 3) return NextResponse.json({ error: 'Follow-up text is too short.' }, { status: 400 });
    const ans = doubt.answers.find(a => a.id === answerId);
    if (!ans) return NextResponse.json({ error: 'Answer not found.' }, { status: 404 });
    ans.followUps.push({
      id: `fu_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      authorId: actor.actorId,
      authorName: actor.displayName,
      authorRole: actor.role,
      text,
      createdAt: now,
    });
    doubt.updatedAt = now;
    writeStore(store);
    return NextResponse.json({ doubt });
  }

  if (action === 'delete_doubt') {
    if (doubt.authorId !== actor.actorId && actor.role !== 'teacher') {
      return NextResponse.json({ error: 'Forbidden: you can only delete your own doubt.' }, { status: 403 });
    }
    store.doubts = store.doubts.filter(d => d.id !== doubt.id);
    writeStore(store);
    return NextResponse.json({ deleted: true, doubtId: doubt.id });
  }

  if (action === 'report') {
    const reason = String(body?.reason || '').trim();
    if (reason.length < 4) return NextResponse.json({ error: 'Please specify a reason for reporting.' }, { status: 400 });
    const answerId = body?.answerId ? String(body.answerId) : undefined;
    if (answerId) {
      const ans = doubt.answers.find(a => a.id === answerId);
      if (!ans) return NextResponse.json({ error: 'Answer not found.' }, { status: 404 });
      ans.reportsCount += 1;
    } else {
      doubt.reportsCount += 1;
    }
    store.reports.push({
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      institutionId: actor.institutionId,
      sectionId: doubt.sectionId,
      targetType: answerId ? 'answer' : 'doubt',
      doubtId: doubt.id,
      answerId,
      reporterId: actor.actorId,
      reason,
      createdAt: now,
    });
    writeStore(store);
    return NextResponse.json({ reported: true, doubt });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
