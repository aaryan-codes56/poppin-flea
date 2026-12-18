// Shared plumbing for the public Christmas game APIs: request checks and the
// event log. Logging is best-effort: if the spreadsheet is slow or full of
// requests, the game still works and only that event is missing from stats.

import { store } from './store';
import { rateLimit, clientIp } from './rateLimit';
import { randomId, sessionReady } from './christmasGameSession';

const COLLECTION = 'christmasGameEvents';

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

// POST only, same-site only, rate-limited per network. Returns false (and has
// already replied) when the request should stop here.
export function guard(req, res, { name, perMinute }) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ message: 'Method not allowed' });
    return false;
  }
  if (!sameOrigin(req)) {
    res.status(403).json({ message: 'Cross-site request blocked' });
    return false;
  }
  if (!rateLimit(`xmas-${name}:${clientIp(req)}`, perMinute, 60_000)) {
    res.status(429).json({ message: 'Too many tries. Give it a minute and try again.' });
    return false;
  }
  if (!sessionReady()) {
    res.status(503).json({ message: 'The game is not set up yet.' });
    return false;
  }
  return true;
}

// Per-visitor limit on top of the per-network one (mobile networks share IPs).
export function visitorLimited(res, visitorId, name, perMinute) {
  if (rateLimit(`xmas-${name}-v:${visitorId}`, perMinute, 60_000)) return false;
  res.status(429).json({ message: 'Too many tries. Give it a minute and try again.' });
  return true;
}

export async function recordEvent(type, data = {}) {
  const doc = {
    id: randomId('E', 14),
    createdAt: new Date().toISOString(),
    type,
    handle: data.handle || '',
    visitorId: data.visitorId || '',
    gameId: data.gameId || '',
    score: data.score ?? '',
    title: data.title || '',
    decorations: data.decorations ?? '',
    detail: data.detail || '',
  };
  try {
    await store.insert(COLLECTION, doc);
    return true;
  } catch (e) {
    console.error(`christmas game: could not record ${type}:`, e.message);
    return false;
  }
}

export function listEvents() {
  return store.list(COLLECTION);
}
