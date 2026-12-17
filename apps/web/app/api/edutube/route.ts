import { NextRequest, NextResponse } from 'next/server';

const BLOCKED_ENTERTAINMENT_PATTERNS = [
  /\b(pubg|bgmi|free\s*fire|fortnite|valorant|gta\s*5|gta\s*v|roblox|minecraft\s*gameplay|call\s*of\s*duty|warzone|esports\s*live)\b/i,
  /\b(official\s*music\s*video|lyric\s*video|full\s*song|bollywood\s*song|punjabi\s*song|rap\s*battle|diss\s*track|remix\s*dj|karaoke|concert\s*live)\b/i,
  /\b(full\s*movie|official\s*trailer|teaser\s*trailer|web\s*series|netflix\s*episode|anime\s*ep|kdrama|soap\s*opera)\b/i,
  /\b(prank|roast\s*video|funny\s*memes|try\s*not\s*to\s*laugh|tiktok\s*compilation|instagram\s*reels|celebrity\s*gossip|paparazzi|mukbang|daily\s*vlog|shopping\s*haul|unboxing\s*iphone)\b/i,
  /\b(ipl\s*highlights|wwe\s*smackdown|ufc\s*knockout|casino|betting|gambling)\b/i,
];

const EDUCATIONAL_SIGNAL_PATTERNS = [
  /\b(lecture|tutorial|course|lesson|class\s*\d+|grade\s*\d+|chapter|syllabus|ncert|cbse|icse|jee|neet|upsc|gate|sat|ap\s+|ib\s+|a-level|gcse|igcse|olympiad)\b/i,
  /\b(physics|mathematics|math|calculus|algebra|geometry|trigonometry|chemistry|organic|inorganic|biology|genetics|anatomy|computer\s*science|programming|python|javascript|typescript|java|c\+\+|rust|algorithms|data\s*structures|machine\s*learning|statistics|economics|history|geography|grammar|engineering|thermodynamics|electromagnetism|quantum|linear\s*algebra|differential\s*equations)\b/i,
  /\b(mit|stanford|harvard|cs50|iit|nptel|khan\s*academy|3blue1brown|crash\s*course| crashcourse|freecodecamp|organic\s*chemistry\s*tutor|physics\s*wallah|unacademy|vedantu|professor|academy|university|institute|explained|derivation|proof|problem\s*solving|past\s*paper)\b/i,
];

function evaluateEduGuard(textToInspect: string, strictSignalRequired = false): {
  allowed: boolean;
  reason?: string;
} {
  const clean = textToInspect.trim();
  if (!clean) {
    return { allowed: false, reason: 'Enter an academic topic, syllabus chapter, or educational YouTube lecture.' };
  }
  for (const pat of BLOCKED_ENTERTAINMENT_PATTERNS) {
    if (pat.test(clean)) {
      return {
        allowed: false,
        reason:
          'EduGuard Strict Academic Firewall: Entertainment, gaming, music videos, movies, pranks, and vlogs are strictly blocked on Lyceum OS. Only educational lectures & tutorials are permitted.',
      };
    }
  }
  if (strictSignalRequired) {
    const hasEdu = EDUCATIONAL_SIGNAL_PATTERNS.some(p => p.test(clean));
    if (!hasEdu) {
      return {
        allowed: false,
        reason:
          'EduGuard could not verify an academic or educational lecture signal in that video title/channel. Please use a lecture, course, tutorial, or textbook topic video.',
      };
    }
  }
  return { allowed: true };
}

function extractYoutubeVideoId(urlOrId: string): string | null {
  const s = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = u.pathname.split('/').filter(Boolean);
    const candidate = parts[parts.length - 1] || '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(candidate)) return candidate;
  } catch {}
  return null;
}

function parseDurationToSeconds(dur: string): number {
  const parts = dur.split(':').map(Number);
  if (parts.some(isNaN)) return 600;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 600;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  const language = (req.nextUrl.searchParams.get('language') || 'English').trim();

  const guard = evaluateEduGuard(q, false);
  if (!guard.allowed) {
    return NextResponse.json({
      blocked: true,
      reason: guard.reason,
      items: [],
    });
  }

  // Scope search explicitly as an academic lecture on YouTube
  const scopedQuery = EDUCATIONAL_SIGNAL_PATTERNS.some(p => p.test(q))
    ? `${q} lecture`
    : `${q} educational lecture tutorial`;

  try {
    const ytRes = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(scopedQuery)}&sp=EgIQAQ%253D%253D`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        cache: 'no-store',
      }
    );
    const html = await ytRes.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    const items: any[] = [];

    if (match && match[1]) {
      const json = JSON.parse(match[1]);
      const contents =
        json?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
      for (const sec of contents) {
        const list = sec?.itemSectionRenderer?.contents || [];
        for (const entry of list) {
          const v = entry?.videoRenderer;
          if (!v || !v.videoId) continue;
          const title = v.title?.runs?.map((r: any) => r.text).join('') || '';
          const channel = v.ownerText?.runs?.[0]?.text || 'Academic Educator';
          const durText = v.lengthText?.simpleText || '18:00';
          const durSec = parseDurationToSeconds(durText);

          // Block YouTube Shorts (< 90s) and any entertainment/non-educational matches
          if (durSec < 90) continue;
          const check = evaluateEduGuard(`${title} ${channel}`, false);
          if (!check.allowed) continue;

          items.push({
            id: `edutube-${v.videoId}`,
            youtube_video_id: v.videoId,
            youtube_url: `https://www.youtube.com/watch?v=${v.videoId}`,
            original_title: title,
            channel_id: channel.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            channel_name: channel,
            channel_tier: 'EduGuard Verified YouTube',
            thumbnail_url: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
            duration_seconds: durSec,
            duration_formatted: durText,
            language,
            subject: q.slice(0, 32),
            board: 'Global Academic YouTube',
            chapter: 'EduTube Live Search',
            academic_tags: ['EduGuard Verified', '+35 Rank RP'],
            verification_status: 'EduGuard Verified',
            quality_rating: '+35 RP',
          });
          if (items.length >= 18) break;
        }
        if (items.length >= 18) break;
      }
    }

    return NextResponse.json({
      blocked: false,
      query: q,
      items,
    });
  } catch (err: any) {
    return NextResponse.json({
      blocked: false,
      query: q,
      items: [],
      note: err?.message || 'Live YouTube search unavailable; showing curated verified catalog.',
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawUrl = String(body?.youtubeUrl || '').trim();
    const videoId = extractYoutubeVideoId(rawUrl);
    if (!videoId) {
      return NextResponse.json(
        { blocked: true, reason: 'Please paste a valid YouTube lecture URL or 11-character video ID.' },
        { status: 400 }
      );
    }

    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      { cache: 'no-store' }
    );
    if (!oembedRes.ok) {
      return NextResponse.json(
        { blocked: true, reason: 'Video not found or embedding is disabled by the uploader.' },
        { status: 404 }
      );
    }
    const meta = await oembedRes.json();
    const title = String(meta?.title || '');
    const author = String(meta?.author_name || 'Educator');

    const check = evaluateEduGuard(`${title} ${author}`, true);
    if (!check.allowed) {
      return NextResponse.json({
        blocked: true,
        reason: check.reason,
        inspectedTitle: title,
        inspectedChannel: author,
      });
    }

    return NextResponse.json({
      blocked: false,
      lecture: {
        id: `edutube-${videoId}`,
        youtube_video_id: videoId,
        youtube_url: `https://www.youtube.com/watch?v=${videoId}`,
        original_title: title,
        channel_id: author.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        channel_name: author,
        channel_tier: 'EduGuard Verified Link',
        thumbnail_url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration_formatted: 'Lecture',
        language: 'English',
        subject: 'Verified YouTube Lecture',
        board: 'EduGuard Approved',
        chapter: author,
        academic_tags: ['EduGuard Approved', '+35 Rank RP'],
        verification_status: 'EduGuard Verified',
        quality_rating: '+35 RP',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ blocked: true, reason: err?.message || 'Validation failed.' }, { status: 500 });
  }
}
