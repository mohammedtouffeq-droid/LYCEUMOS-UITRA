// The message row supplies the session id, channel and server timestamp.
// Only posting and reacting write data. Countdown ticks never hit the network.
export const focusDurations = [15, 25, 45] as const;
export type FocusDuration = (typeof focusDurations)[number];

export type FocusPost = {
  id: string;
  channel_id: string;
  created_at: string;
  body: string;
  is_deleted: boolean;
};

export function focusPost(goal: string, minutes: FocusDuration): string {
  const title = goal.trim().replace(/\s+/g, ' ');
  if (!title || title.length > 140 || !focusDurations.includes(minutes)) {
    throw new Error('Choose a duration and a goal of up to 140 characters.');
  }
  return `[Focus ${minutes}m] ${title}`;
}

export function readFocus(post: FocusPost, channelId: string) {
  if (post.is_deleted || post.channel_id !== channelId) return null;
  const parsed = /^\[Focus (15|25|45)m\] (.{1,140})$/u.exec(post.body);
  const start = Date.parse(post.created_at);
  if (!parsed || !parsed[2].trim() || !Number.isFinite(start)) return null;
  const seconds = Number(parsed[1]) * 60;
  return { id: post.id, goal: parsed[2], seconds, end: start + seconds * 1000 };
}

export function timeLeft(end: number, seconds: number, now: number) {
  return Math.max(0, Math.min(seconds, Math.ceil((end - now) / 1000)));
}

export function roomMatches(room: { name: string; subject: string; board: string }, query: string) {
  const haystack = [room.name, room.subject, room.board].join(' ').normalize('NFKC').toLowerCase();
  return query.normalize('NFKC').toLowerCase().trim().split(/\s+/).every(word => haystack.includes(word));
}
