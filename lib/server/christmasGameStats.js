// Turns the Christmas game's event log into the admin numbers. Events are only
// ever appended, so everything here is counted from them, and each game is
// counted once per kind of event however many times it was sent.
// Pure function, no imports: unit-tested directly.

export const EVENT_TYPES = ['visit', 'start', 'complete', 'replay', 'share', 'save'];
const PER_GAME = ['start', 'complete', 'replay', 'share', 'save'];

const blank = (handle) => ({
  handle,
  visits: 0,
  visitors: new Set(),
  start: new Set(),
  complete: new Set(),
  replay: new Set(),
  share: new Set(),
  save: new Set(),
  bestScore: 0,
  bestTitle: '',
  lastSeen: '',
});

export function summarise(rows) {
  const events = (rows || [])
    .filter((e) => e && EVENT_TYPES.includes(e.type))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

  // Visits happen before a handle is entered, so credit them to the handle
  // that visitor goes on to use (their latest one).
  const handleOf = new Map();
  for (const e of events) if (e.handle && e.visitorId) handleOf.set(e.visitorId, e.handle);

  const visitors = new Set();
  const totals = { visits: 0, uniqueVisitors: 0, visitsWithoutHandle: 0 };
  const games = Object.fromEntries(PER_GAME.map((t) => [t, new Set()]));
  const best = new Map(); // gameId -> { score, title }
  const by = new Map();

  for (const e of events) {
    if (e.visitorId) visitors.add(e.visitorId);
    const handle = e.handle || handleOf.get(e.visitorId) || '';
    if (e.type === 'visit') {
      totals.visits += 1;
      if (!handle) totals.visitsWithoutHandle += 1;
    } else if (e.gameId) {
      games[e.type].add(e.gameId);
    }
    if (!handle) continue;
    if (!by.has(handle)) by.set(handle, blank(handle));
    const h = by.get(handle);
    if (e.visitorId) h.visitors.add(e.visitorId);
    if (e.type === 'visit') h.visits += 1;
    else if (e.gameId) h[e.type].add(e.gameId);
    if (e.type === 'complete' && e.gameId) {
      const score = Number(e.score) || 0;
      if (!best.has(e.gameId)) best.set(e.gameId, { score, title: e.title });
      if (score > h.bestScore || !h.bestTitle) {
        h.bestScore = Math.max(h.bestScore, score);
        h.bestTitle = score >= h.bestScore ? e.title || h.bestTitle : h.bestTitle;
      }
    }
    if (String(e.createdAt) > h.lastSeen) h.lastSeen = String(e.createdAt);
  }

  totals.uniqueVisitors = visitors.size;
  for (const t of PER_GAME) totals[t === 'complete' ? 'completions' : t === 'start' ? 'starts' : `${t}s`] = games[t].size;
  totals.handles = by.size;
  totals.completionRate = totals.starts ? Math.round((totals.completions / totals.starts) * 100) : 0;
  totals.shareRate = totals.completions ? Math.round((totals.shares / totals.completions) * 100) : 0;
  const scores = [...best.values()].map((b) => b.score);
  totals.averageScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  totals.topScore = scores.length ? Math.max(...scores) : 0;

  const titles = {};
  for (const b of best.values()) if (b.title) titles[b.title] = (titles[b.title] || 0) + 1;

  const handles = [...by.values()]
    .map((h) => ({
      handle: h.handle,
      visits: h.visits,
      visitors: h.visitors.size,
      starts: h.start.size,
      completions: h.complete.size,
      replays: h.replay.size,
      shares: h.share.size,
      saves: h.save.size,
      bestScore: h.bestScore,
      bestTitle: h.bestTitle,
      lastSeen: h.lastSeen,
    }))
    .map((h) => ({ ...h, engagement: h.completions + h.replays + h.shares * 3 + h.saves * 2 }))
    .sort((a, b) => b.engagement - a.engagement || b.bestScore - a.bestScore || a.handle.localeCompare(b.handle));

  return { totals, titles, handles, top: handles.filter((h) => h.engagement > 0).slice(0, 5) };
}

export const HANDLE_CSV_COLUMNS = [
  { key: 'handle', label: 'Instagram handle' },
  { key: 'visits', label: 'Scans / visits' },
  { key: 'visitors', label: 'Unique visitors' },
  { key: 'starts', label: 'Games started' },
  { key: 'completions', label: 'Games completed' },
  { key: 'replays', label: 'Replays' },
  { key: 'shares', label: 'Story shares' },
  { key: 'saves', label: 'Saved to phone' },
  { key: 'bestScore', label: 'Best score' },
  { key: 'bestTitle', label: 'Best title' },
  { key: 'engagement', label: 'Engagement score' },
  { key: 'lastSeen', label: 'Last active (UTC)' },
];

export const EVENT_CSV_COLUMNS = [
  { key: 'createdAt', label: 'Time (UTC)' },
  { key: 'type', label: 'Event' },
  { key: 'handle', label: 'Instagram handle' },
  { key: 'visitorId', label: 'Visitor id' },
  { key: 'gameId', label: 'Game id' },
  { key: 'score', label: 'Score' },
  { key: 'title', label: 'Title' },
  { key: 'decorations', label: 'Decorations' },
  { key: 'detail', label: 'Detail' },
];
