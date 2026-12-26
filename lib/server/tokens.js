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

// Signing key for the HMAC links below. (The fallback string is kept as it
// was, so links already sent keep working.)
function key() {
  return process.env.SESSION_SECRET || 'dev-only-unsubscribe-key';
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

// Poppin After Party bookings: PAP-XXXXXX.
export function afterPartyRef() {
  return `PAP-${shortCode(6)}`;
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

// After-party payment screenshots are uploaded before the booking exists, so
// they're grouped by a signed upload id (PAU-…) that the booking refers to.
export function partyUploadId() {
  return `PAU-${shortCode(10)}`;
}

export function partyUploadToken(uploadId) {
  return crypto.createHmac('sha256', key()).update(`pau:${uploadId}`).digest('base64url').slice(0, 24);
}

export function verifyPartyUploadToken(uploadId, token) {
  if (!/^PAU-[A-Z0-9]{10}$/.test(String(uploadId || '')) || !token || typeof token !== 'string') return false;
  const expected = partyUploadToken(uploadId);
  return token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
