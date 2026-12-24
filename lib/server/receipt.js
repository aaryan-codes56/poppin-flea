// Poppin × Brew & Brush receipt (PDF) for an on-spot workshop registration.
// Used for the email attachment and the admin "Download receipt" button.
// Standard PDF fonts can't draw ₹, so amounts are written as "Rs.".
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { CONTACT, SITE } from '../config/site';
import { WINTER_CARNIVAL as E } from '../config/event';
import { ONSPOT_STATUS } from '../config/workshops';

const C = {
  wine: rgb(0x4a / 255, 0x0d / 255, 0x1a / 255),
  burgundy: rgb(0x7a / 255, 0x1f / 255, 0x2e / 255),
  cream: rgb(0xf6 / 255, 0xef / 255, 0xe3 / 255),
  paper: rgb(0xff / 255, 0xfa / 255, 0xf2 / 255),
  gold: rgb(0xc9 / 255, 0xa2 / 255, 0x4a / 255),
  ink: rgb(0x2a / 255, 0x1a / 255, 0x1d / 255),
  muted: rgb(0x7a / 255, 0x65 / 255, 0x60 / 255),
  line: rgb(0xea / 255, 0xd9 / 255, 0xc0 / 255),
  green: rgb(0x1f / 255, 0x6b / 255, 0x3a / 255),
  red: rgb(0xb0 / 255, 0x2a / 255, 0x2a / 255),
};

// Characters the standard (WinAnsi) fonts can draw; anything else becomes "?".
const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
function safe(v) {
  return String(v ?? '')
    .replace(/₹\s?/g, 'Rs. ')
    .replace(/[\r\n\t]+/g, ' ')
    .split('')
    .map((ch) => {
      const c = ch.charCodeAt(0);
      return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_EXTRA.includes(ch) ? ch : '?';
    })
    .join('');
}

function wrap(text, font, size, width) {
  const words = safe(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width) line = next;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export function originOf(req) {
  const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '');
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE.url;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const proto = String(req.headers['x-forwarded-proto'] || (local ? 'http' : 'https')).split(',')[0];
  return `${proto}://${host}`;
}

const logoCache = new Map();
async function logoBytes(origin, path) {
  const url = `${origin}${path}`;
  if (logoCache.has(url)) return logoCache.get(url);
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(String(res.status));
    const bytes = new Uint8Array(await res.arrayBuffer());
    logoCache.set(url, bytes);
    return bytes;
  } catch {
    return null;
  }
}

export function receiptFilename(reg) {
  return `Poppin-x-Brew-Brush-receipt-${reg.ref}.pdf`;
}

const istTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

export async function onSpotReceiptPdf(reg, { origin = SITE.url } = {}) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Receipt ${reg.ref} · Poppin × Brew & Brush`);
  doc.setAuthor('Poppin');
  const W = 420;
  const H = 595;
  const page = doc.addPage([W, H]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const M = 28;
  const text = (t, x, y, { size = 10, f = font, color = C.ink } = {}) => page.drawText(safe(t), { x, y, size, font: f, color });
  const right = (t, xr, y, opts = {}) => text(t, xr - (opts.f || font).widthOfTextAtSize(safe(t), opts.size || 10), y, opts);

  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.paper });

  // Header band with both logos.
  const bandH = 92;
  page.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: C.wine });
  const [poppin, bb] = await Promise.all([logoBytes(origin, '/brand/poppin-logo.png'), logoBytes(origin, '/workshops/brew-brush-logo-cream.png')]);
  const midY = H - bandH / 2;
  let drewLogos = false;
  if (poppin && bb) {
    try {
      const p = await doc.embedPng(poppin);
      const b = await doc.embedPng(bb);
      const ph = 44;
      const pw = (p.width / p.height) * ph;
      const bw = 150;
      const bh = (b.height / b.width) * bw;
      const gap = 16;
      const xW = bold.widthOfTextAtSize('×', 16);
      const total = pw + gap + xW + gap + bw;
      let x = (W - total) / 2;
      page.drawImage(p, { x, y: midY - ph / 2, width: pw, height: ph });
      x += pw + gap;
      text('×', x, midY - 6, { size: 16, f: bold, color: C.cream });
      x += xW + gap;
      page.drawImage(b, { x, y: midY - bh / 2, width: bw, height: bh });
      drewLogos = true;
    } catch {
      drewLogos = false;
    }
  }
  if (!drewLogos) {
    const t = 'POPPIN × BREW & BRUSH';
    text(t, (W - bold.widthOfTextAtSize(t, 18)) / 2, midY - 6, { size: 18, f: bold, color: rgb(0xf4 / 255, 0xd9 / 255, 0x2f / 255) });
  }

  // Title row.
  let y = H - bandH - 38;
  text('RECEIPT', M, y, { size: 20, f: bold, color: C.wine });
  right(reg.ref, W - M, y + 4, { size: 12, f: bold, color: C.wine });
  right('Receipt no.', W - M, y + 18, { size: 7.5, color: C.muted });
  y -= 16;
  text(`On-spot workshop · ${E.fullName}`, M, y, { size: 9, color: C.muted });
  y -= 13;
  text(`${istTime(reg.createdAt)} · ${E.venue.name}, ${E.venue.area}`, M, y, { size: 9, color: C.muted });

  // Details.
  y -= 20;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: C.line });
  const labelW = 98;
  const valueW = W - M * 2 - labelW;
  const rows = [
    ['Activity', reg.event],
    ['Name', reg.name],
    ['Phone', reg.phone ? `+91 ${reg.phone}` : ''],
    ['Email', reg.email],
    ['Attendees', reg.attendees],
    ['Paid by', reg.paymentMethod],
    ...(reg.paymentMethod === 'UPI' ? [['UPI transaction ID', reg.utr]] : []),
  ];
  y -= 18;
  for (const [k, v] of rows) {
    if (!v) continue;
    const lines = wrap(v, k === 'Activity' ? bold : font, 10, valueW).slice(0, 4);
    text(k, M, y, { size: 9, color: C.muted });
    lines.forEach((l, i) => text(l, M + labelW, y - i * 13, { size: 10, f: k === 'Activity' ? bold : font }));
    y -= lines.length * 13 + 7;
  }

  // Amount table.
  y -= 4;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: C.line });
  y -= 18;
  text('Item', M, y, { size: 8, f: bold, color: C.muted });
  right('Qty', W - M - 150, y, { size: 8, f: bold, color: C.muted });
  right('Per person', W - M - 80, y, { size: 8, f: bold, color: C.muted });
  right('Amount', W - M, y, { size: 8, f: bold, color: C.muted });
  y -= 16;
  text(reg.event, M, y, { size: 10 });
  right(String(reg.seats), W - M - 150, y, { size: 10 });
  right(`Rs. ${reg.pricePerPerson}`, W - M - 80, y, { size: 10 });
  right(`Rs. ${reg.amount}`, W - M, y, { size: 10 });

  // Total box.
  y -= 18;
  const boxH = 46;
  page.drawRectangle({ x: M, y: y - boxH, width: W - M * 2, height: boxH, color: C.cream, borderColor: C.gold, borderWidth: 1 });
  const cancelled = reg.status === ONSPOT_STATUS.cancelled;
  text(cancelled ? 'AMOUNT (CANCELLED)' : 'AMOUNT PAID', M + 14, y - 19, { size: 8, f: bold, color: C.muted });
  text(`${reg.seats} × Rs. ${reg.pricePerPerson} · ${reg.paymentMethod}`, M + 14, y - 33, { size: 9, color: C.muted });
  right(`Rs. ${reg.amount}`, W - M - 14, y - 31, { size: 20, f: bold, color: C.wine });
  y -= boxH;

  // Paid / cancelled stamp.
  y -= 30;
  const stamp = cancelled ? 'CANCELLED' : 'PAID';
  const stampColor = cancelled ? C.red : C.green;
  const sw = bold.widthOfTextAtSize(stamp, 14) + 24;
  page.drawRectangle({ x: M, y: y - 6, width: sw, height: 26, borderColor: stampColor, borderWidth: 1.5 });
  text(stamp, M + 12, y + 2, { size: 14, f: bold, color: stampColor });
  text(cancelled ? 'This entry was cancelled by the Poppin team.' : 'Paid at the workshop desk. Thank you!', M + sw + 12, y + 3, { size: 9, color: C.muted });

  // Footer.
  page.drawLine({ start: { x: M, y: 58 }, end: { x: W - M, y: 58 }, thickness: 1, color: C.line });
  const f1 = `Poppin × Brew & Brush · ${E.fullName}`;
  const f2 = `Call / WhatsApp ${CONTACT.phoneDisplay} · ${CONTACT.instagramHandle} · ${SITE.url.replace(/^https?:\/\//, '')}`;
  text(f1, (W - bold.widthOfTextAtSize(safe(f1), 8.5)) / 2, 42, { size: 8.5, f: bold, color: C.burgundy });
  text(f2, (W - font.widthOfTextAtSize(safe(f2), 8)) / 2, 29, { size: 8, color: C.muted });

  return doc.save();
}
