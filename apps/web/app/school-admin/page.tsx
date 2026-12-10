'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { WORLD_SYLLABUS_ATLAS } from '../../lib/globalSyllabusAtlas';
import { RichAcademicMarkdown } from '../../lib/richMarkdown';
import { logStudyActivity } from '../../lib/masteryStore';

interface EnrolledStudent {
  id: string;
  name: string;
  rollNo: string;
  attendance: 'Present' | 'Late' | 'Absent';
  score: number;
  chaptersDone: number;
  totalChapters: number;
}

interface ClassAssignment {
  id: string;
  title: string;
  chapter: string;
  dueDate: string;
  maxMarks: number;
  submittedCount: number;
  status: 'Active' | 'Graded';
}

interface SchoolSection {
  id: string;
  code: string;
  name: string;
  boardId: string;
  subject: string;
  teacher: string;
  syllabusCoveredPct: number;
  students: EnrolledStudent[];
  assignments: ClassAssignment[];
  announcements: Array<{ id: string; text: string; date: string }>;
}

const ADMIN_STORAGE_KEY = 'lyceum_school_admin_v30';

const DEFAULT_SECTIONS: SchoolSection[] = [
  {
    id: 'sec-11a',
    code: 'SCH-11A',
    name: 'Grade 11-A · Physics Honors',
    boardId: 'in-cbse',
    subject: 'Physics',
    teacher: 'Faculty Lead',
    syllabusCoveredPct: 68,
    students: [
      { id: 'st-1', name: 'Aarav Mehta', rollNo: '11A-01', attendance: 'Present', score: 91, chaptersDone: 8, totalChapters: 12 },
      { id: 'st-2', name: 'Zoya Khan', rollNo: '11A-02', attendance: 'Present', score: 86, chaptersDone: 8, totalChapters: 12 },
      { id: 'st-3', name: 'Rohan Iyer', rollNo: '11A-03', attendance: 'Late', score: 62, chaptersDone: 5, totalChapters: 12 },
      { id: 'st-4', name: 'Meera Nair', rollNo: '11A-04', attendance: 'Present', score: 94, chaptersDone: 9, totalChapters: 12 },
      { id: 'st-5', name: 'Kabir Verma', rollNo: '11A-05', attendance: 'Absent', score: 54, chaptersDone: 4, totalChapters: 12 },
    ],
    assignments: [
      { id: 'as-1', title: 'NCERT Ch. 02 Free Body Diagrams & Friction Set', chapter: 'Newton Laws', dueDate: '2026-12-18', maxMarks: 40, submittedCount: 4, status: 'Active' },
      { id: 'as-2', title: '2025 Past Paper — Kinematics Timed Drill', chapter: 'Kinematics', dueDate: '2026-12-12', maxMarks: 50, submittedCount: 5, status: 'Graded' },
    ],
    announcements: [
      { id: 'an-1', text: 'Pre-Board Predicted Physics Paper opens Friday at 09:00. Review Thermodynamics Carnot efficiency rubric beforehand.', date: 'Today' },
    ],
  },
  {
    id: 'sec-alevel',
    code: 'SCH-Y12',
    name: 'Year 12 · Pure & Applied Mathematics',
    boardId: 'uk-gcse-alevel',
    subject: 'Mathematics',
    teacher: 'Faculty Lead',
    syllabusCoveredPct: 74,
    students: [
      { id: 'st-6', name: 'Oliver Grant', rollNo: 'Y12-01', attendance: 'Present', score: 88, chaptersDone: 9, totalChapters: 12 },
      { id: 'st-7', name: 'Amelia Patel', rollNo: 'Y12-02', attendance: 'Present', score: 95, chaptersDone: 10, totalChapters: 12 },
      { id: 'st-8', name: 'Noah Brooks', rollNo: 'Y12-03', attendance: 'Present', score: 73, chaptersDone: 7, totalChapters: 12 },
    ],
    assignments: [
      { id: 'as-3', title: 'Edexcel Pure Year 2 Integration by Parts Sheet', chapter: 'Integral Calculus', dueDate: '2026-12-20', maxMarks: 60, submittedCount: 3, status: 'Active' },
    ],
    announcements: [
      { id: 'an-2', text: 'Live Calculus Clinic scheduled in Lyceum Live Classroom room LYC-7390.', date: 'Yesterday' },
    ],
  },
];

export default function SchoolTeacherAdminPage() {
  const [sections, setSections] = useState<SchoolSection[]>(DEFAULT_SECTIONS);
  const [activeSecId, setActiveSecId] = useState<string>(DEFAULT_SECTIONS[0].id);
  const [tab, setTab] = useState<'overview' | 'roster' | 'gradebook' | 'copilot'>('overview');

  // Create Section form
  const [showNewSec, setShowNewSec] = useState(false);
  const [secName, setSecName] = useState('');
  const [secBoardId, setSecBoardId] = useState('in-cbse');
  const [secSubject, setSecSubject] = useState('Physics');

  // Roster / Assignment / Announcement forms
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentRoll, setNewStudentRoll] = useState('');
  const [newAsgTitle, setNewAsgTitle] = useState('');
  const [newAsgChapter, setNewAsgChapter] = useState('');
  const [newAsgDue, setNewAsgDue] = useState('2026-12-22');
  const [newAsgMarks, setNewAsgMarks] = useState(50);
  const [newNotice, setNewNotice] = useState('');

  // Teacher AI Lesson Plan & Exam Sheet Copilot
  const [copilotTopic, setCopilotTopic] = useState('Electromagnetic Induction & Faraday Law');
  const [copilotMd, setCopilotMd] = useState('');
  const [copilotBusy, setCopilotBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setSections(parsed);
      }
    } catch {}
  }, []);

  function persist(next: SchoolSection[]) {
    setSections(next);
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  const activeSec = sections.find(s => s.id === activeSecId) || sections[0];
  const boardInfo = useMemo(
    () => WORLD_SYLLABUS_ATLAS.find(b => b.id === activeSec.boardId) || WORLD_SYLLABUS_ATLAS[0],
    [activeSec.boardId]
  );

  const avgScore = useMemo(() => {
    if (activeSec.students.length === 0) return 0;
    return Math.round(activeSec.students.reduce((s, st) => s + st.score, 0) / activeSec.students.length);
  }, [activeSec.students]);

  const presentPct = useMemo(() => {
    if (activeSec.students.length === 0) return 0;
    const p = activeSec.students.filter(s => s.attendance !== 'Absent').length;
    return Math.round((p / activeSec.students.length) * 100);
  }, [activeSec.students]);

  const atRiskStudents = useMemo(
    () => activeSec.students.filter(s => s.score < 65 || s.attendance === 'Absent'),
    [activeSec.students]
  );

  function createSection(e: React.FormEvent) {
    e.preventDefault();
    if (!secName.trim()) return;
    const created: SchoolSection = {
      id: `sec-${Date.now()}`,
      code: `SCH-${Math.floor(100 + Math.random() * 900)}`,
      name: secName.trim(),
      boardId: secBoardId,
      subject: secSubject,
      teacher: 'Faculty Lead',
      syllabusCoveredPct: 10,
      students: [],
      assignments: [],
      announcements: [],
    };
    const next = [created, ...sections];
    persist(next);
    setActiveSecId(created.id);
    setSecName('');
    setShowNewSec(false);
  }

  function enrollStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    const st: EnrolledStudent = {
      id: `st-${Date.now()}`,
      name: newStudentName.trim(),
      rollNo: newStudentRoll.trim() || `${activeSec.code}-${activeSec.students.length + 1}`,
      attendance: 'Present',
      score: 78,
      chaptersDone: 1,
      totalChapters: 12,
    };
    persist(
      sections.map(sec =>
        sec.id === activeSec.id ? { ...sec, students: [...sec.students, st] } : sec
      )
    );
    setNewStudentName('');
    setNewStudentRoll('');
  }

  function setAttendance(studentId: string, status: EnrolledStudent['attendance']) {
    persist(
      sections.map(sec =>
        sec.id === activeSec.id
          ? {
              ...sec,
              students: sec.students.map(st =>
                st.id === studentId ? { ...st, attendance: status } : st
              ),
            }
          : sec
      )
    );
  }

  function updateScore(studentId: string, scoreVal: number) {
    const clamped = Math.max(0, Math.min(100, Number.isFinite(scoreVal) ? scoreVal : 0));
    persist(
      sections.map(sec =>
        sec.id === activeSec.id
          ? {
              ...sec,
              students: sec.students.map(st =>
                st.id === studentId ? { ...st, score: clamped } : st
              ),
            }
          : sec
      )
    );
  }

  function addAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!newAsgTitle.trim()) return;
    const asg: ClassAssignment = {
      id: `asg-${Date.now()}`,
      title: newAsgTitle.trim(),
      chapter: newAsgChapter.trim() || activeSec.subject,
      dueDate: newAsgDue,
      maxMarks: Number(newAsgMarks) || 50,
      submittedCount: 0,
      status: 'Active',
    };
    persist(
      sections.map(sec =>
        sec.id === activeSec.id
          ? { ...sec, assignments: [asg, ...sec.assignments] }
          : sec
      )
    );
    setNewAsgTitle('');
    setNewAsgChapter('');
  }

  function postAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!newNotice.trim()) return;
    persist(
      sections.map(sec =>
        sec.id === activeSec.id
          ? {
              ...sec,
              announcements: [
                { id: `an-${Date.now()}`, text: newNotice.trim(), date: 'Just now' },
                ...sec.announcements,
              ],
            }
          : sec
      )
    );
    setNewNotice('');
  }

  function updateSyllabusPacing(pct: number) {
    persist(
      sections.map(sec =>
        sec.id === activeSec.id ? { ...sec, syllabusCoveredPct: pct } : sec
      )
    );
  }

  function exportGradebookCsv() {
    const rows = [
      ['Section', 'Board', 'Roll No', 'Student Name', 'Attendance', 'Score (%)', 'Grade', 'Chapters Mastered'],
      ...activeSec.students.map(st => [
        activeSec.name,
        `${boardInfo.country} ${boardInfo.boardName}`,
        st.rollNo,
        st.name,
        st.attendance,
        st.score,
        st.score >= 90 ? 'A+' : st.score >= 80 ? 'A' : st.score >= 70 ? 'B' : st.score >= 60 ? 'C' : 'Intervention',
        `${st.chaptersDone}/${st.totalChapters}`,
      ]),
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lyceum-gradebook-${activeSec.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runTeacherCopilot(e: React.FormEvent) {
    e.preventDefault();
    if (!copilotTopic.trim()) return;
    setCopilotBusy(true);
    setCopilotMd('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const gk = localStorage.getItem('lyceum_gemini_api_key');
        const gr = localStorage.getItem('lyceum_groq_api_key');
        if (gk) headers['X-Gemini-Key'] = gk;
        if (gr) headers['X-Groq-Key'] = gr;
      } catch {}
      const resp = await fetch('/api/syllabus/breakdown', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          country: boardInfo.country,
          board: boardInfo.boardName,
          subject: activeSec.subject,
          bookTitle: `Teacher 45-Min Lesson Plan & Assessment Rubric (${activeSec.name})`,
          chapterTitle: copilotTopic.trim(),
          teacherMode: true,
        }),
      });
      const data = await resp.json();
      setCopilotMd(String(data.breakdown || data.reply || 'Unable to generate lesson plan.'));
      logStudyActivity('School Admin', `Built lesson plan: ${copilotTopic.slice(0, 30)}`, 2);
    } catch {
      setCopilotMd('Teacher Copilot unavailable right now. Please retry.');
    } finally {
      setCopilotBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Editorial Header */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              SCHOOLS, TEACHERS &amp; INSTITUTION ADMIN COMMAND
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Run Entire Schools, Classes, Gradebooks &amp; Live Lessons from One Console.
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              Manage multi-board sections across any country&apos;s curriculum, track attendance and syllabus pacing, distribute assignments and past exam papers, export CSV gradebooks, and launch live online classes in one click.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" style={{ padding: '9px 14px', fontSize: 12 }} onClick={() => setShowNewSec(v => !v)}>
              + New School Section
            </button>
            <Link
              href={`/live-class?room=${encodeURIComponent(activeSec.code)}`}
              className="btn btn-ghost"
              style={{ padding: '9px 14px', fontSize: 12, textDecoration: 'none' }}
            >
              Launch Live Class ({activeSec.code})
            </Link>
            <button type="button" className="btn btn-ghost" style={{ padding: '9px 14px', fontSize: 12 }} onClick={exportGradebookCsv}>
              Export Gradebook CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() =>
                persist(
                  sections.map(sec =>
                    sec.id === activeSec.id
                      ? { ...sec, students: sec.students.map(st => ({ ...st, attendance: 'Present' as const })) }
                      : sec
                  )
                )
              }
            >
              Mark All Present
            </button>
            <Link href="/parent" className="btn btn-ghost" style={{ padding: '9px 14px', fontSize: 12, textDecoration: 'none' }}>
              Parent Digest View
            </Link>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() => typeof window !== 'undefined' && window.print()}
            >
              Print Report
            </button>
          </div>
        </div>

        {/* Section Switcher & Tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="select" style={{ minWidth: 260 }} value={activeSec.id} onChange={e => setActiveSecId(e.target.value)}>
              {sections.map(s => (
                <option key={s.id} value={s.id}>
                  [{s.code}] {s.name} ({s.students.length} students)
                </option>
              ))}
            </select>
            <span className="badge">{boardInfo.country} · {boardInfo.boardName.split(' ')[0]}</span>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['overview', 'Overview & Pacing'],
                ['roster', 'Roster & Attendance'],
                ['gradebook', 'Assignments & Gradebook'],
                ['copilot', 'Teacher AI Copilot'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={tab === k ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() => setTab(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {showNewSec && (
          <form onSubmit={createSection} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
            <input className="input" value={secName} onChange={e => setSecName(e.target.value)} placeholder="Section name (e.g. Grade 12-B Biology)" required />
            <select className="select" value={secBoardId} onChange={e => setSecBoardId(e.target.value)}>
              {WORLD_SYLLABUS_ATLAS.map(b => (
                <option key={b.id} value={b.id}>{b.country} — {b.boardName}</option>
              ))}
            </select>
            <select className="select" value={secSubject} onChange={e => setSecSubject(e.target.value)}>
              {['Physics', 'Mathematics', 'Chemistry', 'Biology', 'Computer Science'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }}>
              Create Section
            </button>
          </form>
        )}
      </section>

      {/* KPI Strip */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>ENROLLED STUDENTS</div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)', marginTop: 4 }}>{activeSec.students.length}</div>
          <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>Section Code {activeSec.code}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>ATTENDANCE TODAY</div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)', marginTop: 4 }}>{presentPct}%</div>
          <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>Live roll call</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>CLASS AVERAGE</div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)', marginTop: 4 }}>{avgScore}%</div>
          <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>{atRiskStudents.length} need intervention</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>SYLLABUS PACING</div>
          <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)', marginTop: 4 }}>{activeSec.syllabusCoveredPct}%</div>
          <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={boardInfo.officialExam}>
            {boardInfo.officialExam}
          </div>
        </div>
      </section>

      {/* TAB 1: Overview, Score Distribution Chart, Pacing & Announcements */}
      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              CLASS PERFORMANCE DISTRIBUTION
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {activeSec.students.map(st => (
                <div key={st.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                    <span><strong>{st.name}</strong> <span style={{ color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)', fontSize: 11 }}>({st.rollNo})</span></span>
                    <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>{st.score}%</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
                    <div style={{ width: `${st.score}%`, height: '100%', background: 'var(--ly-color-text-primary)', opacity: st.score < 65 ? 0.45 : 1 }} />
                  </div>
                </div>
              ))}
              {activeSec.students.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--ly-color-text-muted)' }}>Enroll students in the Roster tab to view live analytics.</div>
              )}
            </div>

            <div style={{ paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 6 }}>
                <span style={{ fontWeight: 600 }}>Syllabus Coverage Pacing</span>
                <span style={{ fontFamily: 'var(--ly-font-family-mono)' }}>{activeSec.syllabusCoveredPct}% completed</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={activeSec.syllabusCoveredPct}
                onChange={e => updateSyllabusPacing(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          </section>

          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              INTERVENTION ALERTS &amp; SCHOOL ANNOUNCEMENTS
            </div>
            {atRiskStudents.length > 0 && (
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-strong)' }}>
                <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700, marginBottom: 4 }}>
                  ATTENTION REQUIRED ({atRiskStudents.length} STUDENT{atRiskStudents.length === 1 ? '' : 'S'})
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.5 }}>
                  {atRiskStudents.map(s => `${s.name} (${s.score}%, ${s.attendance})`).join(' · ')}
                </div>
              </div>
            )}

            <form onSubmit={postAnnouncement} style={{ display: 'flex', gap: 6 }}>
              <input className="input" style={{ flex: 1, fontSize: 12.5 }} value={newNotice} onChange={e => setNewNotice(e.target.value)} placeholder="Broadcast announcement to students & parents..." />
              <button type="submit" className="btn btn-primary" style={{ padding: '7px 12px', fontSize: 12 }}>
                Post
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeSec.announcements.map(a => (
                <div key={a.id} style={{ padding: 10, borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)' }}>
                  <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)', marginBottom: 3 }}>{a.date}</div>
                  <div style={{ fontSize: 13, lineHeight: 1.5 }}>{a.text}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Roster & Live Attendance */}
      {tab === 'roster' && (
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <form onSubmit={enrollStudent} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input" style={{ flex: 1, minWidth: 200 }} value={newStudentName} onChange={e => setNewStudentName(e.target.value)} placeholder="Student full name" required />
            <input className="input" style={{ width: 150 }} value={newStudentRoll} onChange={e => setNewStudentRoll(e.target.value)} placeholder="Roll No (optional)" />
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 12.5 }}>
              + Enroll Student
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeSec.students.map(st => (
              <div
                key={st.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--ly-color-surface-inset)',
                  border: '1px solid var(--ly-color-border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <strong style={{ fontSize: 13.5 }}>{st.name}</strong>
                  <div style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {st.rollNo} · Mastery {st.chaptersDone}/{st.totalChapters} chapters · Score {st.score}%
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {(['Present', 'Late', 'Absent'] as const).map(status => (
                    <button
                      key={status}
                      type="button"
                      className={st.attendance === status ? 'btn btn-primary' : 'btn btn-ghost'}
                      style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => setAttendance(st.id, status)}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Assignments & Inline Gradebook */}
      {tab === 'gradebook' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              ASSIGN WORK / BOARD EXAM PAPERS
            </div>
            <form onSubmit={addAssignment} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input className="input" value={newAsgTitle} onChange={e => setNewAsgTitle(e.target.value)} placeholder="Assignment or Exam title" required />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 90px', gap: 8 }}>
                <input className="input" value={newAsgChapter} onChange={e => setNewAsgChapter(e.target.value)} placeholder="Chapter" />
                <input className="input" type="date" value={newAsgDue} onChange={e => setNewAsgDue(e.target.value)} />
                <input className="input" type="number" min={5} max={200} value={newAsgMarks} onChange={e => setNewAsgMarks(Number(e.target.value))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }}>
                Publish Assignment to Section
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeSec.assignments.map(a => (
                <div key={a.id} style={{ padding: 10, borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 13 }}>{a.title}</strong>
                    <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
                      {a.chapter} · Due {a.dueDate} · {a.maxMarks} Marks · {a.submittedCount}/{activeSec.students.length} submitted
                    </div>
                  </div>
                  <span className="badge">{a.status}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                LIVE INLINE GRADEBOOK (0–100%)
              </span>
              <button type="button" className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: 11 }} onClick={exportGradebookCsv}>
                Download CSV
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeSec.students.map(st => (
                <div key={st.id} style={{ padding: '8px 10px', borderRadius: 9, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <strong style={{ fontSize: 13 }}>{st.name}</strong>
                    <div style={{ fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>{st.rollNo}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={st.score}
                      onChange={e => updateScore(st.id, Number(e.target.value))}
                      className="input"
                      style={{ width: 76, padding: '5px 8px', fontFamily: 'var(--ly-font-family-mono)', textAlign: 'center' }}
                    />
                    <span className="badge" style={{ minWidth: 44, textAlign: 'center' }}>
                      {st.score >= 90 ? 'A+' : st.score >= 80 ? 'A' : st.score >= 70 ? 'B' : st.score >= 60 ? 'C' : 'RISK'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: AI Teacher Lesson Plan & Rubric Copilot */}
      {tab === 'copilot' && (
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              AI TEACHER LESSON &amp; EXAM COPILOT · {boardInfo.country.toUpperCase()} ({boardInfo.boardName})
            </div>
            <h3 style={{ margin: '4px 0 4px', fontSize: 18, fontWeight: 700 }}>
              Generate a Complete 45-Minute Lecture Blueprint, Worksheet &amp; Grading Rubric
            </h3>
          </div>
          <form onSubmit={runTeacherCopilot} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ flex: 1, minWidth: 240 }}
              value={copilotTopic}
              onChange={e => setCopilotTopic(e.target.value)}
              placeholder="Enter chapter or lesson objective..."
              required
            />
            <button type="submit" className="btn btn-primary" disabled={copilotBusy} style={{ padding: '9px 18px', fontSize: 12.5 }}>
              {copilotBusy ? 'Generating Lesson Plan...' : 'Build Lesson Plan + Rubric'}
            </button>
          </form>
          {copilotMd && (
            <div style={{ padding: 16, borderRadius: 12, background: 'var(--ly-color-surface-inset)', border: '1px solid var(--ly-color-border-strong)' }}>
              <RichAcademicMarkdown content={copilotMd} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
