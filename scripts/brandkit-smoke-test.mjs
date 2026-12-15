// Brand kit smoke test — LOCAL DEVELOPMENT ONLY (DATA_DRIVER=local, EMAIL_DRIVER=log).
// Walks the whole flow: request → vendor upload + submit → changes → resubmit →
// publish → line-up → unpublish. Uses made-up test data only.
//   BASE_URL=http://localhost:3001 node scripts/brandkit-smoke-test.mjs <adminPassword>
//   rm -rf .data   to clear the test records afterwards

import zlib from 'node:zlib';
const BASE = process.env.BASE_URL || 'http://localhost:3000';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) { console.error('Refusing to run against a non-local server.'); process.exit(1); }
const [ADMIN_PW] = process.argv.slice(2);
const KEEP_LIVE = process.env.KEEP_LIVE === '1';
let pass = 0, fail = 0;
const results = [];
function check(name, cond, extra = '') {
  (cond ? pass++ : fail++);
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
}
let ipN = 0;
const freshIp = () => `10.9.${Math.floor(++ipN / 250)}.${ipN % 250}`;
async function req(path, { method = 'GET', body, cookie, form, origin } = {}) {
  const h = { 'x-forwarded-for': freshIp() };
  if (cookie) h.cookie = cookie;
  if (origin) h.origin = origin;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { h['content-type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(BASE + path, { method, headers: h, body: payload, redirect: 'manual' });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString('utf8');
  let json = null; try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, buf, headers: res.headers };
}

// Tiny valid PNG (solid colour) so uploads are real images.
function png(w, h, [r, g, b]) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function uploadForm({ ref, t, slot, data = png(40, 30, [200, 30, 60]), type = 'image/png', name = 'x.png' }) {
  const f = new FormData();
  if (ref !== undefined) f.append('ref', ref);
  if (t !== undefined) f.append('t', t);
  if (slot !== undefined) f.append('slot', slot);
  if (data) f.append('file', new Blob([data], { type }), name);
  return f;
}

// ---------- 1. Admin brand-kit APIs refuse anonymous access ----------
for (const [m, p] of [['GET', '/api/admin/brand-kits'], ['POST', '/api/admin/brand-kits'], ['PATCH', '/api/admin/brand-kits/PWC26-AAAAAA'], ['GET', '/api/admin/brand-kits/PWC26-AAAAAA/zip']]) {
  const r = await req(p, { method: m, body: m === 'GET' ? undefined : { refs: ['PWC26-AAAAAA'], action: 'publish' } });
  check(`anonymous ${m} ${p} → 401`, r.status === 401, `got ${r.status}`);
}

// ---------- 2. Login + a fresh test vendor ----------
const login = await req('/api/admin/login', { method: 'POST', body: { email: process.env.ADMIN_USER || 'admin', password: ADMIN_PW } });
const ADMIN = (login.headers.get('set-cookie') || '').split(';')[0];
check('admin login', login.status === 200);
const stamp = Date.now().toString(36).slice(-5);
const enq = await req('/api/enquiries', {
  method: 'POST',
  body: {
    brandName: `QA Kit Brand ${stamp}`, contactName: 'Test Owner', phone: '9876543210', email: `qa-kit-${stamp}@example.com`,
    instagram: 'qa.kit.brand', category: 'Home decor & fragrance', description: 'Test-only brand for brand kit QA', stallPreference: 'Standard stall', consent: true,
  },
});
const REF = enq.json?.ref;
check('test enquiry created', enq.status === 201 && /^PWC26-/.test(REF || ''), REF);

// ---------- 3. Request rules ----------
const early = await req('/api/admin/brand-kits', { method: 'POST', cookie: ADMIN, body: { refs: [REF] } });
check('not-confirmed vendor is refused', early.status === 200 && early.json?.results?.[0]?.ok === false, early.json?.results?.[0]?.reason);
check('empty request → 400', (await req('/api/admin/brand-kits', { method: 'POST', cookie: ADMIN, body: { refs: [] } })).status === 400);
check('cross-site admin POST blocked', (await req('/api/admin/brand-kits', { method: 'POST', cookie: ADMIN, origin: 'https://evil.example', body: { refs: [REF] } })).status === 403);
const conf = await req(`/api/admin/enquiries/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { status: 'Confirmed' } });
check('mark vendor Confirmed', conf.status === 200);
const sent = await req('/api/admin/brand-kits', { method: 'POST', cookie: ADMIN, body: { refs: [REF] } });
const r0 = sent.json?.results?.[0];
check('request sent to confirmed vendor', r0?.ok === true && r0?.reminder === false, JSON.stringify(r0 && { ok: r0.ok, emailed: r0.emailed }));
const again = await req('/api/admin/brand-kits', { method: 'POST', cookie: ADMIN, body: { refs: [REF] } });
check('second send counts as reminder', again.json?.results?.[0]?.reminder === true);
let list = await req('/api/admin/brand-kits', { cookie: ADMIN });
let kit = list.json?.kits?.find((k) => k.ref === REF);
check('kit listed as Requested, sent twice', kit?.status === 'Requested' && kit?.sentCount === '2', `${kit?.status} / ${kit?.sentCount}`);
check('list includes deadline label', Boolean(list.json?.deadlineLabel));
const T = new URL(kit.link).searchParams.get('t');
check('vendor link has a token', Boolean(T) && kit.link.includes(`/brand-kit/${REF}`));

// ---------- 4. Vendor page ----------
const page = await req(`/brand-kit/${REF}?t=${T}`);
check('vendor page loads with form', page.status === 200 && page.text.includes('Brand photos') && page.text.includes('noindex'));
const badPage = await req(`/brand-kit/${REF}?t=wrongtoken123`);
check('wrong token shows invalid link, no form', badPage.status === 200 && !badPage.text.includes('Brand photos'));
const otherRef = REF.slice(0, -1) + (REF.endsWith('A') ? 'B' : 'A');
check('token for one ref does not open another', !(await req(`/brand-kit/${otherRef}?t=${T}`)).text.includes('Brand photos'));

// ---------- 5. Uploads ----------
check('upload without token → 403', (await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, slot: 'photo' }) })).status === 403);
check('upload with wrong token → 403', (await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, t: 'nope', slot: 'photo' }) })).status === 403);
check('upload with bad slot → 400', (await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, t: T, slot: 'avatar' }) })).status === 400);
const txt = await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, t: T, slot: 'photo', data: Buffer.from('not an image'), type: 'text/plain', name: 'x.txt' }) });
check('non-image file rejected', txt.status === 400, txt.json?.message);
const big = await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, t: T, slot: 'photo', data: Buffer.alloc(5 * 1024 * 1024, 1), type: 'image/jpeg', name: 'big.jpg' }) });
check('image over 4 MB rejected', big.status === 413 || big.status === 400, `${big.status} ${big.json?.message}`);
const up = async (slot, colour) => (await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, t: T, slot, data: png(60, 40, colour) }) })).json?.url;
const logo = await up('logo', [250, 200, 0]);
const owner = await up('owner', [20, 90, 60]);
const photos = [];
for (const c of [[180, 20, 50], [90, 10, 30], [240, 120, 60], [30, 60, 120]]) photos.push(await up('photo', c));
check('logo, owner and 4 photos uploaded', Boolean(logo && owner && photos.every(Boolean)), logo);
const img = await req(logo);
check('uploaded image is served as PNG', img.status === 200 && img.headers.get('content-type') === 'image/png' && img.buf[1] === 0x50);
check('path traversal on file route → 404', (await req(`/api/brand-kit/file/${REF}/..%2F..%2Fpackage.json`)).status === 404);

// ---------- 6. Submit ----------
const T2 = T;
const good = {
  ref: REF, t: T2, brandName: `QA Kit Brand ${stamp}`, tagline: 'Small-batch test goods, made with care.',
  description: 'QA test brand. Hand-finished home decor made in small batches in Patna. Every piece is test data and not a real product.',
  instagram: '@qa.kit.brand', logoUrl: logo, ownerName: 'Test Owner', ownerPhotoUrl: owner, photos: photos.slice(0, 3), consent: true,
};
const emptySub = await req('/api/brand-kit/submit', { method: 'POST', body: { ref: REF, t: T2 } });
check('empty submission → 400 with field errors', emptySub.status === 400 && ['brandName', 'description', 'ownerName', 'ownerPhotoUrl', 'photos', 'consent'].every((k) => emptySub.json?.errors?.[k]), Object.keys(emptySub.json?.errors || {}).join(','));
check('submit with wrong token → 403', (await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, t: 'bad' } })).status === 403);
const two = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, photos: photos.slice(0, 2) } });
check('fewer than 3 photos rejected', two.status === 400 && two.json?.errors?.photos);
const six = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, photos: [...photos, photos[0], photos[1]] } });
check('more than 5 photos rejected', six.status === 400 && six.json?.errors?.photos);
const foreign = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, photos: [...photos.slice(0, 2), 'https://evil.example/x.jpg'] } });
check('outside image URL rejected', foreign.status === 400 && foreign.json?.errors?.photos);
const otherKit = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, ownerPhotoUrl: owner.replace(REF, 'PWC26-ZZZZZZ') } });
check('another kit’s image URL rejected', otherKit.status === 400 && otherKit.json?.errors?.ownerPhotoUrl);
const shortDesc = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, description: 'Too short.' } });
check('short description rejected', shortDesc.status === 400 && shortDesc.json?.errors?.description);
const html = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, instagram: 'not a handle!!' } });
check('bad Instagram handle rejected', html.status === 400 && html.json?.errors?.instagram);
const ok = await req('/api/brand-kit/submit', { method: 'POST', body: good });
check('valid submission accepted', ok.status === 200 && ok.json?.ok, ok.json?.message);
kit = (await req('/api/admin/brand-kits', { cookie: ADMIN })).json.kits.find((k) => k.ref === REF);
check('kit is Submitted with 3 photos', kit.status === 'Submitted' && kit.photos.length === 3 && kit.instagram === 'qa.kit.brand');
check('vendor can still edit before review (page shows thank-you + edit)', (await req(`/brand-kit/${REF}?t=${T}`)).text.includes('received your brand kit') && (await req(`/brand-kit/${REF}?t=${T}`)).text.includes('Brand photos'));
check('not on public line-up before approval', !(await req('/lineup')).text.includes(`QA Kit Brand ${stamp}`));

// ---------- 7. Review: changes → resubmit → publish ----------
check('changes without a note → 400', (await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'changes', note: '' } })).status === 400);
check('unknown action → 400', (await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'delete' } })).status === 400);
check('unpublish a non-live kit → 409', (await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'unpublish' } })).status === 409);
check('bad ref → 400', (await req('/api/admin/brand-kits/nope', { method: 'PATCH', cookie: ADMIN, body: { action: 'publish' } })).status === 400);
const ch = await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'changes', note: 'Please add one more product photo (QA test).' } });
check('request changes', ch.status === 200 && ch.json?.kit?.status === 'Changes requested');
const chPage = await req(`/brand-kit/${REF}?t=${T}`);
check('vendor page shows the review note + form', chPage.text.includes('one more product photo') && chPage.text.includes('Brand photos'));
const re = await req('/api/brand-kit/submit', { method: 'POST', body: { ...good, photos } });
check('resubmission with 4 photos', re.status === 200);
const pub = await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'publish' } });
check('approve & publish', pub.status === 200 && pub.json?.kit?.status === 'Live' && pub.json?.kit?.slug, pub.json?.kit?.slug);
const slug = pub.json?.kit?.slug;
check('publish twice → 409', (await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'publish' } })).status === 409);

// ---------- 8. Public line-up ----------
const lineup = await req('/lineup');
check('brand on /lineup', lineup.text.includes(`QA Kit Brand ${stamp}`) && lineup.text.includes(`/lineup/${slug}`));
const detail = await req(`/lineup/${slug}`);
check('brand page renders story, tagline, owner, 4 photos', detail.status === 200 && detail.text.includes('Hand-finished home decor') && detail.text.includes('Small-batch test goods') && detail.text.includes('Test Owner') && (detail.text.match(/Open photo \d of 4/g) || []).length === 4);
check('brand page links Instagram', detail.text.includes('instagram.com/qa.kit.brand'));
check('brand page has OG image of the brand', /og:image" content="[^"]*brand-kit\/file/.test(detail.text));
check('homepage shows line-up section', (await req('/')).text.includes(`QA Kit Brand ${stamp}`));
check('carnival page shows line-up section', (await req('/winter-carnival')).text.includes(`QA Kit Brand ${stamp}`));
check('sitemap lists /lineup and brand page', (await req('/sitemap.xml')).text.includes(`/lineup/${slug}`));
check('vendor page shows live state', (await req(`/brand-kit/${REF}?t=${T}`)).text.includes(`/lineup/${slug}`));
check('upload after going live → 409', (await req('/api/brand-kit/upload', { method: 'POST', form: uploadForm({ ref: REF, t: T, slot: 'photo' }) })).status === 409);
check('submit after going live → 409', (await req('/api/brand-kit/submit', { method: 'POST', body: good })).status === 409);
check('request after going live is refused', (await req('/api/admin/brand-kits', { method: 'POST', cookie: ADMIN, body: { refs: [REF] } })).json?.results?.[0]?.ok === false);
check('ZIP download explains it is live-only locally', (await req(`/api/admin/brand-kits/${REF}/zip`, { cookie: ADMIN })).status === 501);

// ---------- 9. Unpublish ----------
const un = await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'unpublish' } });
check('unpublish', un.status === 200 && un.json?.kit?.status === 'Submitted');
check('brand page gone after unpublish', (await req(`/lineup/${slug}`)).status === 404);
check('brand gone from /lineup', !(await req('/lineup')).text.includes(`QA Kit Brand ${stamp}`));
if (KEEP_LIVE) {
  const back = await req(`/api/admin/brand-kits/${REF}`, { method: 'PATCH', cookie: ADMIN, body: { action: 'publish' } });
  check('re-publish (kept live for screenshots)', back.status === 200);
}

console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed  (ref ${REF}${KEEP_LIVE ? `, live at /lineup/${slug}` : ''})`);
process.exit(fail ? 1 : 0);
