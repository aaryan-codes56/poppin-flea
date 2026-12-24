import crypto from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I

export function shortCode(len = 6) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export function enquiryRef() {
  return `PWC26-${shortCode(6)}`;
}

// Unsubscribe links are HMAC-signed so they can't be forged for other emails.
function key() {
  return process.env.SESSION_SECRET || 'dev-only-unsubscribe-key';
}

export function unsubscribeToken(email) {
  return crypto.createHmac('sha256', key()).update(`unsub:${email.toLowerCase()}`).digest('base64url').slice(0, 32);
}

export function verifyUnsubscribeToken(email, token) {
  if (!email || !token) return false;
  const expected = unsubscribeToken(email);
  return token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

// Private brand-kit links: /brand-kit/<ref>?t=<token>. HMAC-signed, so a link
// only works for the vendor it was sent to.
export function brandKitToken(ref) {
  return crypto.createHmac('sha256', key()).update(`kit:${ref}`).digest('base64url').slice(0, 24);
}

export function verifyBrandKitToken(ref, token) {
  if (!ref || !token || typeof token !== 'string') return false;
  const expected = brandKitToken(ref);
  return token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

// Workshop registrations: PWS-XXXXXX references, and signed upload ids so
// vision-board pictures can only be added by the person who started them.
export function workshopRef() {
  return `PWS-${shortCode(6)}`;
}

// On-spot workshop registrations at the carnival desk: PWO-XXXXXX.
export function onSpotRef() {
  return `PWO-${shortCode(6)}`;
}

export function workshopUploadId() {
  return `WSU-${shortCode(10)}`;
}

export function workshopUploadToken(uploadId) {
  return crypto.createHmac('sha256', key()).update(`wsu:${uploadId}`).digest('base64url').slice(0, 24);
}

export function verifyWorkshopUploadToken(uploadId, token) {
  if (!/^WSU-[A-Z0-9]{10}$/.test(String(uploadId || '')) || !token || typeof token !== 'string') return false;
  const expected = workshopUploadToken(uploadId);
  return token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
