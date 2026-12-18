// Start a 60-second round. Needs an Instagram handle (self-reported, not
// verified). Returns a signed game token that is needed to finish the round.
import { guard, recordEvent, visitorLimited } from '@/lib/server/christmasGame';
import {
  readVisitor, classifyVisit, visitorCookie, randomId, gameToken, verifyToken,
} from '@/lib/server/christmasGameSession';
import { normaliseInstagram, body } from '@/lib/server/validate';
import { GAME_SECONDS } from '@/lib/christmasGame';

export default async function handler(req, res) {
  if (!guard(req, res, { name: 'start', perMinute: 60 })) return;
  const input = body(req);
  const handle = normaliseInstagram(input.handle);
  if (!handle) {
    return res.status(400).json({
      errors: { handle: handle === null ? 'That doesn’t look like an Instagram handle.' : 'Please enter your Instagram handle to play.' },
    });
  }

  const now = Date.now();
  // Normally the visitor cookie was set when the page opened. If cookies are
  // blocked, start one here so the game still works.
  let visitor = readVisitor(req, now);
  if (!visitor) {
    const v = classifyVisit(null, now);
    visitor = { id: v.id };
    await recordEvent('visit', { visitorId: v.id, handle, detail: 'new visitor (no cookie)' });
  }
  res.setHeader('Set-Cookie', visitorCookie(visitor.id, now));
  if (visitorLimited(res, visitor.id, 'start', 15)) return;

  const gameId = randomId('G');
  await recordEvent('start', { visitorId: visitor.id, handle, gameId });

  // "Play again": counted as a replay when it follows this visitor's own game.
  const previous = verifyToken('result', input.previous, now) || verifyToken('game', input.previous, now);
  if (previous && previous.v === visitor.id) {
    await recordEvent('replay', { visitorId: visitor.id, handle, gameId, detail: `after ${previous.g}` });
  }

  return res.status(200).json({
    token: gameToken({ gameId, visitorId: visitor.id, handle, startedAt: now }),
    gameId,
    handle,
    seconds: GAME_SECONDS,
  });
}
