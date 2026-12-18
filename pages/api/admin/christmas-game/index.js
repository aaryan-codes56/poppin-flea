// Christmas game analytics for the admin panel, plus CSV exports:
//   ?format=csv            one row per Instagram handle
//   ?format=csv&kind=events every recorded event
import { withAdmin } from '@/lib/server/auth';
import { listEvents } from '@/lib/server/christmasGame';
import { summarise, HANDLE_CSV_COLUMNS, EVENT_CSV_COLUMNS } from '@/lib/server/christmasGameStats';
import { toCsv, sendCsv } from '@/lib/server/csv';
import { spreadsheetFor } from '@/lib/server/store';
import { dataDriver } from '@/lib/server/google';
import { CHRISTMAS_GAME_URL } from '@/lib/christmasGame';

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  let events;
  try {
    events = await listEvents();
  } catch (e) {
    console.error('christmas game stats error:', e.message);
    return res.status(500).json({ message: 'Could not load the game stats. Try again in a moment.' });
  }
  const stats = summarise(events);
  const day = new Date().toISOString().slice(0, 10);

  if (req.query.format === 'csv') {
    if (req.query.kind === 'events') {
      const rows = [...events].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return sendCsv(res, `poppin-christmas-game-events-${day}.csv`, toCsv(rows, EVENT_CSV_COLUMNS));
    }
    const rows = stats.handles.map((h) => ({ ...h, handle: `@${h.handle}` }));
    return sendCsv(res, `poppin-christmas-game-by-handle-${day}.csv`, toCsv(rows, HANDLE_CSV_COLUMNS));
  }

  let sheetUrl = '';
  if (dataDriver() === 'sheets') {
    try {
      sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetFor('christmasGameEvents')}/edit`;
    } catch {
      sheetUrl = '';
    }
  }
  return res.status(200).json({ url: CHRISTMAS_GAME_URL, sheetUrl, ...stats });
}

export default withAdmin(handler);
