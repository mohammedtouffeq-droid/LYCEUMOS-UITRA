'use client';

import {createContext, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';

export type Locale = 'en' | 'es' | 'fr' | 'de' | 'ar' | 'zh' | 'ja' | 'pt' | 'ru' | 'hi' | 'ur' | 'bn' | 'id';

type MessageMap = Record<string, string>;

const enMessages: MessageMap = {
  'app.name': 'Lyceum',
  'app.tagline': 'Learning for everyone',
  'app.slogan': 'LEARN · PRACTICE · MASTER',
  'accessibility.skipToContent': 'Skip to content',
  'accessibility.primaryNavigation': 'Primary navigation',
  'accessibility.openNavigation': 'Open navigation',
  'accessibility.closeNavigation': 'Close navigation',
  'nav.groupLearn': 'Learn',
  'nav.dashboard': 'Dashboard',
  'nav.learnUniverse': 'Learn Universe',
  'nav.curriculum': 'Curriculum',
  'nav.practice': 'Practice',
  'nav.studyTools': 'Study Tools',
  'nav.aiTutor': 'AI Tutor',
  'nav.groupIntelligence': 'Intelligence',
  'nav.memoryEngine': 'Memory Engine',
  'nav.learningOS': 'Global Learning OS',
  'nav.codex': '⚡ Lyceum Codex (AI Studio)',
  'nav.visualEngine': '🎨 3Blue1Brown Concept Engine',
  'nav.videoLectures': 'Video Lectures',
  'nav.studyTimer': 'Study Timer & Oral Test',
  'nav.examGenerator': '100/100 Exam & MCQ Generator',
  'nav.voiceAgent': 'AI Voice Help Agent',
  'nav.groupClassroom': 'Classroom Powerhouse',
  'nav.classroomSuite': 'Classroom Suite Hub',
  'nav.lessonPlanner': 'AI Lesson Plan Generator',
  'nav.aiSlides': 'AI Slide Deck Presenter',
  'nav.liveQuiz': 'Live Classroom Quiz Arena',
  'nav.classChat': 'Safe Class Chat & Q&A',
  'nav.snapMark': 'Snap & Mark AI Grader',
  'nav.familyDigest': 'Family Digest & Parent Portal',
  'nav.learningWalls': 'Learning Walls',
  'nav.arcade': 'Learning Arcade',
  'nav.projectPacks': 'Project Packs',
  'nav.quietSignal': 'Quiet Signal & Reset',
  'nav.tinyWins': 'Tiny Wins Garden (SM-2)',
  'nav.aiBrain': 'AI Brain',
  'nav.learningGraph': 'Learning Graph',
  'nav.memoryMoments': 'Memory Moments',
  'nav.home': 'Home',
  'nav.learn': 'Learn',
  'nav.connect': 'Connect',
  'nav.search': 'Search',
  'nav.profile': 'Profile',
  'cockpit.modeCockpit': 'Cockpit',
  'cockpit.modeUniverse': 'Universe',
  'cockpit.switchView': 'Switch Home View',
  'nav.groupExplore': 'Explore',
  'nav.universalSearch': 'Universal Search',
  'nav.visionLab': 'Vision Lab',
  'nav.voiceTeacher': 'Voice Teacher',
  'nav.voiceVisual': 'Voice → Visual',
  'nav.focusRewards': 'Focus Rewards',
  'nav.futureLab': 'Future Lab',
  'nav.groupCommunity': 'Community',
  'nav.studyRooms': 'Study Rooms',
  'nav.studio': '⚡ Unified Master Studio (5-in-1)',
  'nav.whiteboard': 'Collaborative Whiteboard',
  'nav.coursePlayer': 'Course Player (LearnHouse)',
  'nav.p2pStudyRoom': 'P2P Video Study Rooms',
  'nav.flashcards': 'Flashcards (SM-2 Spaced Repetition)',
  'nav.crdtSync': 'High-Speed CRDT Sync Arena',
  'nav.peopleMessages': 'People & Messages',
  'nav.resources': 'Resources',
  'nav.groupManage': 'Manage',
  'nav.teacher': 'Teacher',
  'nav.parent': 'Parent',
  'nav.support': 'Support',
  'nav.patron': 'Patrons of Knowledge',
  'nav.controlCenter': 'Control Center',
  'nav.settings': 'Settings',
  'nav.admin': 'Admin',
  'nav.appInfo': 'App Info',
  'nav.completion': 'Completion',
  'nav.accountAccess': 'Account & access',
  'shell.offlineFirst': 'Offline-first learning',
  'shell.readingMode': 'Reading mode',
  'shell.premium': '100% Free Access',
  'shell.timedAccess': 'Unlimited Access',
  'shell.ready': 'Ready',
  'shell.sessionEnded': 'Your learning session has ended.',
  'shell.timeLimitReached': 'Learning session active.',
  'shell.dailyAccess': 'Daily learning access',
  'shell.minutesUsed': '{{used}} / {{total}} min',
  'shell.sessionsUsed': '{{used}} / {{total}} sessions',
  'theme.scenesTitle': 'Space scenes',
  'scene.selected': 'Selected scene: {{name}}',
  'scene.select': 'Select scene: {{name}}',
  'scene.lock': 'Lock current scene',
  'scene.resume': 'Resume scene rotation',
  'scene.credit': 'Credit: {{credit}}',
};

const messages: Record<Locale, MessageMap> = {
  en: enMessages,
  es: {
    ...enMessages,
    'app.tagline': 'Aprendizaje para todos en el mundo',
    'app.slogan': 'APRENDE · PRACTICA · DOMINA',
    'nav.groupLearn': 'Aprender', 'nav.dashboard': 'Panel Principal', 'nav.curriculum': 'Currículo Global', 'nav.practice': 'Práctica',
    'nav.studyTools': 'Herramientas de Estudio', 'nav.aiTutor': 'Tutor de IA', 'nav.learningOS': 'SO de Aprendizaje Global',
    'nav.learningGraph': 'Grafo de Conocimiento', 'nav.studyRooms': 'Salas de Estudio', 'nav.settings': 'Ajustes',
    'nav.support': 'Soporte', 'nav.patron': 'Mecenas del Conocimiento', 'shell.ready': 'Listo', 'nav.search': 'Buscar', 'nav.profile': 'Perfil',
  },
  fr: {
    ...enMessages,
    'app.tagline': 'L\'apprentissage pour chacun dans le monde',
    'app.slogan': 'APPRENDRE · PRATIQUER · MAÎTRISER',
    'nav.groupLearn': 'Apprendre', 'nav.dashboard': 'Tableau de bord', 'nav.curriculum': 'Curriculum Mondial', 'nav.practice': 'Pratique',
    'nav.studyTools': 'Outils d\'étude', 'nav.aiTutor': 'Tuteur IA', 'nav.learningOS': 'OS d\'Apprentissage Mondial',
    'nav.learningGraph': 'Graphe de Connaissances', 'nav.studyRooms': 'Salles d\'Étude', 'nav.settings': 'Paramètres',
    'nav.support': 'Assistance', 'nav.patron': 'Mécènes du Savoir', 'shell.ready': 'Prêt', 'nav.search': 'Recherche', 'nav.profile': 'Profil',
  },
  de: {
    ...enMessages,
    'app.tagline': 'Bildung für jeden Menschen auf der Welt',
    'app.slogan': 'LERNEN · ÜBEN · MEISTERN',
    'nav.groupLearn': 'Lernen', 'nav.dashboard': 'Übersicht', 'nav.curriculum': 'Globaler Lehrplan', 'nav.practice': 'Übung',
    'nav.studyTools': 'Lernwerkzeuge', 'nav.aiTutor': 'KI-Tutor', 'nav.learningOS': 'Globales Lern-Betriebssystem',
    'nav.learningGraph': 'Wissensgraph', 'nav.studyRooms': 'Studienräume', 'nav.settings': 'Einstellungen',
    'nav.support': 'Hilfe', 'nav.patron': 'Förderer des Wissens', 'shell.ready': 'Bereit', 'nav.search': 'Suche', 'nav.profile': 'Profil',
  },
  ar: {
    ...enMessages,
    'app.tagline': 'التعليم حق للجميع في كل مكان',
    'app.slogan': 'تعلّم · تدرّب · أتقن',
    'nav.groupLearn': 'تعلّم', 'nav.dashboard': 'لوحة القيادة', 'nav.curriculum': 'المناهج الدولية', 'nav.practice': 'التدريب',
    'nav.studyTools': 'أدوات الدراسة', 'nav.aiTutor': 'معلم الذكاء الاصطناعي', 'nav.learningOS': 'نظام التعلم العالمي',
    'nav.learningGraph': 'مخطط المعرفة', 'nav.studyRooms': 'غرف الدراسة', 'nav.settings': 'الإعدادات',
    'nav.support': 'الدعم والمساعدة', 'nav.patron': 'رعاة المعرفة', 'shell.ready': 'جاهز', 'nav.search': 'بحث', 'nav.profile': 'الملف الشخصي',
  },
  zh: {
    ...enMessages,
    'app.tagline': '让全球每个人都能平等享受优质教育',
    'app.slogan': '学习 · 练习 · 掌握',
    'nav.groupLearn': '学习', 'nav.dashboard': '学习控制台', 'nav.curriculum': '国际课程体系', 'nav.practice': '实战练习',
    'nav.studyTools': '学习工具箱', 'nav.aiTutor': 'AI 导师', 'nav.learningOS': '全球学习操作系统',
    'nav.learningGraph': '知识图谱', 'nav.studyRooms': '自习互动室', 'nav.settings': '设置',
    'nav.support': '技术支持', 'nav.patron': '知识赞助计划', 'shell.ready': '就绪', 'nav.search': '搜索', 'nav.profile': '个人主页',
  },
  ja: {
    ...enMessages,
    'app.tagline': '世界中のすべての人に学びの力を',
    'app.slogan': '学ぶ · 練習する · 極める',
    'nav.groupLearn': '学習', 'nav.dashboard': 'ダッシュボード', 'nav.curriculum': '国際カリキュラム', 'nav.practice': '練習問題',
    'nav.studyTools': '学習ツール', 'nav.aiTutor': 'AI チューター', 'nav.learningOS': 'グローバル学習OS',
    'nav.learningGraph': '知識グラフ', 'nav.studyRooms': '自習ルーム', 'nav.settings': '設定',
    'nav.support': 'サポート', 'nav.patron': '知識の守護者', 'shell.ready': '準備完了', 'nav.search': '検索', 'nav.profile': 'プロフィール',
  },
  pt: {
    ...enMessages,
    'app.tagline': 'Aprendizado para todos no mundo',
    'app.slogan': 'APRENDA · PRATIQUE · DOMINE',
    'nav.groupLearn': 'Aprender', 'nav.dashboard': 'Painel', 'nav.curriculum': 'Currículo Global', 'nav.practice': 'Prática',
    'nav.studyTools': 'Ferramentas de Estudo', 'nav.aiTutor': 'Tutor de IA', 'nav.learningOS': 'SO de Aprendizado Global',
    'nav.learningGraph': 'Grafo de Conhecimento', 'nav.studyRooms': 'Salas de Estudo', 'nav.settings': 'Configurações',
    'nav.support': 'Suporte', 'nav.patron': 'Mecenas do Conhecimento', 'shell.ready': 'Pronto', 'nav.search': 'Buscar', 'nav.profile': 'Perfil',
  },
  ru: {
    ...enMessages,
    'app.tagline': 'Обучение для каждого человека на Земле',
    'app.slogan': 'УЧИСЬ · ПРАКТИКУЙСЯ · ДОСТИГАЙ',
    'nav.groupLearn': 'Учеба', 'nav.dashboard': 'Панель управления', 'nav.curriculum': 'Мировые программы', 'nav.practice': 'Практика',
    'nav.studyTools': 'Инструменты обучения', 'nav.aiTutor': 'ИИ-Репетитор', 'nav.learningOS': 'Глобальная ОС Обучения',
    'nav.learningGraph': 'Граф знаний', 'nav.studyRooms': 'Учебные комнаты', 'nav.settings': 'Настройки',
    'nav.support': 'Поддержка', 'nav.patron': 'Покровители Знаний', 'shell.ready': 'Готово', 'nav.search': 'Поиск', 'nav.profile': 'Профиль',
  },
  hi: {
    ...enMessages,
    'app.tagline': 'दुनिया के हर छात्र के लिए मुफ्त शिक्षा',
    'app.slogan': 'सीखें · अभ्यास करें · महारत हासिल करें',
    'nav.groupLearn': 'सीखें (Learn)', 'nav.dashboard': 'डैशबोर्ड', 'nav.curriculum': 'पाठ्यक्रम', 'nav.practice': 'अभ्यास',
    'nav.studyTools': 'अध्ययन उपकरण', 'nav.aiTutor': 'एआई ट्यूटर', 'nav.learningOS': 'ग्लोबल लर्निंग ओएस',
    'nav.videoLectures': 'वीडियो लेक्चर्स', 'nav.appInfo': 'ऐप इन्फो', 'nav.studyTimer': 'स्टडी टाइमर', 'nav.examGenerator': 'एग्जाम जनरेटर', 'nav.voiceAgent': 'वॉइस हेल्प एजेंट',
    'nav.groupClassroom': 'क्लासरूम पावरहाउस', 'nav.classroomSuite': 'क्लासरूम सुइट हब', 'nav.lessonPlanner': 'लेसन प्लान जनरेटर',
    'nav.aiSlides': 'एआई स्लाइड मेकर', 'nav.liveQuiz': 'लाइव क्विज एरीना', 'nav.classChat': 'सेफ क्लास चैट', 'nav.snapMark': 'स्नैप एंड मार्क',
    'nav.familyDigest': 'फैमिली डाइजेस्ट', 'nav.learningWalls': 'लर्निंग वॉल्स', 'nav.arcade': 'लर्निंग आर्केड', 'nav.projectPacks': 'प्रोजेक्ट पैक्स',
    'nav.quietSignal': 'क्वाइट सिग्नल', 'nav.tinyWins': 'टाइनी विन्स (SM-2)',
    'nav.learningGraph': 'ज्ञान ग्राफ', 'nav.studyRooms': 'अध्ययन कक्ष', 'nav.settings': 'सेटिंग्स',
    'nav.support': 'सहायता', 'nav.patron': 'ज्ञान के संरक्षक', 'shell.ready': 'तैयार', 'nav.search': 'खोजें', 'nav.profile': 'प्रोफाइल',
  },
  ur: {
    ...enMessages,
    'app.tagline': 'سب کے لیے مفت بین الاقوامی تعلیم',
    'app.slogan': 'سیکھیں · مشق کریں · مہارت حاصل کریں',
    'nav.groupLearn': 'تعلیم (Learn)', 'nav.dashboard': 'ڈیش بورڈ', 'nav.curriculum': 'نصاب', 'nav.practice': 'مشق',
    'nav.studyTools': 'مطالعہ کے آلات', 'nav.aiTutor': 'اے آئی ٹیوٹر', 'nav.learningOS': 'عالمی تعلیمی او ایس',
    'nav.videoLectures': 'ویڈیو لیکچرز', 'nav.appInfo': 'ایپ کی معلومات', 'nav.studyTimer': 'اسٹڈی ٹائمر', 'nav.examGenerator': 'امتحان جنریٹر', 'nav.voiceAgent': 'وائس ایجنٹ',
    'nav.groupClassroom': 'کلاس روم پاور ہاؤس', 'nav.classroomSuite': 'کلاس روم سویٹ', 'nav.lessonPlanner': 'اسباق کا منصوبہ',
    'nav.aiSlides': 'سلائیڈ میکر', 'nav.liveQuiz': 'لائیو کوئز', 'nav.classChat': 'محفوظ کلاس چیٹ', 'nav.snapMark': 'سنیپ اینڈ مارک',
    'nav.familyDigest': 'فیملی ڈائجسٹ', 'nav.learningWalls': 'لرننگ والز', 'nav.arcade': 'لرننگ آرکیڈ', 'nav.projectPacks': 'پروجیکٹ پیک',
    'nav.quietSignal': 'پرسکون سگنل', 'nav.tinyWins': 'ٹائنی ونز گارڈن',
    'nav.learningGraph': 'علم کا گراف', 'nav.studyRooms': 'اسٹڈی رومز', 'nav.settings': 'ترتیبات',
    'nav.support': 'مدد', 'nav.patron': 'علم کے سرپرست', 'shell.ready': 'تیار', 'nav.search': 'تلاش', 'nav.profile': 'پروفائل',
  },
  bn: {
    ...enMessages,
    'app.tagline': 'সবার জন্য উন্মুক্ত বিশ্বমানের শিক্ষা',
    'app.slogan': 'শিখুন · অনুশীলন করুন · দক্ষতা অর্জন করুন',
    'nav.groupLearn': 'শেখা', 'nav.dashboard': 'ড্যাশবোর্ড', 'nav.curriculum': 'পাঠ্যক্রম', 'nav.practice': 'অনুশীলন',
    'nav.studyTools': 'অধ্যয়ন সরঞ্জাম', 'nav.aiTutor': 'এআই গৃহশিক্ষক', 'nav.learningOS': 'গ্লোবাল লার্নিং ওএস',
    'nav.learningGraph': 'জ্ঞান গ্রাফ', 'nav.studyRooms': 'স্টাডি রুম', 'nav.settings': 'সেটিংস',
    'nav.support': 'সহায়তা', 'nav.patron': 'জ্ঞানের পৃষ্ঠপোষক', 'shell.ready': 'প্রস্তুত', 'nav.search': 'অনুসন্ধান', 'nav.profile': 'প্রোফাইল',
  },
  id: {
    ...enMessages,
    'app.tagline': 'Pembelajaran terbuka untuk setiap siswa di dunia',
    'app.slogan': 'PELAJARI · LATIHAN · KUASAI',
    'nav.groupLearn': 'Belajar', 'nav.dashboard': 'Dasbor', 'nav.curriculum': 'Kurikulum Global', 'nav.practice': 'Latihan',
    'nav.studyTools': 'Alat Belajar', 'nav.aiTutor': 'Tutor AI', 'nav.learningOS': 'OS Pembelajaran Global',
    'nav.learningGraph': 'Grafik Pengetahuan', 'nav.studyRooms': 'Ruang Belajar', 'nav.settings': 'Pengaturan',
    'nav.support': 'Dukungan', 'nav.patron': 'Pelindung Pengetahuan', 'shell.ready': 'Siap', 'nav.search': 'Cari', 'nav.profile': 'Profil',
  },
};

export type MessageKey = keyof typeof enMessages;

export const SUPPORTED_LOCALES: Array<{id: Locale; label: string}> = [
  {id: 'en', label: 'English 🇺🇸'},
  {id: 'es', label: 'Español 🇪🇸'},
  {id: 'fr', label: 'Français 🇫🇷'},
  {id: 'de', label: 'Deutsch 🇩🇪'},
  {id: 'ar', label: 'العربية 🇸🇦'},
  {id: 'zh', label: '中文 🇨🇳'},
  {id: 'ja', label: '日本語 🇯🇵'},
  {id: 'pt', label: 'Português 🇧🇷'},
  {id: 'ru', label: 'Русский 🇷🇺'},
  {id: 'hi', label: 'हिन्दी 🇮🇳'},
  {id: 'ur', label: 'اردو 🇵🇰'},
  {id: 'bn', label: 'বাংলা 🇧🇩'},
  {id: 'id', label: 'Bahasa Indonesia 🇮🇩'},
];

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = localStorage.getItem('lyceum_language') as Locale | null;
    if (stored && stored in messages) return stored;
  } catch {}
  const browser = navigator.language.toLowerCase();
  for (const loc of SUPPORTED_LOCALES) {
    if (browser.startsWith(loc.id)) return loc.id;
  }
  return 'en';
}

function applyLocale(locale: Locale) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.documentElement.dir = (locale === 'ar' || locale === 'ur') ? 'rtl' : 'ltr';
}

const I18nContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  formatNumber: (value: number) => string;
}>({
  locale: 'en',
  setLocale: () => {},
  t: key => enMessages[key] || key,
  formatNumber: value => String(value),
});

export function I18nProvider({children}: {children: ReactNode}) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    const initial = getInitialLocale();
    setLocaleState(initial);
    applyLocale(initial);
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    applyLocale(next);
    try { localStorage.setItem('lyceum_language', next); } catch {}
    window.dispatchEvent(new CustomEvent('lyceum-language-change', {detail: {locale: next}}));
  };

  const value = useMemo(() => ({
    locale,
    setLocale,
    t: (key: MessageKey, vars?: Record<string, string | number>) => {
      const template = messages[locale]?.[key] ?? enMessages[key] ?? key;
      return template.replace(/\{\{(\w+)\}\}/g, (_, name) => String(vars?.[name] ?? `{{${name}}}`));
    },
    formatNumber: (value: number) => new Intl.NumberFormat(locale).format(value),
  }), [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
