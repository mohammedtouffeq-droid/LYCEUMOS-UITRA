/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  env: {
    NEXT_PUBLIC_LYCEUM_BUILD: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'local',
  },
  async redirects() {
    // Old bookmarks and installed shortcuts should reach their current equivalents.
    const replacements = {
      '/learn': ['academy','advanced','course-player','curriculum','learning-core','learning-journey','resources','search','video-lectures','learning-intelligence'],
      '/school': ['admin','classroom-suite','lesson-planner','school-admin','teacher','verification','live-class'],
      '/arena': ['class-chat','community','social'],
      '/study-rooms': ['call/:callId','p2p-study-room','quiet-signal','study-timer'],
      '/practice': ['blurting','live-quiz','scanner','snap-mark'],
      '/exams': ['exam-generator','exam-sprint','oral-exam'],
      '/today': ['micro-goals','notebook','resume','study-tools','tiny-wins-garden'],
      '/progress': ['completion','learning-graph','reality-check'],
      '/labs': ['studio','visual-engine','vision'],
      '/whiteboard': ['ai-slides','camera-canvas','learning-walls','voice-visual-canvas'],
      '/tutor': ['ai-brain','contextual-audio','multilingual-teacher','voice-agent','voice-teacher'],
      '/settings': ['app-info','crdt-sync','support','tier-runtime'],
      '/account': ['profile','profile/:username','patron'],
      '/parent': ['family-digest'],
      '/knowledge-world': ['arcade'],
      '/codex': ['project-packs'],
      '/': ['future','learning-os','roadmap'],
    };
    return Object.entries(replacements).flatMap(([destination, paths]) =>
      paths.map(path => ({source: '/' + path, destination, permanent: false})));
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'on-device-speech-recognition=(self), microphone=(self)',
          },
        ],
      },
    ];
  },
};
export default nextConfig;

