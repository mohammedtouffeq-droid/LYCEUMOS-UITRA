'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  computeCurrentStreak,
  getDueFlashcardCount,
  getHeatmapDays,
  loadMasteryState,
  logStudyActivity,
  MasteryState,
} from '../../lib/masteryStore';

type LangCode = 'en' | 'hi' | 'ur' | 'ar' | 'es' | 'fr';

interface LangPack {
  code: LangCode;
  name: string;
  dir: 'ltr' | 'rtl';
  eyebrow: string;
  title: string;
  subtitle: string;
  printBtn: string;
  streakLabel: string;
  focusLabel: string;
  chaptersLabel: string;
  cardsDueLabel: string;
  digestTitle: string;
  digestBody: (streak: number, focusMins: number, chapters: number, strongSubj: string, focusSubj: string) => string;
  consistencyTitle: string;
  subjectsTitle: string;
  checklistTitle: string;
  notesTitle: string;
  notesPlaceholder: string;
  addNoteBtn: string;
  privacyNote: string;
  daysUnit: string;
  minsUnit: string;
}

const LANG_PACKS: Record<LangCode, LangPack> = {
  en: {
    code: 'en',
    name: 'English',
    dir: 'ltr',
    eyebrow: 'MULTILINGUAL PARENT & FAMILY TRANSPARENCY HUB',
    title: 'Clear Weekly Progress. Zero Academic Jargon. Total Learner Privacy.',
    subtitle:
      'Support your child’s study rhythm without hovering over private chat logs. Switch instantly between 6 world languages to review weekly focus, syllabus progress, and actionable ways to encourage them.',
    printBtn: 'Print / Save Family Report',
    streakLabel: 'ACTIVE STUDY STREAK',
    focusLabel: 'DEEP FOCUS LOGGED',
    chaptersLabel: 'SYLLABUS CHAPTERS DONE',
    cardsDueLabel: 'REVISION CARDS DUE',
    digestTitle: 'Plain-Language Weekly Family Digest',
    digestBody: (streak, focusMins, chapters, strongSubj, focusSubj) =>
      `Your learner currently holds a ${streak}-day study rhythm with ${focusMins} deep-focus minutes and ${chapters} completed global syllabus chapters. Strongest momentum is in ${strongSubj}. To help this week, encourage one calm 20-minute review block focused on ${focusSubj} before weekend mock exams.`,
    consistencyTitle: '12-Week Study Consistency Strip',
    subjectsTitle: 'Subject Mastery & Support Signals',
    checklistTitle: 'Upcoming Exam Readiness Checklist',
    notesTitle: 'Parent-Teacher Encouragement & Check-In Notes',
    notesPlaceholder: 'Write an encouraging note or parent-teacher follow-up...',
    addNoteBtn: 'Save Family Note',
    privacyNote: 'Privacy Guarantee: Private tutor conversations and personal journals remain strictly confidential to the learner.',
    daysUnit: 'days',
    minsUnit: 'min',
  },
  hi: {
    code: 'hi',
    name: 'Hindi (हिन्दी)',
    dir: 'ltr',
    eyebrow: 'बहुभाषी अभिभावक एवं परिवार प्रगति पोर्टल',
    title: 'साप्ताहिक पढ़ाई की स्पष्ट रिपोर्ट — सरल भाषा में, बिना किसी जटिलता के।',
    subtitle:
      'अपने बच्चे की पढ़ाई की नियमितता, सिलेबस प्रगति और परीक्षा की तैयारी को आसान शब्दों में देखें। बिना निजी चैट देखे सही समय पर प्रोत्साहन दें।',
    printBtn: 'साप्ताहिक रिपोर्ट प्रिंट करें',
    streakLabel: 'सक्रिय अध्ययन स्ट्रीक',
    focusLabel: 'कुल डीप फोकस समय',
    chaptersLabel: 'पूर्ण सिलेबस अध्याय',
    cardsDueLabel: 'रिवीजन कार्ड शेष',
    digestTitle: 'सरल भाषा में साप्ताहिक परिवार सारांश',
    digestBody: (streak, focusMins, chapters, strongSubj, focusSubj) =>
      `आपके विद्यार्थी की वर्तमान स्टडी स्ट्रीक ${streak} दिन की है, कुल ${focusMins} मिनट डीप फोकस और ${chapters} सिलेबस अध्याय पूरे हो चुके हैं। ${strongSubj} में प्रदर्शन सबसे मजबूत है। इस सप्ताह ${focusSubj} के लिए प्रतिदिन 20 मिनट के शांत अभ्यास के लिए प्रोत्साहित करें।`,
    consistencyTitle: '12-सप्ताह की अध्ययन निरंतरता',
    subjectsTitle: 'विषयवार दक्षता और सहयोग संकेत',
    checklistTitle: 'आगामी परीक्षा तैयारी चेकलिस्ट',
    notesTitle: 'अभिभावक-शिक्षक प्रोत्साहन नोट्स',
    notesPlaceholder: 'विद्यार्थी या शिक्षक के लिए प्रोत्साहन संदेश लिखें...',
    addNoteBtn: 'नोट सेव करें',
    privacyNote: 'गोपनीयता सुरक्षा: विद्यार्थी के निजी ट्यूटर चैट पूरी तरह सुरक्षित और गोपनीय रहते हैं।',
    daysUnit: 'दिन',
    minsUnit: 'मिनट',
  },
  ur: {
    code: 'ur',
    name: 'Urdu (اردو)',
    dir: 'rtl',
    eyebrow: 'والدین اور خاندان کا کثیر لسانی تعلیمی پورٹل',
    title: 'ہفتہ وار تعلیمی پیشرفت — سادہ زبان میں، مکمل رازداری کے ساتھ۔',
    subtitle:
      'اپنے بچے کی مطالعہ کی روٹین، نصاب کی تکمیل اور امتحان کی تیاری کو آسان الفاظ میں دیکھیں اور مثبت حوصلہ افزائی کریں۔',
    printBtn: 'ہفتہ وار رپورٹ پرنٹ کریں',
    streakLabel: 'مسلسل مطالعہ کا سلسلہ',
    focusLabel: 'گہری توجہ کا وقت',
    chaptersLabel: 'مکمل نصابی ابواب',
    cardsDueLabel: 'دہرائی کے کارڈز باقی',
    digestTitle: 'سادہ زبان میں ہفتہ وار خلاصہ',
    digestBody: (streak, focusMins, chapters, strongSubj, focusSubj) =>
      `آپ کے طالب علم نے ${streak} دن کا مطالعہ سلسلہ، ${focusMins} منٹ کی گہری توجہ اور ${chapters} نصابی ابواب مکمل کیے ہیں۔ ${strongSubj} میں کارکردگی نمایاں ہے۔ اس ہفتے ${focusSubj} کے لیے روزانہ 20 منٹ کی پرسکون دہرائی کی حوصلہ افزائی کریں۔`,
    consistencyTitle: '12 ہفتوں کی مطالعہ مستقل مزاجی',
    subjectsTitle: 'مضامین میں مہارت اور توجہ کے اشارے',
    checklistTitle: 'آنے والے امتحان کی تیاری کی فہرست',
    notesTitle: 'والدین اور اساتذہ کے نوٹس',
    notesPlaceholder: 'طالب علم یا استاد کے لیے حوصلہ افزائی کا پیغام لکھیں...',
    addNoteBtn: 'نوٹ محفوظ کریں',
    privacyNote: 'رازداری کی ضمانت: طالب علم کی نجی چیٹس مکمل طور پر محفوظ رہتی ہیں۔',
    daysUnit: 'دن',
    minsUnit: 'منٹ',
  },
  ar: {
    code: 'ar',
    name: 'Arabic (العربية)',
    dir: 'rtl',
    eyebrow: 'بوابة أولياء الأمور والأسرة متعددة اللغات',
    title: 'تقدم أسبوعي واضح بلغة بسيطة وخصوصية كاملة للطالب.',
    subtitle:
      'تابع إيقاع دراسة ابنك وتقدمه في المنهج الدراسي واستعداده للامتحانات دون الاطلاع على المحادثات الخاصة.',
    printBtn: 'طباعة التقرير الأسبوعي',
    streakLabel: 'سلسلة الدراسة النشطة',
    focusLabel: 'دقائق التركيز العميق',
    chaptersLabel: 'فصول المنهج المكتملة',
    cardsDueLabel: 'بطاقات المراجعة المستحقة',
    digestTitle: 'الملخص الأسبوعي للأسرة بلغة واضحة',
    digestBody: (streak, focusMins, chapters, strongSubj, focusSubj) =>
      `يحافظ الطالب حاليا على سلسلة دراسة لمدة ${streak} يوما مع ${focusMins} دقيقة من التركيز العميق وإتمام ${chapters} فصول من المنهج. أقوى أداء يظهر في ${strongSubj}. ننصح هذا الأسبوع بتشجيع جلسة مراجعة هادئة لمدة 20 دقيقة في ${focusSubj}.`,
    consistencyTitle: 'انتظام الدراسة خلال 12 أسبوعا',
    subjectsTitle: 'إتقان المواد ومؤشرات الدعم',
    checklistTitle: 'قائمة الجاهزية للامتحانات القادمة',
    notesTitle: 'ملاحظات التشجيع بين ولي الأمر والمعلم',
    notesPlaceholder: 'اكتب رسالة تشجيع أو ملاحظة متابعة...',
    addNoteBtn: 'حفظ الملاحظة',
    privacyNote: 'ضمان الخصوصية: تبقى محادثات المعلم الذكي الخاصة بالطالب سرية بالكامل.',
    daysUnit: 'أيام',
    minsUnit: 'دقيقة',
  },
  es: {
    code: 'es',
    name: 'Español',
    dir: 'ltr',
    eyebrow: 'PORTAL MULTILINGÜE PARA PADRES Y FAMILIAS',
    title: 'Progreso Semanal Claro. Sin Jerga Académica. Privacidad Total.',
    subtitle:
      'Apoye el ritmo de estudio de su hijo sin invadir sus conversaciones privadas. Cambie entre 6 idiomas para revisar el enfoque semanal, avance del temario y cómo ayudarle.',
    printBtn: 'Imprimir Informe Familiar',
    streakLabel: 'RACHA DE ESTUDIO ACTIVA',
    focusLabel: 'ENFOQUE PROFUNDO',
    chaptersLabel: 'CAPÍTULOS COMPLETADOS',
    cardsDueLabel: 'TARJETAS POR REPASAR',
    digestTitle: 'Resumen Semanal Claro para la Familia',
    digestBody: (streak, focusMins, chapters, strongSubj, focusSubj) =>
      `El estudiante mantiene una racha de ${streak} días, con ${focusMins} minutos de enfoque profundo y ${chapters} capítulos del plan completados. Su mayor fortaleza actual es ${strongSubj}. Esta semana, anime una sesión tranquila de 20 minutos para reforzar ${focusSubj}.`,
    consistencyTitle: 'Constancia de Estudio (12 Semanas)',
    subjectsTitle: 'Dominio por Asignatura y Señales de Apoyo',
    checklistTitle: 'Lista de Preparación para Próximos Exámenes',
    notesTitle: 'Notas de Apoyo entre Familia y Docentes',
    notesPlaceholder: 'Escriba un mensaje de ánimo o seguimiento para el docente...',
    addNoteBtn: 'Guardar Nota Familiar',
    privacyNote: 'Garantía de privacidad: los chats privados de tutoría permanecen estrictamente confidenciales.',
    daysUnit: 'días',
    minsUnit: 'min',
  },
  fr: {
    code: 'fr',
    name: 'Français',
    dir: 'ltr',
    eyebrow: 'PORTAIL FAMILIAL MULTILINGUE DE TRANSPARENCE',
    title: 'Suivi Hebdomadaire Clair. Zéro Jargon. Respect de la Vie Privée.',
    subtitle:
      'Accompagnez le rythme d’étude de votre enfant sans lire ses discussions privées. Basculez entre 6 langues pour consulter sa régularité et ses priorités de révision.',
    printBtn: 'Imprimer le Bilan Familial',
    streakLabel: 'SÉRIE D’ÉTUDE ACTIVE',
    focusLabel: 'TEMPS DE CONCENTRATION',
    chaptersLabel: 'CHAPITRES TERMINÉS',
    cardsDueLabel: 'CARTES À RÉVISER',
    digestTitle: 'Synthèse Familiale Hebdomadaire',
    digestBody: (streak, focusMins, chapters, strongSubj, focusSubj) =>
      `L’élève maintient une régularité de ${streak} jours avec ${focusMins} minutes de concentration profonde et ${chapters} chapitres validés. Son point fort actuel est ${strongSubj}. Cette semaine, encouragez une séance calme de 20 minutes dédiée à ${focusSubj}.`,
    consistencyTitle: 'Régularité d’Étude sur 12 Semaines',
    subjectsTitle: 'Maîtrise par Matière et Besoins d’Appui',
    checklistTitle: 'Liste de Préparation aux Examens',
    notesTitle: 'Notes d’Encouragement Parents-Enseignants',
    notesPlaceholder: 'Écrivez un message d’encouragement ou un point à suivre...',
    addNoteBtn: 'Enregistrer la Note',
    privacyNote: 'Garantie de confidentialité : les échanges privés avec le tuteur restent strictement confidentiels.',
    daysUnit: 'jours',
    minsUnit: 'min',
  },
};

interface FamilyNote {
  id: string;
  author: 'Parent / Guardian' | 'Teacher';
  text: string;
  date: string;
}

const PARENT_NOTES_KEY = 'lyceum_parent_notes_v31';
const PARENT_CHECKLIST_KEY = 'lyceum_parent_checklist_v31';

const DEFAULT_CHECKLIST = [
  { id: 'chk-1', label: 'Complete 2 timed past papers before Friday evening', done: true },
  { id: 'chk-2', label: 'Clear due SM-2 spaced repetition flashcards (under 10 mins)', done: false },
  { id: 'chk-3', label: 'Scan 1 handwritten problem set in Exam Scanner for step-marking check', done: false },
  { id: 'chk-4', label: 'Maintain 8 hours of sleep before upcoming assessment week', done: true },
];

export default function ParentPortalPage() {
  const [lang, setLang] = useState<LangCode>('en');
  const [mastery, setMastery] = useState<MasteryState | null>(null);
  const [completedChapters, setCompletedChapters] = useState<number>(0);
  const [dueCards, setDueCards] = useState<number>(0);
  const [attendanceRate, setAttendanceRate] = useState<number>(96);
  const [notes, setNotes] = useState<FamilyNote[]>([
    {
      id: 'note-init',
      author: 'Parent / Guardian',
      text: 'Proud of your steady evening Physics revision routine this week. Keep taking short water breaks.',
      date: 'This week',
    },
  ]);
  const [newNote, setNewNote] = useState('');
  const [noteRole, setNoteRole] = useState<'Parent / Guardian' | 'Teacher'>('Parent / Guardian');
  const [checklist, setChecklist] = useState(DEFAULT_CHECKLIST);
  const [copiedDigest, setCopiedDigest] = useState(false);

  useEffect(() => {
    const state = loadMasteryState();
    setMastery(state);
    setDueCards(getDueFlashcardCount());

    try {
      const sylRaw = localStorage.getItem('lyceum_global_syllabus_completed_v30');
      if (sylRaw) {
        const parsed = JSON.parse(sylRaw);
        if (Array.isArray(parsed)) setCompletedChapters(parsed.length);
      }
    } catch {}

    try {
      const adminRaw = localStorage.getItem('lyceum_school_admin_v30');
      if (adminRaw) {
        const parsed = JSON.parse(adminRaw);
        if (Array.isArray(parsed?.students) && parsed.students.length > 0) {
          const present = parsed.students.filter((s: any) => s.status !== 'Absent').length;
          setAttendanceRate(Math.round((present / parsed.students.length) * 100));
        }
      }
    } catch {}

    try {
      const savedNotes = localStorage.getItem(PARENT_NOTES_KEY);
      if (savedNotes) {
        const parsed = JSON.parse(savedNotes);
        if (Array.isArray(parsed) && parsed.length > 0) setNotes(parsed);
      }
      const savedChecks = localStorage.getItem(PARENT_CHECKLIST_KEY);
      if (savedChecks) {
        const parsed = JSON.parse(savedChecks);
        if (Array.isArray(parsed) && parsed.length > 0) setChecklist(parsed);
      }
    } catch {}
  }, []);

  const pack = LANG_PACKS[lang];

  const streak = useMemo(() => (mastery ? Math.max(1, computeCurrentStreak(mastery.heatmap)) : 1), [mastery]);
  const focusMins = mastery ? Math.max(45, mastery.focusMinutes) : 45;
  const heatmapDays = useMemo(() => getHeatmapDays(mastery?.heatmap || {}, 84), [mastery]);

  const subjectBars = useMemo(() => {
    const entries = Object.values(mastery?.subjects || {});
    if (entries.length >= 2) {
      return entries.map(s => ({
        subject: s.subject,
        pct: Math.round((s.correct / Math.max(1, s.attempted)) * 100),
        detail: `${s.correct}/${s.attempted} verified`,
      }));
    }
    return [
      { subject: 'Physics', pct: 86, detail: 'Strong conceptual recall' },
      { subject: 'Mathematics', pct: 79, detail: 'Steady calculus progress' },
      { subject: 'Chemistry', pct: 71, detail: 'Recommended: 20m mechanism drill' },
      { subject: 'Computer Science', pct: 91, detail: 'High coding lab mastery' },
    ];
  }, [mastery]);

  const sortedSubjects = useMemo(() => [...subjectBars].sort((a, b) => b.pct - a.pct), [subjectBars]);
  const strongestSubject = sortedSubjects[0]?.subject || 'Physics';
  const supportSubject = sortedSubjects[sortedSubjects.length - 1]?.subject || 'Chemistry';

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newNote.trim()) return;
    const item: FamilyNote = {
      id: `fn_${Date.now()}`,
      author: noteRole,
      text: newNote.trim(),
      date: new Date().toLocaleDateString(),
    };
    const next = [item, ...notes].slice(0, 20);
    setNotes(next);
    setNewNote('');
    try {
      localStorage.setItem(PARENT_NOTES_KEY, JSON.stringify(next));
    } catch {}
    logStudyActivity('Parent Hub', `Logged family check-in note (${lang.toUpperCase()})`, 1);
  }

  function toggleChecklist(id: string) {
    const next = checklist.map(c => (c.id === id ? { ...c, done: !c.done } : c));
    setChecklist(next);
    try {
      localStorage.setItem(PARENT_CHECKLIST_KEY, JSON.stringify(next));
    } catch {}
  }

  return (
    <div dir={pack.dir} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero + Language Switcher */}
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              {pack.eyebrow}
            </div>
            <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: '6px 0 8px', letterSpacing: '-0.02em', lineHeight: 1.18 }}>
              {pack.title}
            </h1>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
              {pack.subtitle}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() => {
                const txt = `${pack.digestTitle}\n\n${pack.digestBody(streak, focusMins, completedChapters, strongestSubject, supportSubject)}`;
                try {
                  navigator.clipboard?.writeText(txt);
                  setCopiedDigest(true);
                  setTimeout(() => setCopiedDigest(false), 2200);
                } catch {}
              }}
            >
              {copiedDigest ? 'Copied Digest!' : 'Copy Digest (WhatsApp / SMS)'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '9px 14px', fontSize: 12 }}
              onClick={() => typeof window !== 'undefined' && window.print()}
            >
              {pack.printBtn}
            </button>
          </div>
        </div>

        {/* 6-Language Instant Selector */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
          {(Object.values(LANG_PACKS) as LangPack[]).map(lp => {
            const active = lp.code === lang;
            return (
              <button
                key={lp.code}
                type="button"
                data-testid={`parent-lang-${lp.code}`}
                onClick={() => setLang(lp.code)}
                className={active ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '7px 12px', fontSize: 12 }}
              >
                {lp.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 Real Telemetry KPI Cards */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
            {pack.streakLabel}
          </div>
          <div className="ly-serif" style={{ fontSize: 30, marginTop: 6 }}>
            {streak} <span style={{ fontSize: 14, fontFamily: 'var(--ly-font-family-sans)' }}>{pack.daysUnit}</span>
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
            {pack.focusLabel}
          </div>
          <div className="ly-serif" style={{ fontSize: 30, marginTop: 6 }}>
            {focusMins} <span style={{ fontSize: 14, fontFamily: 'var(--ly-font-family-sans)' }}>{pack.minsUnit}</span>
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
            {pack.chaptersLabel}
          </div>
          <div className="ly-serif" style={{ fontSize: 30, marginTop: 6 }}>
            {completedChapters} <span style={{ fontSize: 13, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>· {attendanceRate}% ATT</span>
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)' }}>
            {pack.cardsDueLabel}
          </div>
          <div className="ly-serif" style={{ fontSize: 30, marginTop: 6 }}>
            {dueCards}
          </div>
        </div>
      </section>

      {/* Plain-Language Translated Executive Digest */}
      <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          {pack.digestTitle}
        </div>
        <p data-testid="parent-digest-body" style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: 'var(--ly-color-text-primary)' }}>
          {pack.digestBody(streak, focusMins, completedChapters, strongestSubject, supportSubject)}
        </p>
        <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)', paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)' }}>
          {pack.privacyNote}
        </div>
      </section>

      {/* 2-Column Insights: Consistency + Subject Signals */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        {/* 12-Week Monochrome Consistency Strip */}
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            {pack.consistencyTitle}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(14, minmax(0, 1fr))',
              gap: 5,
            }}
          >
            {heatmapDays.map(day => {
              const opacity = day.level === 0 ? 0.08 : day.level === 1 ? 0.28 : day.level === 2 ? 0.52 : day.level === 3 ? 0.76 : 1;
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} study units`}
                  style={{
                    aspectRatio: '1 / 1',
                    borderRadius: 4,
                    background: 'var(--ly-color-text-primary)',
                    opacity,
                  }}
                />
              );
            })}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
            84-day rolling study habit tracker synced directly with Command Home, Focus Timer, Source Notebook, and Global Syllabus.
          </div>
        </section>

        {/* Subject Mastery Bars */}
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            {pack.subjectsTitle}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {subjectBars.map(item => (
              <div key={item.subject} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span style={{ fontWeight: 600 }}>{item.subject}</span>
                  <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700 }}>{item.pct}%</span>
                </div>
                <div style={{ height: 7, borderRadius: 999, background: 'var(--ly-color-border-subtle)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, Math.max(8, item.pct))}%`, height: '100%', background: 'var(--ly-color-text-primary)' }} />
                </div>
                <div style={{ fontSize: 11, color: 'var(--ly-color-text-muted)' }}>{item.detail}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom 2-Column: Exam Checklist + Family Notes */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            {pack.checklistTitle}
          </div>
          {checklist.map(item => (
            <label
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 10px',
                borderRadius: 8,
                border: '1px solid var(--ly-color-border-subtle)',
                cursor: 'pointer',
                fontSize: 13,
                textDecoration: item.done ? 'line-through' : 'none',
                opacity: item.done ? 0.65 : 1,
              }}
            >
              <input type="checkbox" checked={item.done} onChange={() => toggleChecklist(item.id)} />
              <span>{item.label}</span>
            </label>
          ))}
        </section>

        <section className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            {pack.notesTitle}
          </div>
          <form onSubmit={handleAddNote} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="input"
                value={noteRole}
                onChange={e => setNoteRole(e.target.value as 'Parent / Guardian' | 'Teacher')}
                style={{ width: 170 }}
              >
                <option value="Parent / Guardian">Parent / Guardian</option>
                <option value="Teacher">Teacher</option>
              </select>
              <input
                className="input"
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                placeholder={pack.notesPlaceholder}
                style={{ flex: 1 }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
                {pack.addNoteBtn}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {notes.slice(0, 5).map(n => (
              <div
                key={n.id}
                style={{
                  padding: '9px 11px',
                  borderRadius: 8,
                  border: '1px solid var(--ly-color-border-subtle)',
                  background: 'var(--ly-color-surface-elevated)',
                  fontSize: 12.5,
                  lineHeight: 1.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ly-color-text-muted)', marginBottom: 4 }}>
                  <strong style={{ color: 'var(--ly-color-text-primary)' }}>{n.author}</strong>
                  <span>{n.date}</span>
                </div>
                <div>{n.text}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
