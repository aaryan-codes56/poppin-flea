// Records "Save to phone" and "Share to Instagram Story" for a scored game.
// Each counts once per game.
import { guard, recordEvent } from '@/lib/server/christmasGame';
import { verifyToken, firstTime } from '@/lib/server/christmasGameSession';
import { body, oneOf } from '@/lib/server/validate';

export default async function handler(req, res) {
  if (!guard(req, res, { name: 'share', perMinute: 60 })) return;
  const input = body(req);
  const result = verifyToken('result', input.token);
  if (!result) return res.status(400).json({ message: 'Invalid or expired result.' });
  const type = oneOf(input.type, ['share', 'save']);
  const method = oneOf(input.method, ['share-sheet', 'download']);
  if (!type || !method) return res.status(400).json({ message: 'Unknown action.' });

  const counted = firstTime(`${type}:${result.g}`);
  if (counted) {
    await recordEvent(type, {
      visitorId: result.v, handle: result.h, gameId: result.g, score: result.sc, title: result.ti, detail: method,
    });
  }
  return res.status(200).json({ ok: true, counted });
}
