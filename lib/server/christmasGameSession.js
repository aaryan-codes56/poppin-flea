// Christmas game sessions. Everything a browser holds is HMAC-signed with
// SESSION_SECRET, so it can't be forged or edited:
// - a visitor cookie (HttpOnly) that tells repeat visits and refreshes apart
//   from new visitors; it holds a random id, nothing personal;
// - a game token, issued when a game starts, needed to finish it;
// - a result token, issued when a game is scored, needed to record a share.
// Only node's crypto is imported, so the unit tests can load this file directly.

import crypto from 'node:crypto';

export const VISITOR_COOKIE = 'pp_xmas';
export const VISIT_WINDOW_MS = 30 * 60 * 1000; // refreshes within 30 min are the same visit
const VISITOR_DAYS = 60;
export const GAME_TOKEN_MS = 15 * 60 * 1000;
export const RESULT_TOKEN_MS = 48 * 3600 * 1000;
// A finished game must have lasted at least this long, and arrive within the
// 60-second round plus time for a slow connection.
export const MIN_GAME_MS = 3000;
export const MAX_GAME_MS = 60_000 + 90_000;

function secret() {
  const s = process.env.SESSION_SECRET || '';
  if (s.length >= 32) return s;
  if (process.env.NODE_ENV === 'production') return null;
  return 'dev-only-christmas-game-key-not-for-production';
}

export function sessionReady() {
  return Boolean(secret());
}

const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomId(prefix, len = 12) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += B32[bytes[i] % B32.length];
  return `${prefix}${out}`;
}

const ID_RE = { visitor: /^V[A-Z2-9]{12}$/, game: /^G[A-Z2-9]{12}$/ };
export const isVisitorId = (v) => typeof v === 'string' && ID_RE.visitor.test(v);
export const isGameId = (v) => typeof v === 'string' && ID_RE.game.test(v);

function mac(purpose, payload) {
  return crypto.createHmac('sha256', secret()).update(`xmas:${purpose}:${payload}`).digest('base64url');
}

export function signToken(purpose, data) {
  if (!secret()) throw new Error('SESSION_SECRET is not set');
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${payload}.${mac(purpose, payload)}`;
}

// Returns the data, or null if the token is malformed, forged, for another
// purpose or expired.
export function verifyToken(purpose, token, now = Date.now()) {
  if (!secret() || typeof token !== 'string' || token.length > 1000) return null;
  const [payload, sig, extra] = token.split('.');
  if (!payload || !sig || extra !== undefined) return null;
  const expected = mac(purpose, payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || typeof data.exp !== 'number' || data.exp < now) return null;
    return data;
  } catch {
    return null;
  }
}

// ---------- Visitor cookie ----------
function readCookie(req, name) {
  const header = req.headers?.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export function readVisitor(req, now = Date.now()) {
  const data = verifyToken('visitor', readCookie(req, VISITOR_COOKIE), now);
  return data && isVisitorId(data.v) ? { id: data.v, lastSeen: Number(data.s) || 0 } : null;
}

export function visitorCookie(id, now = Date.now()) {
  const maxAge = VISITOR_DAYS * 86400;
  const token = signToken('visitor', { v: id, s: now, exp: now + maxAge * 1000 });
  const parts = [`${VISITOR_COOKIE}=${token}`, 'Path=/api/christmas-game', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

// Decide what a page open means: a brand-new visitor, a new visit by someone
// seen before, or a refresh / return within the visit window (not counted).
export function classifyVisit(visitor, now = Date.now()) {
  if (!visitor) return { id: randomId('V'), newVisitor: true, countVisit: true };
  return { id: visitor.id, newVisitor: false, countVisit: now - visitor.lastSeen > VISIT_WINDOW_MS };
}

// ---------- Game and result tokens ----------
export function gameToken({ gameId, visitorId, handle, startedAt }) {
  return signToken('game', { g: gameId, v: visitorId, h: handle, t: startedAt, exp: startedAt + GAME_TOKEN_MS });
}

export function resultToken({ gameId, visitorId, handle, score, title }, now = Date.now()) {
  return signToken('result', { g: gameId, v: visitorId, h: handle, sc: score, ti: title, exp: now + RESULT_TOKEN_MS });
}

// Checks a game token is being finished in time. Returns an error message or ''.
export function finishWindowError(game, now = Date.now()) {
  const elapsed = now - game.t;
  if (elapsed < MIN_GAME_MS) return 'That was a bit too quick. Decorate your tree first!';
  if (elapsed > MAX_GAME_MS) return 'This round has ended. Start a new game to play again.';
  return '';
}

// ---------- Duplicate guard ----------
// Remembers recent one-off events (a game finished, a tree shared) so the same
// one isn't written twice. Per server instance; the admin stats also count
// each game once, so duplicates that slip through never inflate the numbers.
const seen = new Map();
export function firstTime(key, ttlMs = 6 * 3600 * 1000, now = Date.now()) {
  const until = seen.get(key);
  if (until && until > now) return false;
  seen.set(key, now + ttlMs);
  if (seen.size > 20000) {
    for (const [k, v] of seen) if (v < now) seen.delete(k);
  }
  return true;
}
