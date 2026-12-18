// A page open of /christmas-game (a QR scan or a direct visit). Sets the signed
// visitor cookie; refreshes within 30 minutes are not counted again.
import { guard, recordEvent } from '@/lib/server/christmasGame';
import { readVisitor, classifyVisit, visitorCookie } from '@/lib/server/christmasGameSession';

export default async function handler(req, res) {
  if (!guard(req, res, { name: 'visit', perMinute: 120 })) return;
  const now = Date.now();
  const visit = classifyVisit(readVisitor(req, now), now);
  res.setHeader('Set-Cookie', visitorCookie(visit.id, now));
  if (visit.countVisit) {
    await recordEvent('visit', { visitorId: visit.id, detail: visit.newVisitor ? 'new visitor' : 'returning' });
  }
  return res.status(200).json({ ok: true, counted: visit.countVisit });
}
