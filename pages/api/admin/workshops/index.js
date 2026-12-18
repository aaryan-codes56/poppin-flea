// GET: every workshop registration (newest first). ?format=csv downloads them.
import { withAdmin } from '@/lib/server/auth';
import { store, spreadsheetFor } from '@/lib/server/store';
import { dataDriver } from '@/lib/server/google';
import { toCsv, sendCsv } from '@/lib/server/csv';

const CSV_COLUMNS = [
  ['ref', 'Reference'], ['createdAt', 'Registered at (UTC)'], ['workshop', 'Workshop'], ['workshopDate', 'Date'],
  ['name', 'Name'], ['attendees', 'Attendees'], ['ageGroups', 'Age groups'], ['phone', 'Phone'], ['email', 'Email'],
  ['instagram', 'Instagram'], ['seats', 'Seats'], ['amount', 'Amount (₹)'], ['utr', 'UPI transaction ID'],
  ['status', 'Status'], ['photoCount', 'Pictures'], ['photos', 'Picture links'], ['notes', 'Notes'],
].map(([key, label]) => ({ key, label }));

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  try {
    const rows = await store.list('workshopRegistrations');
    rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (req.query.format === 'csv') {
      return sendCsv(res, `poppin-brew-brush-workshops-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, CSV_COLUMNS));
    }
    const sheets = dataDriver() === 'sheets';
    const own = (process.env.WORKSHOPS_SHEET_ID || '').trim();
    // Same ID as the main sheet would put vendor and booking data in the sheet shared with Brew & Brush.
    const sameAsMain = Boolean(own) && own === (process.env.GOOGLE_SHEET_ID || '').trim();
    const separate = Boolean(own) && !sameAsMain;
    return res.status(200).json({
      registrations: rows.map(({ uploadId, ...r }) => ({ ...r, photos: r.photos ? r.photos.split(/\s+/).filter(Boolean) : [], hasZip: Boolean(uploadId) })),
      sheet: {
        live: sheets,
        separate,
        sameAsMain,
        url: sheets ? `https://docs.google.com/spreadsheets/d/${spreadsheetFor('workshopRegistrations')}/edit` : null,
      },
    });
  } catch (error) {
    console.error('list workshops error:', error.message);
    return res.status(500).json({ message: 'Could not load workshop registrations' });
  }
}

export default withAdmin(handler);
