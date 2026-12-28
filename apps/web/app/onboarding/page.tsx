'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ALL_SUBJECT_SUGGESTIONS,
  COUNTRIES,
  CURRICULUM_CATALOG,
  EDUCATION_LEVELS,
  getCurriculumById,
  GOAL_OPTIONS,
  LANGUAGES,
  loadStudentProfile,
  resetStudentProfile,
  saveStudentProfile,
  validateStudentProfile,
  type StudentProfile,
} from '../../lib/studentProfile';

const TOTAL_STEPS = 4;

export default function StudentOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<number>(1);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  const [country, setCountry] = useState<string>('India');
  const [educationLevel, setEducationLevel] = useState<string>(EDUCATION_LEVELS[1]);
  const [curriculumId, setCurriculumId] = useState<string>('ts-inter-mpc');
  const [customBoard, setCustomBoard] = useState<string>('');
  const [gradeOrYear, setGradeOrYear] = useState<string>('First Year');
  const [subjects, setSubjects] = useState<string[]>(['Mathematics', 'Physics', 'Chemistry', 'English']);
  const [customSubject, setCustomSubject] = useState<string>('');
  const [language, setLanguage] = useState<string>('English');
  const [examDate, setExamDate] = useState<string>('');
  const [dailyMinutes, setDailyMinutes] = useState<number>(60);
  const [difficultSubjects, setDifficultSubjects] = useState<string[]>(['Mathematics']);
  const [goals, setGoals] = useState<string[]>([GOAL_OPTIONS[0]]);
  const [errors, setErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('');

  useEffect(() => {
    const existing = loadStudentProfile();
    if (existing) {
      setIsEditing(true);
      setCountry(existing.country);
      setEducationLevel(existing.educationLevel);
      setCurriculumId(existing.curriculumId);
      if (existing.curriculumId === 'custom-other') {
        setCustomBoard(existing.board);
      }
      setGradeOrYear(existing.gradeOrYear);
      setSubjects(existing.subjects);
      setLanguage(existing.language);
      setExamDate(existing.examDate || '');
      setDailyMinutes(existing.dailyMinutes || 60);
      setDifficultSubjects(existing.difficultSubjects || []);
      setGoals(existing.goals || []);
    }
  }, []);

  const selectedCurriculum = useMemo(() => getCurriculumById(curriculumId), [curriculumId]);

  const resolvedBoard =
    curriculumId === 'custom-other' && customBoard.trim()
      ? customBoard.trim()
      : selectedCurriculum.board;

  function selectCurriculum(id: string) {
    const next = getCurriculumById(id);
    setCurriculumId(id);
    setEducationLevel(next.educationLevel);
    if (next.country !== 'Other') setCountry(next.country);
    setGradeOrYear(next.grades[0] || '');
    setSubjects([...next.defaultSubjects]);
    setDifficultSubjects(prev => prev.filter(s => next.defaultSubjects.includes(s)));
    setErrors([]);
  }

  function toggleSubject(subj: string) {
    setSubjects(prev => {
      const exists = prev.includes(subj);
      const next = exists ? prev.filter(s => s !== subj) : [...prev, subj];
      if (exists) {
        setDifficultSubjects(ds => ds.filter(d => d !== subj));
      }
      return next;
    });
    setErrors([]);
  }

  function addCustomSubject() {
    const clean = customSubject.trim();
    if (!clean) return;
    if (!subjects.includes(clean)) {
      setSubjects(prev => [...prev, clean]);
    }
    setCustomSubject('');
    setErrors([]);
  }

  function toggleDifficult(subj: string) {
    setDifficultSubjects(prev => (prev.includes(subj) ? prev.filter(s => s !== subj) : [...prev, subj]));
  }

  function toggleGoal(goal: string) {
    setGoals(prev => (prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]));
  }

  function validateStep(currentStep: number): string[] {
    const stepErrors: string[] = [];
    if (currentStep === 1) {
      if (!country.trim()) stepErrors.push('Select your country.');
      if (!educationLevel.trim()) stepErrors.push('Select your education level.');
      if (!resolvedBoard.trim()) stepErrors.push('Select or enter your board or curriculum.');
      if (!gradeOrYear.trim()) stepErrors.push('Select your grade, year, or semester.');
    }
    if (currentStep === 2) {
      if (subjects.length === 0) stepErrors.push('Select at least one subject to study.');
      if (!language.trim()) stepErrors.push('Select your preferred learning language.');
    }
    if (currentStep === 3) {
      if (!Number.isFinite(dailyMinutes) || dailyMinutes < 15 || dailyMinutes > 720) {
        stepErrors.push('Daily study availability must be between 15 and 720 minutes.');
      }
      if (examDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(examDate.trim())) {
        stepErrors.push('Exam date must be a valid YYYY-MM-DD date or left blank.');
      }
    }
    return stepErrors;
  }

  function handleNext() {
    const stepErrors = validateStep(step);
    if (stepErrors.length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors([]);
    setStep(prev => Math.min(TOTAL_STEPS, prev + 1));
  }

  function handleSkipOptional() {
    if (step === 3) {
      setExamDate('');
      setDifficultSubjects([]);
      setErrors([]);
      setStep(4);
    } else if (step === 4) {
      setGoals([]);
      handleSave([]);
    }
  }

  function handleSave(overrideGoals?: string[]) {
    const draft: StudentProfile = {
      country: country.trim(),
      educationLevel: educationLevel.trim(),
      curriculumId,
      board: resolvedBoard,
      gradeOrYear: gradeOrYear.trim(),
      subjects,
      language,
      examDate: examDate.trim(),
      dailyMinutes: Number(dailyMinutes) || 60,
      difficultSubjects: difficultSubjects.filter(s => subjects.includes(s)),
      goals: overrideGoals !== undefined ? overrideGoals : goals,
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      storageScope: 'device-local',
    };

    const validationErrors = validateStudentProfile(draft);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    saveStudentProfile(draft);
    setStatusMessage('Study preferences saved to this device.');
    router.push('/');
  }

  function handleReset() {
    resetStudentProfile();
    setIsEditing(false);
    setCountry('India');
    setEducationLevel(EDUCATION_LEVELS[1]);
    setCurriculumId('ts-inter-mpc');
    setCustomBoard('');
    setGradeOrYear('First Year');
    setSubjects(['Mathematics', 'Physics', 'Chemistry', 'English']);
    setLanguage('English');
    setExamDate('');
    setDailyMinutes(60);
    setDifficultSubjects([]);
    setGoals([]);
    setErrors([]);
    setStep(1);
    setStatusMessage('Preferences cleared from this device.');
  }

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '780px',
        margin: '0 auto',
        padding: '24px 16px 64px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <p
            style={{
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              margin: '0 0 6px',
            }}
          >
            {isEditing ? 'Edit Study Preferences' : 'Student Onboarding'} · Step {step} of {TOTAL_STEPS}
          </p>
          <h1 style={{ fontSize: '28px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            Personalize your Lyceum study plan
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {isEditing && (
            <button
              type="button"
              onClick={handleReset}
              data-testid="onboarding-reset-btn"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                background: 'transparent',
                color: 'var(--text-secondary)',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              Reset preferences
            </button>
          )}
          <Link
            href="/"
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              textDecoration: 'none',
              fontSize: '13px',
            }}
          >
            Back to Home
          </Link>
        </div>
      </div>

      {/* Step progress bar */}
      <div
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={TOTAL_STEPS}
        aria-label="Onboarding progress"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
          marginBottom: '24px',
        }}
      >
        {['Curriculum', 'Subjects', 'Schedule', 'Goals'].map((label, idx) => {
          const num = idx + 1;
          const active = num <= step;
          return (
            <div key={label}>
              <div
                style={{
                  height: '4px',
                  borderRadius: '999px',
                  background: active ? 'var(--text-primary)' : 'var(--border)',
                  transition: 'background 0.2s ease',
                }}
              />
              <span
                style={{
                  display: 'block',
                  marginTop: '6px',
                  fontSize: '11px',
                  fontWeight: num === step ? 700 : 500,
                  color: num === step ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {num}. {label}
              </span>
            </div>
          );
        })}
      </div>

      {statusMessage && (
        <div
          role="status"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          {statusMessage}
        </div>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          data-testid="onboarding-errors"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid #ef4444',
            background: 'rgba(239,68,68,0.08)',
            color: 'var(--text-primary)',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          <strong style={{ display: 'block', marginBottom: '4px' }}>Please check the following:</strong>
          <ul style={{ margin: 0, paddingLeft: '18px' }}>
            {errors.map(err => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <section
        style={{
          padding: '22px',
          borderRadius: '14px',
          border: '1px solid var(--border)',
          background: 'var(--bg-elevated)',
        }}
      >
        {step === 1 && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div>
              <label htmlFor="ob-country" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Country
              </label>
              <select
                id="ob-country"
                value={country}
                onChange={e => setCountry(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              >
                {COUNTRIES.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ob-level" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Education Level
              </label>
              <select
                id="ob-level"
                value={educationLevel}
                onChange={e => setEducationLevel(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              >
                {EDUCATION_LEVELS.map(lvl => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                Board or Curriculum
              </span>
              <div style={{ display: 'grid', gap: '10px' }}>
                {CURRICULUM_CATALOG.map(opt => {
                  const selected = curriculumId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`curriculum-option-${opt.id}`}
                      onClick={() => selectCurriculum(opt.id)}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        border: selected ? '2px solid var(--text-primary)' : '1px solid var(--border)',
                        background: selected ? 'var(--bg-muted)' : 'transparent',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '14px' }}>{opt.label}</strong>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            border: '1px solid var(--border)',
                            color: opt.coverageStatus === 'reviewed' ? 'var(--text-primary)' : 'var(--text-muted)',
                          }}
                        >
                          {opt.coverageStatus === 'reviewed' ? 'Reviewed Foundation' : 'Partial Coverage'}
                        </span>
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {opt.coverageNote}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {curriculumId === 'custom-other' && (
              <div>
                <label htmlFor="ob-custom-board" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                  Custom Board or University Name
                </label>
                <input
                  id="ob-custom-board"
                  type="text"
                  value={customBoard}
                  onChange={e => setCustomBoard(e.target.value)}
                  placeholder="e.g., Maharashtra HSC, AQA A-Level, B.Tech Semester 1"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                  }}
                />
              </div>
            )}

            <div>
              <label htmlFor="ob-grade" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Grade, Year, or Semester
              </label>
              <select
                id="ob-grade"
                value={gradeOrYear}
                onChange={e => setGradeOrYear(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              >
                {selectedCurriculum.grades.map(g => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div>
              <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                Select Your Subjects ({subjects.length} selected)
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {Array.from(new Set([...selectedCurriculum.defaultSubjects, ...ALL_SUBJECT_SUGGESTIONS, ...subjects])).map(
                  subj => {
                    const active = subjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => toggleSubject(subj)}
                        aria-pressed={active}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '999px',
                          border: active ? '1px solid var(--text-primary)' : '1px solid var(--border)',
                          background: active ? 'var(--text-primary)' : 'transparent',
                          color: active ? 'var(--bg-primary)' : 'var(--text-primary)',
                          fontSize: '13px',
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        {subj}
                      </button>
                    );
                  }
                )}
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                <input
                  type="text"
                  value={customSubject}
                  onChange={e => setCustomSubject(e.target.value)}
                  placeholder="Add another subject..."
                  aria-label="Add another subject"
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                  }}
                />
                <button
                  type="button"
                  onClick={addCustomSubject}
                  style={{
                    padding: '9px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-muted)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="ob-language" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Preferred Learning Language
              </label>
              <select
                id="ob-language"
                value={language}
                onChange={e => setLanguage(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              >
                {LANGUAGES.map(lang => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div>
              <label htmlFor="ob-exam-date" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Upcoming Exam Date (Optional)
              </label>
              <input
                id="ob-exam-date"
                type="date"
                value={examDate}
                onChange={e => setExamDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              />
            </div>

            <div>
              <label htmlFor="ob-daily-minutes" style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                Daily Study Availability: {dailyMinutes} minutes / day
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                {[30, 45, 60, 90, 120, 180].map(mins => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyMinutes(mins)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: dailyMinutes === mins ? '1px solid var(--text-primary)' : '1px solid var(--border)',
                      background: dailyMinutes === mins ? 'var(--text-primary)' : 'transparent',
                      color: dailyMinutes === mins ? 'var(--bg-primary)' : 'var(--text-primary)',
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
              <input
                id="ob-daily-minutes"
                type="number"
                min={15}
                max={720}
                value={dailyMinutes}
                onChange={e => setDailyMinutes(Number(e.target.value))}
                style={{
                  width: '140px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                }}
              />
            </div>

            <div>
              <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                Difficult Subjects to Prioritize (Optional)
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {subjects.map(subj => {
                  const active = difficultSubjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleDifficult(subj)}
                      aria-pressed={active}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '999px',
                        border: active ? '1px solid var(--text-primary)' : '1px solid var(--border)',
                        background: active ? 'var(--bg-muted)' : 'transparent',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        fontWeight: active ? 600 : 400,
                        cursor: 'pointer',
                      }}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'grid', gap: '18px' }}>
            <div>
              <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                Learning Goals (Optional)
              </span>
              <div style={{ display: 'grid', gap: '8px' }}>
                {GOAL_OPTIONS.map(goal => {
                  const active = goals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      aria-pressed={active}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: active ? '1px solid var(--text-primary)' : '1px solid var(--border)',
                        background: active ? 'var(--bg-muted)' : 'transparent',
                        color: 'var(--text-primary)',
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--bg-primary)',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              <strong>Privacy & Minimal Data:</strong> Only your study preferences are stored on this device. No phone
              number, personal identity, or public student profile is created. You can edit or reset preferences at any
              time.
            </div>
          </div>
        )}

        {/* Step Navigation */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginTop: '24px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border)',
          }}
        >
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setErrors([]);
              setStep(prev => Math.max(1, prev - 1));
            }}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              background: 'transparent',
              color: step === 1 ? 'var(--text-muted)' : 'var(--text-primary)',
              fontSize: '13px',
              cursor: step === 1 ? 'not-allowed' : 'pointer',
            }}
          >
            Back
          </button>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {step >= 3 && (
              <button
                type="button"
                onClick={handleSkipOptional}
                data-testid="onboarding-skip-btn"
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Skip optional
              </button>
            )}

            {step < TOTAL_STEPS ? (
              <button
                type="button"
                onClick={handleNext}
                data-testid="onboarding-next-btn"
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: '1px solid var(--text-primary)',
                  background: 'var(--text-primary)',
                  color: 'var(--bg-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSave()}
                data-testid="onboarding-finish-btn"
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: '1px solid var(--text-primary)',
                  background: 'var(--text-primary)',
                  color: 'var(--bg-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Save Study Plan
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
