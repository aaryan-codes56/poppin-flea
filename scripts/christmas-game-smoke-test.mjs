// Christmas game end-to-end checks — LOCAL DEVELOPMENT ONLY (it records test
// plays), so it refuses to run against anything but localhost.
// 1. npm run build:local && npm run start:local   (or npm run dev)
// 2. npm run test:game -- <adminPassword>        (env BASE_URL, ADMIN_USER)
// 3. rm -rf .data   to clear the test plays afterwards

import { scoreTree, CHRISTMAS_GAME_URL } from '../lib/christmasGame.js';

const BASE = process.env.BASE_URL || 'http://localhost:3001';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('Refusing to run against a non-local server.');
  process.exit(1);
}
const [ADMIN_PW] = process.argv.slice(2);
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
let pass = 0;
let fail = 0;
const check = (name, cond, extra = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra && !cond ? `  — ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ipN = 0;
const freshIp = () => `10.77.${Math.floor(++ipN / 250)}.${ipN % 250}`;

async function req(path, { method = 'GET', body, cookie, headers = {}, ip } = {}) {
  const h = { 'x-forwarded-for': ip || freshIp(), ...headers };
  if (cookie) h.cookie = cookie;
  if (body !== undefined) h['content-type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString('utf8');
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json, text, buf, headers: res.headers };
}
const cookieOf = (r) => (r.headers.get('set-cookie') || '').split(';')[0];

const TREE = [
  { k: 'star', x: 180, y: 54 }, { k: 'baubleRed', x: 165, y: 120 }, { k: 'baubleGold', x: 200, y: 125 },
  { k: 'baubleTeal', x: 130, y: 220 }, { k: 'lights', x: 180, y: 300 }, { k: 'gift', x: 100, y: 420 }, { k: 'bell', x: 250, y: 330 },
];

// ---------- 1. Hidden page ----------
const page = await req('/christmas-game');
check('/christmas-game opens (200)', page.status === 200, String(page.status));
check('page has noindex meta tag', /<meta name="robots" content="noindex, nofollow"/.test(page.text));
check('page sends X-Robots-Tag: noindex', (page.headers.get('x-robots-tag') || '').includes('noindex'));
check('page has no site navbar or footer', !/Book a stall/i.test(page.text) && !/aria-label="Main"/.test(page.text));
for (const path of ['/', '/winter-carnival', '/workshops', '/about', '/contact', '/sitemap.xml', '/robots.txt']) {
  const r = await req(path);
  check(`${path} does not mention the game`, r.status === 200 && !r.text.includes('christmas-game'), String(r.status));
}

// ---------- 2. Visits and the visitor cookie ----------
const IP = '10.78.1.1';
const v1 = await req('/api/christmas-game/visit', { method: 'POST', ip: IP });
const VISITOR = cookieOf(v1);
const setCookie = v1.headers.get('set-cookie') || '';
check('first visit counted and sets an HttpOnly visitor cookie', v1.status === 200 && v1.json?.counted === true && /HttpOnly/.test(setCookie) && /SameSite=Lax/.test(setCookie));
const v2 = await req('/api/christmas-game/visit', { method: 'POST', cookie: VISITOR, ip: IP });
check('refresh is not counted as a new visit', v2.status === 200 && v2.json?.counted === false);
check('forged visitor cookie is treated as a new visitor', (await req('/api/christmas-game/visit', { method: 'POST', cookie: 'pp_xmas=abc.def' })).json?.counted === true);
check('GET on a game API → 405', (await req('/api/christmas-game/visit')).status === 405);
check('cross-site POST → 403', (await req('/api/christmas-game/visit', { method: 'POST', headers: { origin: 'https://evil.example' } })).status === 403);

// ---------- 3. Start: handle required ----------
const noHandle = await req('/api/christmas-game/start', { method: 'POST', body: {}, cookie: VISITOR });
check('start without a handle → 400', noHandle.status === 400 && /Instagram handle/.test(noHandle.json?.errors?.handle || ''));
const badHandle = await req('/api/christmas-game/start', { method: 'POST', body: { handle: 'not a handle!' }, cookie: VISITOR });
check('start with an invalid handle → 400', badHandle.status === 400);
const start = await req('/api/christmas-game/start', { method: 'POST', body: { handle: '@Test.Player_1' }, cookie: VISITOR });
check('start with a handle → token', start.status === 200 && start.json?.token && start.json?.handle === 'test.player_1' && start.json?.seconds === 60);
const TOKEN = start.json?.token;

// ---------- 4. Complete: server scores, validates ----------
const early = await req('/api/christmas-game/complete', { method: 'POST', body: { token: TOKEN, decorations: TREE }, cookie: VISITOR });
check('finishing instantly is rejected', early.status === 400 && /too quick/.test(early.json?.message || ''));
check('forged game token is rejected', (await req('/api/christmas-game/complete', { method: 'POST', body: { token: 'x.y', decorations: TREE }, cookie: VISITOR })).status === 400);
await sleep(3300);
const other = await req('/api/christmas-game/visit', { method: 'POST' });
check("another visitor can't finish this game", (await req('/api/christmas-game/complete', { method: 'POST', body: { token: TOKEN, decorations: TREE }, cookie: cookieOf(other) })).status === 403);
check('malformed decorations are rejected', (await req('/api/christmas-game/complete', { method: 'POST', body: { token: TOKEN, decorations: [{ k: 'rocket', x: 1, y: 1 }] }, cookie: VISITOR })).status === 400);
const done = await req('/api/christmas-game/complete', { method: 'POST', body: { token: TOKEN, decorations: TREE, score: 99999 }, cookie: VISITOR });
const expected = scoreTree(TREE);
check('score is computed by the server (sent score ignored)', done.status === 200 && done.json?.score === expected.total && done.json?.title === expected.title, JSON.stringify(done.json));
check('result includes handle and a result token', done.json?.handle === 'test.player_1' && Boolean(done.json?.resultToken));
const again = await req('/api/christmas-game/complete', { method: 'POST', body: { token: TOKEN, decorations: TREE }, cookie: VISITOR });
check('finishing the same game twice returns the same score', again.status === 200 && again.json?.score === expected.total);
const RESULT = done.json?.resultToken;

// ---------- 5. Share / save ----------
const share = await req('/api/christmas-game/share', { method: 'POST', body: { token: RESULT, type: 'share', method: 'share-sheet' } });
check('share recorded', share.status === 200 && share.json?.counted === true);
check('second share of the same game not counted', (await req('/api/christmas-game/share', { method: 'POST', body: { token: RESULT, type: 'share', method: 'download' } })).json?.counted === false);
check('save recorded', (await req('/api/christmas-game/share', { method: 'POST', body: { token: RESULT, type: 'save', method: 'download' } })).json?.counted === true);
check('unknown share type → 400', (await req('/api/christmas-game/share', { method: 'POST', body: { token: RESULT, type: 'like', method: 'download' } })).status === 400);
check('share with a game token (not a result) → 400', (await req('/api/christmas-game/share', { method: 'POST', body: { token: TOKEN, type: 'share', method: 'download' } })).status === 400);

// ---------- 6. Replay ----------
const replay = await req('/api/christmas-game/start', { method: 'POST', body: { handle: 'test.player_1', previous: RESULT }, cookie: VISITOR });
check('play again starts a new game', replay.status === 200 && replay.json?.gameId && replay.json.gameId !== start.json?.gameId);

// ---------- 7. Rate limiting ----------
let limited = false;
for (let i = 0; i < 130 && !limited; i++) {
  const r = await req('/api/christmas-game/visit', { method: 'POST', ip: '10.79.9.9' });
  if (r.status === 429) limited = true;
}
check('visits are rate-limited per network', limited);

// ---------- 8. Admin ----------
for (const p of ['/api/admin/christmas-game', '/api/admin/christmas-game?format=csv', '/api/admin/christmas-game/qr?format=png', '/api/admin/christmas-game/qr?format=svg']) {
  check(`anonymous GET ${p} → 401`, (await req(p)).status === 401);
}
if (!ADMIN_PW) {
  console.log('SKIP  admin checks (pass the admin password as an argument)');
} else {
  const login = await req('/api/admin/login', { method: 'POST', body: { email: ADMIN_USER, password: ADMIN_PW } });
  const ADMIN = cookieOf(login);
  check('admin login', login.status === 200 && ADMIN.startsWith('poppin_admin='));
  const stats = await req('/api/admin/christmas-game', { cookie: ADMIN });
  const t = stats.json?.totals || {};
  check('admin stats load', stats.status === 200 && stats.json?.url === CHRISTMAS_GAME_URL);
  check('stats: games started 2, completed 1, shared 1, saved 1, replays 1',
    t.starts === 2 && t.completions === 1 && t.shares === 1 && t.saves === 1 && t.replays === 1, JSON.stringify(t));
  const row = (stats.json?.handles || []).find((h) => h.handle === 'test.player_1');
  check("stats: the player's refresh was not counted (1 visit, 1 visitor)", row && row.visits === 1 && row.visitors === 1, JSON.stringify(row));
  check('stats: every visit came from a distinct visitor here', t.visits === t.uniqueVisitors, JSON.stringify(t));
  check('per-handle row', row && row.starts === 2 && row.completions === 1 && row.shares === 1 && row.bestScore === expected.total, JSON.stringify(row));
  const csv = await req('/api/admin/christmas-game?format=csv', { cookie: ADMIN });
  check('CSV by handle', csv.status === 200 && /text\/csv/.test(csv.headers.get('content-type')) && csv.text.includes('@test.player_1'));
  const evCsv = await req('/api/admin/christmas-game?format=csv&kind=events', { cookie: ADMIN });
  check('CSV of events', evCsv.status === 200 && evCsv.text.includes('complete') && evCsv.text.includes('share'));
  const png = await req('/api/admin/christmas-game/qr?format=png&download=1', { cookie: ADMIN });
  check('QR PNG download', png.status === 200 && png.headers.get('content-type') === 'image/png' && png.buf.subarray(1, 4).toString() === 'PNG' && /attachment/.test(png.headers.get('content-disposition') || ''));
  check('QR encodes the live game URL', png.headers.get('x-qr-content') === 'https://www.poppinflea.in/christmas-game');
  const svg = await req('/api/admin/christmas-game/qr?format=svg', { cookie: ADMIN });
  check('QR SVG', svg.status === 200 && /image\/svg\+xml/.test(svg.headers.get('content-type')) && svg.text.includes('<svg'));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
