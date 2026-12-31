/**
 * Lyceum — Fail-Closed Private Study Group & Teacher Workflow API (Local Demo Only)
 *
 * Enforces:
 * - DISABLED BY DEFAULT outside LYCEUM_LOCAL_DEMO_MODE=true (HTTP 403 fail-closed)
 * - Strict institution + section isolation (cross-class / cross-institution blocked 403)
 * - Strict teacher-only actions (publish_activity, mark_reviewed, reset_demo -> 403 for students)
 * - Teacher answer keys stripped from ALL learner responses
 * - Idempotent network submission tracking via submissionId (retries never duplicate counts)
 * - Separate tracking of first answer, requested assistance, independent exit, 48h follow-up & pending review
 * - Live class totals & anonymized 1-page report computed strictly from genuine demo actions
 */

import { classEvidence, nextTransfer, gradeTransfer, describeAttempt, followupDelay, type Attempt } from '../../../lib/transferReview';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  disabledDemoApiPayload,
  isLocalDemoModeEnabled,
  LOCAL_DEMO_NOTICE,
  LOCAL_DEMO_STORAGE_DISCLAIMER,
} from '../../../lib/localDemoGuard';
import {
  evaluateClassroomStage,
  evaluateIndependentExit,
  findDemoPersona,
  findDemoSection,
  MATRICES_CLASSROOM_ACTIVITY,
  type ClassroomStageId,
  type DemoPersona,
  type DemoSectionRoster,
} from '../../../lib/matricesClassroomActivity';

export const dynamic = 'force-dynamic';

interface StageSubmissionRecord {
  stageId: ClassroomStageId;
  answer: string;
  correct: boolean;
  review?: boolean;
  status: 'correct' | 'incorrect' | 'needs_teacher_review';
  needsTeacherReview: boolean;
  signErrorConfirmed: boolean;
  feedback: string;
  submissionId: string;
  submittedAt: string;
}

interface HintRequestRecord {
  stageId: ClassroomStageId;
  language: 'English' | 'Roman Hindi';
  requestedAt: string;
  submissionId?: string;
}

interface ExitAttemptRecord {
  resultAnswer: string;
  dimensionsAnswer: string;
  firstProductFollowUp?: string;
  correct: boolean;
  signErrorStatus: 'none' | 'ambiguous_needs_first_product' | 'confirmed_sign_error' | 'other_error';
  followUpPrompt?: string;
  feedback: string;
  submissionId: string;
  submittedAt: string;
}

interface LearnerRecord {
  actorId: string;
  displayName: string;
  firstAnswers: Partial<Record<ClassroomStageId, StageSubmissionRecord>>;
  latestAnswers: Partial<Record<ClassroomStageId, StageSubmissionRecord>>;
  assistanceRequests: HintRequestRecord[];
  independentExit: ExitAttemptRecord | null;
  followup48h: StageSubmissionRecord | null;
  transfers?: Attempt[];
  pendingReview: boolean;
  reviewedAt: string | null;
  reviewedBy: string | null;
  startedAt: string | null;
}

interface SectionClassroomState {
  institutionId: string;
  sectionId: string;
  published: boolean;
  publishedAt: string | null;
  publishedBy: string | null;
  processedSubmissionIds: string[];
  learners: Record<string, LearnerRecord>;
}

interface ClassroomStoreFile {
  sections: Record<string, SectionClassroomState>;
}

function getStorePath(): string {
  return process.env.LYCEUM_CLASSROOM_STORE_PATH || path.join(os.tmpdir(), 'lyceum_classroom_demo_store.json');
}

function getDoubtsStorePath(): string {
  return process.env.LYCEUM_DOUBTS_STORE_PATH || path.join(os.tmpdir(), 'lyceum_doubts_l06_store.json');
}

function sectionKey(institutionId: string, sectionId: string): string {
  return `${institutionId}::${sectionId}`;
}

function readStore(): ClassroomStoreFile {
  const fp = getStorePath();
  try {
    if (fs.existsSync(fp)) {
      const parsed = JSON.parse(fs.readFileSync(fp, 'utf-8'));
      if (parsed && typeof parsed.sections === 'object') {
        return { sections: parsed.sections };
      }
    }
  } catch {}
  return { sections: {} };
}

function writeStore(data: ClassroomStoreFile): void {
  const fp = getStorePath();
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), 'utf-8');
}

function clearScopedSectionDoubts(institutionId: string, sectionId: string): void {
  const fp = getDoubtsStorePath();
  try {
    if (!fs.existsSync(fp)) return;
    const parsed = JSON.parse(fs.readFileSync(fp, 'utf-8'));
    if (!parsed || !Array.isArray(parsed.doubts)) return;
    parsed.doubts = parsed.doubts.filter(
      (d: any) => !(d?.institutionId === institutionId && d?.sectionId === sectionId)
    );
    if (Array.isArray(parsed.reports)) {
      parsed.reports = parsed.reports.filter(
        (r: any) => !(r?.institutionId === institutionId && r?.sectionId === sectionId)
      );
    }
    fs.writeFileSync(fp, JSON.stringify(parsed, null, 2), 'utf-8');
  } catch {}
}

function makeEmptyLearner(p: DemoPersona): LearnerRecord {
  return {
    actorId: p.actorId,
    displayName: p.displayName,
    firstAnswers: {},
    latestAnswers: {},
    assistanceRequests: [],
    independentExit: null,
    followup48h: null,
    pendingReview: false,
    reviewedAt: null,
    reviewedBy: null,
    startedAt: null,
  };
}

function getOrCreateSectionState(store: ClassroomStoreFile, roster: DemoSectionRoster): SectionClassroomState {
  const key = sectionKey(roster.institutionId, roster.sectionId);
  let state = store.sections[key];
  if (!state) {
    const learners: Record<string, LearnerRecord> = {};
    for (const l of roster.learners) {
      learners[l.actorId] = makeEmptyLearner(l);
    }
    state = {
      institutionId: roster.institutionId,
      sectionId: roster.sectionId,
      published: false,
      publishedAt: null,
      publishedBy: null,
      processedSubmissionIds: [],
      learners,
    };
    store.sections[key] = state;
  } else {
    for (const l of roster.learners) {
      if (!state.learners[l.actorId]) state.learners[l.actorId] = makeEmptyLearner(l);
    }
  }
  return state;
}

function extractVerifiedDemoActor(req: NextRequest): { actor: DemoPersona; roster: DemoSectionRoster } | { error: string; status: number } {
  const actorId = (req.headers.get('x-lyceum-actor-id') || '').trim();
  const roleHeader = (req.headers.get('x-lyceum-actor-role') || '').trim().toLowerCase();
  const institutionId = (req.headers.get('x-lyceum-institution-id') || '').trim();
  const sectionId = (req.headers.get('x-lyceum-section-id') || '').trim();

  if (!actorId || !institutionId || !sectionId) {
    return { error: 'Authentication required. Select a fictional demo persona to access this section.', status: 401 };
  }

  const roster = findDemoSection(institutionId, sectionId);
  if (!roster) {
    return { error: 'Forbidden: unknown section or institution.', status: 403 };
  }

  // Verify the actor actually belongs to this roster (never trust arbitrary client role elevation!)
  const persona = findDemoPersona(institutionId, sectionId, actorId);
  if (!persona) {
    return { error: 'Forbidden: actor is not enrolled in this private section.', status: 403 };
  }
  if (roleHeader && roleHeader !== persona.role) {
    return { error: 'Forbidden: client-supplied role does not match section roster role.', status: 403 };
  }

  return { actor: persona, roster };
}

function buildTeacherReport(state: SectionClassroomState, roster: DemoSectionRoster) {
  const learnerList = roster.learners.map(p => state.learners[p.actorId] || makeEmptyLearner(p));
  const assigned = state.published ? learnerList.length : 0;

  let started = 0;
  let assisted = 0;
  let independentSubmitted = 0;
  let independentCorrect = 0;
  let pendingReview = 0;
  let confirmedSignErrors = 0;
  let ambiguousExitChecks = 0;
  let followup48hAttempted = 0;
  const reteachEvidence: string[] = [];

  learnerList.forEach((l, idx) => {
    const anonLabel = `Learner ${idx + 1}`;
    const hasStarted = Boolean(
      l.startedAt ||
        Object.keys(l.firstAnswers).length > 0 ||
        l.assistanceRequests.length > 0 ||
        l.independentExit !== null
    );
    if (hasStarted) started += 1;
    if (l.assistanceRequests.length > 0) assisted += 1;
    if (l.independentExit) {
      independentSubmitted += 1;
      if (l.independentExit.correct) independentCorrect += 1;
      if (l.independentExit.signErrorStatus === 'confirmed_sign_error') {
        confirmedSignErrors += 1;
        reteachEvidence.push(`${anonLabel}: independent exit 23 confirmed as +8 sign error on (−2 × 4).`);
      } else if (l.independentExit.signErrorStatus === 'ambiguous_needs_first_product') {
        ambiguousExitChecks += 1;
        reteachEvidence.push(`${anonLabel}: answered 23 on exit (awaiting first-product verification before assigning sign error).`);
      }
    }
    const guidedFirst = l.firstAnswers.guided_practice;
    if (guidedFirst?.signErrorConfirmed) {
      if (l.independentExit?.signErrorStatus !== 'confirmed_sign_error') {
        confirmedSignErrors += 1;
      }
      reteachEvidence.push(`${anonLabel}: wrong sign on guided practice first answer.`);
    }
    if (l.pendingReview) pendingReview += 1;
    if (l.followup48h) followup48hAttempted += 1;
  });

  const transfer = classEvidence(learnerList);
  const missing = state.published ? Math.max(0, assigned - started) : 0;

  let suggestedReteach = 'Publish the activity and wait for learner attempts before selecting a reteach step.';
  if (state.published) {
    if (transfer.slipped + transfer.revisit > 0) {
      suggestedReteach = 'Revisit signed multiplication with the learners who missed the delayed check. Ask for both products before naming a cause.';
    } else if (transfer.due > 0) {
      suggestedReteach = 'Collect the due follow-ups before deciding who needs more review.';
    } else if (transfer.tried > 0 && transfer.latestCorrect === transfer.tried && !ambiguousExitChecks && !confirmedSignErrors) {
      suggestedReteach = 'The latest fresh attempts are correct. Ask for one explanation and check again after a delay.';
    } else if (confirmedSignErrors > 0) {
      suggestedReteach = MATRICES_CLASSROOM_ACTIVITY.reteachRuleConfirmedSignError;
    } else if (ambiguousExitChecks > 0) {
      suggestedReteach = MATRICES_CLASSROOM_ACTIVITY.reteachRuleAmbiguous23;
    } else if (started === 0) {
      suggestedReteach = 'No learner has started yet. Confirm learners can open this assignment.';
    } else if (independentSubmitted > 0 && independentCorrect === independentSubmitted) {
      suggestedReteach =
        'All submitted exits were correct without in-app exit hints. Schedule the 48-hour follow-up item and follow up with missing learners.';
    } else {
      suggestedReteach = 'Review row-by-column product order and output dimensions (m×n by n×p → m×p) with struggling learners.';
    }
  }

  const anonymizedRows = learnerList.map((l, idx) => {
    const hasStarted = Boolean(
      l.startedAt || Object.keys(l.firstAnswers).length > 0 || l.assistanceRequests.length > 0 || l.independentExit
    );
    const guidedFirst = l.firstAnswers.guided_practice;
    return {
      anonymousId: `Learner ${idx + 1}`,
      status: !state.published ? 'Not Assigned' : hasStarted ? 'Attempted' : 'Missing',
      firstGuidedResult: guidedFirst
        ? guidedFirst.review ? 'Needs teacher review' : guidedFirst.correct
          ? 'Correct'
          : guidedFirst.status === 'needs_teacher_review'
            ? 'Needs Teacher Review'
            : guidedFirst.signErrorConfirmed
              ? 'Wrong sign (confirmed)'
              : 'Incorrect'
        : '—',
      assistanceRequested:
        l.assistanceRequests.length > 0
          ? `${l.assistanceRequests.length} hint (${l.assistanceRequests.map(h => h.language).join(', ')})`
          : 'None',
      independentExitResult: !l.independentExit
        ? 'Not submitted'
        : l.independentExit.correct
          ? 'Correct (7, 1×1)'
          : l.independentExit.signErrorStatus === 'ambiguous_needs_first_product'
            ? 'Incorrect (23 — needs 1st-product check)'
            : l.independentExit.signErrorStatus === 'confirmed_sign_error'
              ? 'Incorrect (confirmed sign error)'
              : 'Incorrect',
      reviewStatus: l.pendingReview ? 'Pending Review' : l.reviewedAt ? 'Reviewed' : '—',
      followup48hStatus: l.followup48h ? (l.followup48h.review ? 'Needs teacher review' : l.followup48h.correct ? 'Attempted · Correct' : 'Attempted · Incorrect') : 'Not yet attempted',
    };
  });

  return {
    assigned,
    started,
    missing,
    assisted,
    independentSubmitted,
    independentCorrect,
    pendingReview,
    confirmedSignErrors,
    ambiguousExitChecks,
    followup48hAttempted,
    transfer,
    suggestedReteach,
    reteachEvidence,
    anonymizedRows,
  };
}

function serializeForActor(state: SectionClassroomState, roster: DemoSectionRoster, actor: DemoPersona) {
  const record = state.learners[actor.actorId];
  const history = record?.transfers ?? [];
  const latest = history.at(-1);
  const isTeacher = actor.role === 'teacher';
  // NEVER send teacherKey to learners!
  const activity = {
    id: MATRICES_CLASSROOM_ACTIVITY.id,
    title: MATRICES_CLASSROOM_ACTIVITY.title,
    curriculum: MATRICES_CLASSROOM_ACTIVITY.curriculum,
    subject: MATRICES_CLASSROOM_ACTIVITY.subject,
    chapter: MATRICES_CLASSROOM_ACTIVITY.chapter,
    lessonTitle: MATRICES_CLASSROOM_ACTIVITY.lessonTitle,
    objective: MATRICES_CLASSROOM_ACTIVITY.objective,
    stages: MATRICES_CLASSROOM_ACTIVITY.stages.map(st => ({
      id: st.id,
      title: st.title,
      stageLabel: st.stageLabel,
      learnerPrompt: st.learnerPrompt,
      ...(isTeacher ? { teacherKey: st.teacherKey } : {}),
      isIndependentExit: st.isIndependentExit,
      isFollowUp48h: st.isFollowUp48h,
      isClassDoubt: st.isClassDoubt,
    })),
  };

  return {
    demoMode: true,
    demoNotice: LOCAL_DEMO_NOTICE,
    storageNotice: LOCAL_DEMO_STORAGE_DISCLAIMER,
    institutionId: roster.institutionId,
    institutionName: roster.institutionName,
    sectionId: roster.sectionId,
    sectionName: roster.sectionName,
    actor,
    published: state.published,
    publishedAt: state.publishedAt,
    publishedBy: state.publishedBy,
    activity,
    myProgress: !isTeacher && record ? { ...record, transfers: undefined } : null,
    transfer: !isTeacher && record && record.independentExit && record.independentExit.signErrorStatus !== 'ambiguous_needs_first_product' ? {
      count: history.length,
      next: nextTransfer(record, roster.learners.findIndex(l => l.actorId === actor.actorId)),
      last: latest ? describeAttempt(latest) : null
    } : null,
    teacherReport: isTeacher ? buildTeacherReport(state, roster) : null,
    teacherRosterProgress: isTeacher ? Object.values(state.learners) : null,
  };
}

export async function GET(req: NextRequest) {
  if (!isLocalDemoModeEnabled()) {
    return NextResponse.json(disabledDemoApiPayload(), { status: 403 });
  }
  const authRes = extractVerifiedDemoActor(req);
  if ('error' in authRes) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }
  const store = readStore();
  const state = getOrCreateSectionState(store, authRes.roster);
  return NextResponse.json(serializeForActor(state, authRes.roster, authRes.actor));
}

export async function POST(req: NextRequest) {
  if (!isLocalDemoModeEnabled()) {
    return NextResponse.json(disabledDemoApiPayload(), { status: 403 });
  }
  const authRes = extractVerifiedDemoActor(req);
  if ('error' in authRes) {
    return NextResponse.json({ error: authRes.error }, { status: authRes.status });
  }

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const { actor, roster } = authRes;
  const action = String(body?.action || '');
  const token = String(body?.submissionId ?? '').trim();
  const submissionId = token ? JSON.stringify([actor.actorId, action, token]) : '';
  const store = readStore();
  const state = getOrCreateSectionState(store, roster);
  const now = new Date().toISOString();

  // 1. Scoped local demo reset (Teacher only)
  if (action === 'reset_demo') {
    if (actor.role !== 'teacher') {
      return NextResponse.json({ error: 'Forbidden: only the teacher can reset this section demo.' }, { status: 403 });
    }
    const key = sectionKey(roster.institutionId, roster.sectionId);
    delete store.sections[key];
    const fresh = getOrCreateSectionState(store, roster);
    writeStore(store);
    clearScopedSectionDoubts(roster.institutionId, roster.sectionId);
    return NextResponse.json({ reset: true, ...serializeForActor(fresh, roster, actor) });
  }

  // 2. Publish activity once (Teacher only)
  if (action === 'publish_activity') {
    if (actor.role !== 'teacher') {
      return NextResponse.json({ error: 'Forbidden: only the section instructor can publish activities.' }, { status: 403 });
    }
    if (!state.published) {
      state.published = true;
      state.publishedAt = now;
      state.publishedBy = actor.displayName;
      writeStore(store);
    }
    return NextResponse.json(serializeForActor(state, roster, actor));
  }

  // 3. Mark learner submission reviewed (Teacher only)
  if (action === 'mark_reviewed') {
    if (actor.role !== 'teacher') {
      return NextResponse.json({ error: 'Forbidden: teacher role required to mark submissions reviewed.' }, { status: 403 });
    }
    const targetLearnerId = String(body?.learnerId || '').trim();
    const target = state.learners[targetLearnerId];
    if (!target) {
      return NextResponse.json({ error: 'Learner not found in this section.' }, { status: 404 });
    }
    target.pendingReview = false;
    target.reviewedAt = now;
    target.reviewedBy = actor.displayName;
    writeStore(store);
    return NextResponse.json(serializeForActor(state, roster, actor));
  }

  // Learner actions require activity to be published first!
  if (actor.role !== 'student') {
    return NextResponse.json({ error: 'Learner role required for student activity submission.' }, { status: 403 });
  }
  if (!state.published) {
    return NextResponse.json({ error: 'Activity has not been published by the teacher yet.' }, { status: 409 });
  }

  // Idempotency guard: retried network sends with the same submissionId MUST NOT duplicate state or counts!
  if (submissionId && state.processedSubmissionIds.includes(submissionId)) {
    return NextResponse.json({
      duplicateIgnored: true,
      ...serializeForActor(state, roster, actor),
    });
  }

  const learner = state.learners[actor.actorId];
  if (!learner) {
    return NextResponse.json({ error: 'Learner enrollment record missing.' }, { status: 403 });
  }

  if (action === 'submit_transfer') {
    const next = nextTransfer(learner, roster.learners.findIndex(l => l.actorId === actor.actorId));
    if (!next || body.item !== next.item) {
      return NextResponse.json({ error: 'Refresh the classroom to get your current problem.' }, { status: 409 });
    }
    const attempt = gradeTransfer(next.item, body, now);
    if (!attempt) return NextResponse.json({ error: 'Enter signed integers and the output dimensions.' }, { status: 400 });
    (learner.transfers ??= []).push(attempt);
    learner.pendingReview = true;
    if (submissionId) state.processedSubmissionIds.push(submissionId);
    writeStore(store);
    return NextResponse.json(serializeForActor(state, roster, actor));
  }

  // 4. Request hint (English or Roman Hindi — NEVER reveals final answer!)
  if (action === 'request_hint') {
    const stageId = (body?.stageId || 'guided_practice') as ClassroomStageId;
    if (stageId !== 'guided_practice') {
      return NextResponse.json({ error: 'Hints are only available in guided practice.' }, { status: 400 });
    }
    const language: 'English' | 'Roman Hindi' = body?.language === 'Roman Hindi' ? 'Roman Hindi' : 'English';
    const stageSpec = MATRICES_CLASSROOM_ACTIVITY.stages.find(s => s.id === stageId);
    const hintText =
      language === 'Roman Hindi'
        ? stageSpec?.hintRomanHindi || 'Pehle dono products alag likho. Har product ka sign kya hoga?'
        : stageSpec?.hintEnglish || 'Write the two products separately. What sign does each product have?';

    if (!learner.startedAt) learner.startedAt = now;
    learner.assistanceRequests.push({ stageId, language, requestedAt: now, submissionId: submissionId || undefined });
    if (submissionId) state.processedSubmissionIds.push(submissionId);
    writeStore(store);

    return NextResponse.json({
      hintText,
      hintLanguage: language,
      ...serializeForActor(state, roster, actor),
    });
  }

  // 5. Submit standard stage (baseline, check_rule, guided_practice, class_doubt, followup_48h)
  if (action === 'submit_stage') {
    const stageId = String(body?.stageId || '') as ClassroomStageId;
    const answer = String(body?.answer || '').trim();
    if (!['baseline', 'check_rule', 'guided_practice', 'class_doubt', 'followup_48h'].includes(stageId)) {
      return NextResponse.json({ error: 'Invalid activity stage.' }, { status: 400 });
    }
    if (!answer) {
      return NextResponse.json({ error: 'Please enter an answer before submitting.' }, { status: 400 });
    }

    if (stageId === 'followup_48h') {
      const since = Date.parse(learner.independentExit?.submittedAt ?? '');
      if (!Number.isFinite(since) || Date.now() - since < followupDelay) {
        return NextResponse.json({ error: 'Review opens 48 hours after the independent exit.' }, { status: 409 });
      }
      if (learner.followup48h) {
        return NextResponse.json({ error: 'The follow-up is already recorded.' }, { status: 409 });
      }
    }
    const evalRes = evaluateClassroomStage(stageId, answer);
    const rec: StageSubmissionRecord = {
      stageId,
      answer,
      correct: evalRes.correct,
      review: evalRes.needsTeacherReview,
      status: evalRes.status,
      needsTeacherReview: evalRes.needsTeacherReview,
      signErrorConfirmed: evalRes.signErrorConfirmed,
      feedback: evalRes.feedback,
      submissionId: submissionId || `sub_${Date.now()}`,
      submittedAt: now,
    };

    if (!learner.startedAt) learner.startedAt = now;
    if (stageId === 'followup_48h') {
      learner.followup48h = rec;
    } else {
      if (!learner.firstAnswers[stageId]) {
        learner.firstAnswers[stageId] = rec;
      }
      learner.latestAnswers[stageId] = rec;
    }
    learner.pendingReview = true;
    if (submissionId) state.processedSubmissionIds.push(submissionId);
    writeStore(store);

    return NextResponse.json({
      stageFeedback: evalRes,
      ...serializeForActor(state, roster, actor),
    });
  }

  // 6. Submit Independent Exit (NO answer revealed beforehand; handles 23 follow-up check!)
  if (action === 'submit_exit') {
    if (learner.independentExit) {
      return NextResponse.json({ error: 'First independent exit already recorded.' }, { status: 409 });
    }
    const resultAnswer = String(body?.resultAnswer || '').trim();
    const dimensionsAnswer = String(body?.dimensionsAnswer || '').trim();
    // Ask the learner for a first product only after recording the exit.
    const firstProductFollowUp = undefined;

    if (!/^[+−-]?\d{1,4}$/.test(resultAnswer) || !/^[1-9]\d?\s*(?:by|x|×|\*)\s*[1-9]\d?$/i.test(dimensionsAnswer)) {
      return NextResponse.json(
        { error: 'Enter a signed whole number and dimensions in rows × columns format.' },
        { status: 400 }
      );
    }

    const evalExit = evaluateIndependentExit(resultAnswer, dimensionsAnswer, firstProductFollowUp);
    if (!learner.startedAt) learner.startedAt = now;
    learner.independentExit = {
      resultAnswer,
      dimensionsAnswer,
      firstProductFollowUp,
      correct: evalExit.correct,
      signErrorStatus: evalExit.signErrorStatus,
      followUpPrompt: evalExit.followUpPrompt,
      feedback: evalExit.feedback,
      submissionId: submissionId || `exit_${Date.now()}`,
      submittedAt: now,
    };
    learner.pendingReview = true;
    if (submissionId) state.processedSubmissionIds.push(submissionId);
    writeStore(store);

    return NextResponse.json({
      exitEvaluation: evalExit,
      ...serializeForActor(state, roster, actor),
    });
  }

  // 7. Submit First-Product Follow-Up after answering 23 on Independent Exit
  if (action === 'submit_exit_followup') {
    if (learner.independentExit?.signErrorStatus !== 'ambiguous_needs_first_product') {
      return NextResponse.json({ error: 'No first-product clarification is pending.' }, { status: 409 });
    }
    const firstProduct = String(body?.firstProductFollowUp || '').trim();
    if (!/^[+−-]?\d{1,4}$/.test(firstProduct)) {
      return NextResponse.json({ error: 'Enter your value for the first product (−2 × 4).' }, { status: 400 });
    }
    const evalExit = evaluateIndependentExit(
      learner.independentExit.resultAnswer,
      learner.independentExit.dimensionsAnswer,
      firstProduct
    );
    learner.independentExit = {
      ...learner.independentExit,
      firstProductFollowUp: firstProduct,
      signErrorStatus: evalExit.signErrorStatus,
      followUpPrompt: evalExit.followUpPrompt,
      feedback: evalExit.feedback,
    };
    if (submissionId) state.processedSubmissionIds.push(submissionId);
    writeStore(store);

    return NextResponse.json({
      exitEvaluation: evalExit,
      ...serializeForActor(state, roster, actor),
    });
  }

  return NextResponse.json({ error: 'Unsupported classroom action.' }, { status: 400 });
}
