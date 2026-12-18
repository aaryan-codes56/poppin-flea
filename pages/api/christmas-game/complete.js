// Finish a round. The server re-scores the tree from its decorations, so a
// score sent by the browser is ignored. Finishing the same game twice returns
// the same result without counting it again.
import { guard, recordEvent, visitorLimited } from '@/lib/server/christmasGame';
import {
  readVisitor, verifyToken, finishWindowError, resultToken, firstTime,
} from '@/lib/server/christmasGameSession';
import { body } from '@/lib/server/validate';
import { sanitizeDecorations, scoreTree, tipsFor } from '@/lib/christmasGame';

export default async function handler(req, res) {
  if (!guard(req, res, { name: 'complete', perMinute: 60 })) return;
  const input = body(req);
  const now = Date.now();
  const game = verifyToken('game', input.token, now);
  if (!game) return res.status(400).json({ message: 'This game session is not valid any more. Start a new game to play again.' });

  const visitor = readVisitor(req, now);
  if (visitor && visitor.id !== game.v) return res.status(403).json({ message: 'This game belongs to someone else.' });
  if (visitorLimited(res, game.v, 'complete', 15)) return;

  const tooEarlyOrLate = finishWindowError(game, now);
  if (tooEarlyOrLate) return res.status(400).json({ message: tooEarlyOrLate });

  const decorations = sanitizeDecorations(input.decorations);
  if (!decorations) return res.status(400).json({ message: 'We couldn’t read your tree. Please play again.' });

  const result = scoreTree(decorations);
  if (firstTime(`complete:${game.g}`)) {
    await recordEvent('complete', {
      visitorId: game.v, handle: game.h, gameId: game.g, score: result.total, title: result.title,
      decorations: decorations.length, detail: `${result.stats.categories} kinds, ${result.stats.colours} colours`,
    });
  }

  return res.status(200).json({
    handle: game.h,
    score: result.total,
    title: result.title,
    line: result.line,
    breakdown: result.breakdown,
    stats: result.stats,
    tips: tipsFor(result),
    resultToken: resultToken({ gameId: game.g, visitorId: game.v, handle: game.h, score: result.total, title: result.title }, now),
  });
}
