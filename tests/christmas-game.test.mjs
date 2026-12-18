// Unit tests for the Christmas game: scoring and validation, session tokens and
// cookies, and the analytics counting. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHRISTMAS_GAME_URL, MAX_DECORATIONS, MAX_SCORE, sanitizeDecorations, scoreTree, titleFor, TREE, GROUND_Y,
} from '../lib/christmasGame.js';
import {
  signToken, verifyToken, gameToken, resultToken, readVisitor, visitorCookie, classifyVisit, finishWindowError,
  firstTime, randomId, isVisitorId, isGameId, VISIT_WINDOW_MS, VISITOR_COOKIE,
} from '../lib/server/christmasGameSession.js';
import { summarise } from '../lib/server/christmasGameStats.js';
import { normaliseInstagram } from '../lib/server/validate.js';

const FULL_TREE = [
  { k: 'star', x: 180, y: 54 },
  { k: 'baubleRed', x: 165, y: 120 }, { k: 'baubleGold', x: 200, y: 125 },
  { k: 'baubleTeal', x: 130, y: 220 }, { k: 'baubleYellow', x: 230, y: 230 },
  { k: 'lights', x: 0, y: 300 }, { k: 'ribbon', x: 0, y: 180 },
  { k: 'candy', x: 100, y: 330 }, { k: 'bell', x: 260, y: 330 }, { k: 'bow', x: 180, y: 260 }, { k: 'snowflake', x: 150, y: 300 },
  { k: 'gift', x: 100, y: 420 }, { k: 'gift', x: 200, y: 430 }, { k: 'gift', x: 280, y: 425 },
];

// ---------- Game access ----------
test('the QR target is the live game address, never localhost', () => {
  assert.equal(CHRISTMAS_GAME_URL, 'https://www.poppinflea.in/christmas-game');
});

test('Instagram handle is required and validated', () => {
  assert.equal(normaliseInstagram(''), '');
  assert.equal(normaliseInstagram('@Poppin.Flea'), 'poppin.flea');
  assert.equal(normaliseInstagram('https://www.instagram.com/poppinflea/'), 'poppinflea');
  assert.equal(normaliseInstagram('not a handle!'), null);
  assert.equal(normaliseInstagram('x'.repeat(31)), null);
});

// ---------- Scoring and validation ----------
test('an empty tree scores 0 and is a Christmas Rookie', () => {
  const r = scoreTree([]);
  assert.equal(r.total, 0);
  assert.equal(r.title, 'Christmas Rookie');
});

test('a varied, well-spread tree with star and gifts is a Poppin Superstar', () => {
  const r = scoreTree(sanitizeDecorations(FULL_TREE));
  assert.ok(r.total >= 850, `score ${r.total}`);
  assert.equal(r.title, 'Poppin Superstar');
  assert.equal(r.stats.starOnTop, true);
  assert.equal(r.stats.giftsUnder, 3);
  assert.ok(r.total <= MAX_SCORE);
});

test('spamming one ornament cannot win', () => {
  const spam = Array.from({ length: MAX_DECORATIONS }, (_, i) => ({ k: 'baubleRed', x: 120 + (i % 10) * 12, y: 120 + Math.floor(i / 10) * 40 }));
  const r = scoreTree(sanitizeDecorations(spam));
  assert.ok(r.total < 350, `score ${r.total}`);
});

test('titles follow the score thresholds', () => {
  assert.equal(titleFor(0).title, 'Christmas Rookie');
  assert.equal(titleFor(349).title, 'Christmas Rookie');
  assert.equal(titleFor(350).title, 'Festive Artist');
  assert.equal(titleFor(600).title, 'Ornament Master');
  assert.equal(titleFor(850).title, 'Poppin Superstar');
});

test('a star counts as "on top" only near the tip, gifts only under the tree', () => {
  assert.equal(scoreTree([{ k: 'star', x: 180, y: 300 }]).stats.starOnTop, false);
  assert.equal(scoreTree([{ k: 'star', x: TREE.apexX + 10, y: TREE.apexY + 10 }]).stats.starOnTop, true);
  assert.equal(scoreTree([{ k: 'gift', x: 180, y: 200 }]).stats.giftsUnder, 0);
  assert.equal(scoreTree([{ k: 'gift', x: 180, y: GROUND_Y + 10 }]).stats.giftsUnder, 1);
});

test('decorations from the browser are validated', () => {
  assert.equal(sanitizeDecorations('nope'), null);
  assert.equal(sanitizeDecorations([{ k: 'rocket', x: 10, y: 10 }]), null);
  assert.equal(sanitizeDecorations([{ k: 'bell', x: -5, y: 10 }]), null);
  assert.equal(sanitizeDecorations([{ k: 'bell', x: 10, y: 9999 }]), null);
  assert.equal(sanitizeDecorations([{ k: 'bell', x: 'a', y: 10 }]), null);
  assert.equal(sanitizeDecorations(Array.from({ length: MAX_DECORATIONS + 1 }, () => ({ k: 'bell', x: 1, y: 1 }))), null);
  assert.equal(sanitizeDecorations(Array.from({ length: 7 }, () => ({ k: 'lights', x: 1, y: 200 }))), null);
  assert.deepEqual(sanitizeDecorations([{ k: 'lights', x: 3, y: 200.123, extra: 'x' }]), [{ k: 'lights', x: 180, y: 200.1 }]);
});

// ---------- Session handling ----------
test('signed tokens round-trip and reject tampering, wrong purpose and expiry', () => {
  const now = Date.now();
  const t = signToken('game', { g: 'GABC', exp: now + 1000 });
  assert.equal(verifyToken('game', t, now).g, 'GABC');
  assert.equal(verifyToken('result', t, now), null, 'wrong purpose');
  assert.equal(verifyToken('game', t, now + 2000), null, 'expired');
  const [payload, sig] = t.split('.');
  const forged = Buffer.from(JSON.stringify({ g: 'GHACK', exp: now + 1000 })).toString('base64url');
  assert.equal(verifyToken('game', `${forged}.${sig}`, now), null, 'edited payload');
  assert.equal(verifyToken('game', `${payload}.${sig.slice(0, -2)}xx`, now), null, 'edited signature');
  assert.equal(verifyToken('game', 'garbage', now), null);
  assert.equal(verifyToken('game', undefined, now), null);
});

test('game and result tokens carry the game, visitor and handle', () => {
  const now = Date.now();
  const g = verifyToken('game', gameToken({ gameId: 'G1', visitorId: 'V1', handle: 'riya', startedAt: now }), now);
  assert.deepEqual([g.g, g.v, g.h, g.t], ['G1', 'V1', 'riya', now]);
  const r = verifyToken('result', resultToken({ gameId: 'G1', visitorId: 'V1', handle: 'riya', score: 500, title: 'Festive Artist' }, now), now);
  assert.deepEqual([r.g, r.sc, r.ti], ['G1', 500, 'Festive Artist']);
});

test('visitor cookie is HttpOnly, signed and read back', () => {
  const id = randomId('V');
  assert.ok(isVisitorId(id));
  assert.ok(isGameId(randomId('G')));
  const now = Date.now();
  const cookie = visitorCookie(id, now);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\/api\/christmas-game/);
  const value = cookie.split(';')[0];
  const req = { headers: { cookie: `other=1; ${value}` } };
  assert.deepEqual(readVisitor(req, now), { id, lastSeen: now });
  const tampered = { headers: { cookie: `${VISITOR_COOKIE}=${value.split('=')[1].replace(/.$/, 'A')}x` } };
  assert.equal(readVisitor(tampered, now), null);
});

test('refreshes within 30 minutes are not counted as new visits or visitors', () => {
  const now = Date.now();
  assert.deepEqual(Object.keys(classifyVisit(null, now)).sort(), ['countVisit', 'id', 'newVisitor']);
  assert.equal(classifyVisit(null, now).newVisitor, true);
  const v = { id: 'VAAAAAAAAAAAA', lastSeen: now - 60_000 };
  assert.deepEqual(classifyVisit(v, now), { id: v.id, newVisitor: false, countVisit: false });
  assert.equal(classifyVisit({ ...v, lastSeen: now - VISIT_WINDOW_MS - 1 }, now).countVisit, true);
});

test('a round must last a few seconds and finish in time', () => {
  const now = Date.now();
  assert.match(finishWindowError({ t: now - 1000 }, now), /too quick/);
  assert.equal(finishWindowError({ t: now - 30_000 }, now), '');
  assert.match(finishWindowError({ t: now - 10 * 60_000 }, now), /ended/);
});

test('one-off events are only recorded once', () => {
  const key = `complete:${randomId('G')}`;
  assert.equal(firstTime(key), true);
  assert.equal(firstTime(key), false);
});

// ---------- Analytics ----------
test('stats count each game once and credit visits to the handle used later', () => {
  const ev = (type, extra) => ({ type, createdAt: `2026-12-20T10:00:0${extra.n || 0}.000Z`, ...extra });
  const rows = [
    ev('visit', { n: 0, visitorId: 'V1' }),
    ev('visit', { n: 1, visitorId: 'V2' }),
    ev('visit', { n: 1, visitorId: 'V3' }),
    ev('start', { n: 2, visitorId: 'V1', handle: 'riya', gameId: 'G1' }),
    ev('complete', { n: 3, visitorId: 'V1', handle: 'riya', gameId: 'G1', score: '640', title: 'Ornament Master' }),
    ev('complete', { n: 3, visitorId: 'V1', handle: 'riya', gameId: 'G1', score: '640', title: 'Ornament Master' }), // duplicate
    ev('share', { n: 4, visitorId: 'V1', handle: 'riya', gameId: 'G1' }),
    ev('share', { n: 4, visitorId: 'V1', handle: 'riya', gameId: 'G1' }), // duplicate
    ev('start', { n: 5, visitorId: 'V1', handle: 'riya', gameId: 'G2' }),
    ev('replay', { n: 5, visitorId: 'V1', handle: 'riya', gameId: 'G2' }),
    ev('complete', { n: 6, visitorId: 'V1', handle: 'riya', gameId: 'G2', score: '880', title: 'Poppin Superstar' }),
    ev('start', { n: 7, visitorId: 'V2', handle: 'aman', gameId: 'G3' }),
    ev('save', { n: 8, visitorId: 'V2', handle: 'aman', gameId: 'G3' }),
    { type: 'bogus', createdAt: 'x' },
  ];
  const { totals, handles, top, titles } = summarise(rows);
  assert.equal(totals.visits, 3);
  assert.equal(totals.uniqueVisitors, 3);
  assert.equal(totals.visitsWithoutHandle, 1); // V3 never entered a handle
  assert.equal(totals.starts, 3);
  assert.equal(totals.completions, 2);
  assert.equal(totals.replays, 1);
  assert.equal(totals.shares, 1);
  assert.equal(totals.saves, 1);
  assert.equal(totals.completionRate, 67);
  assert.equal(totals.topScore, 880);
  assert.deepEqual(titles, { 'Ornament Master': 1, 'Poppin Superstar': 1 });
  const riya = handles.find((h) => h.handle === 'riya');
  assert.deepEqual(
    [riya.visits, riya.visitors, riya.starts, riya.completions, riya.replays, riya.shares, riya.bestScore, riya.bestTitle],
    [1, 1, 2, 2, 1, 1, 880, 'Poppin Superstar']
  );
  assert.equal(top[0].handle, 'riya');
  assert.equal(summarise([]).totals.visits, 0);
});
