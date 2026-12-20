import { getCatalogVideos } from '../../../lib/standaloneCatalog';
import { NextRequest, NextResponse } from 'next/server';

const BLOCKED_ENTERTAINMENT_PATTERNS = [
  /\b(pubg|bgmi|free\s*fire|fortnite|valorant|gta\s*5|gta\s*v|roblox|minecraft\s*gameplay|call\s*of\s*duty|warzone|esports\s*live)\b/i,
  /\b(official\s*music\s*video|lyric\s*video|full\s*song|bollywood\s*song|punjabi\s*song|rap\s*battle|diss\s*track|remix\s*dj|karaoke|concert\s*live)\b/i,
  /\b(full\s*movie|official\s*trailer|teaser\s*trailer|web\s*series|netflix\s*episode|anime\s*ep|kdrama|soap\s*opera)\b/i,
  /\b(prank|roast\s*video|funny\s*memes|try\s*not\s*to\s*laugh|tiktok\s*compilation|instagram\s*reels|celebrity\s*gossip|paparazzi|mukbang|daily\s*vlog|shopping\s*haul|unboxing\s*iphone)\b/i,
  /\b(ipl\s*highlights|wwe\s*smackdown|ufc\s*knockout|casino|betting|gambling)\b/i,
];

// Search and pasted links share an explicit catalog. An academic-looking
// title alone is insufficient to admit a new video.
export function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q')?.trim() || '';
  if (!query || BLOCKED_ENTERTAINMENT_PATTERNS.some(pattern => pattern.test(query))) {
    return NextResponse.json({ blocked: true, items: [], reason: 'EduGuard Strict Academic Firewall · Choose a study topic.' });
  }
  const result = getCatalogVideos({ q: query, language: req.nextUrl.searchParams.get('language') || undefined });
  return NextResponse.json({ ...result, blocked: false });
}

export async function POST(req: NextRequest) {
  try {
    const url = new URL((await req.json()).youtubeUrl);
    const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) :
      ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname) && url.pathname === '/watch' ?
      url.searchParams.get('v') : null;
    if (url.protocol === 'https:' && id && /^[a-zA-Z0-9_-]{11}$/.test(id)) {
      const lecture = getCatalogVideos({ limit: 100 }).items.find(item => item.youtube_video_id === id);
      if (lecture) return NextResponse.json({ blocked: false, lecture });
    }
  } catch {
    // A malformed link is handled like an unknown video.
  }
  return NextResponse.json({ blocked: true, reason: 'Only videos already in the Lyceum study catalog can open here.' }, { status: 422 });
}
