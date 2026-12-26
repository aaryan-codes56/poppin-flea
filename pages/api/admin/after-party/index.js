// GET: every after-party booking (newest first). ?format=csv downloads them.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { toCsv, sendCsv } from '@/lib/server/csv';

const CSV_COLUMNS = [
  ['ref', 'Reference'], ['createdAt', 'Booked at (UTC)'], ['night', 'Night'], ['nightDate', 'Date'],
  ['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['people', 'People'], ['attendees', 'Attendees'],
  ['pricePerPerson', 'Price per person (₹)'], ['amount', 'Amount (₹)'], ['utr', 'UPI transaction ID'],
  ['screenshot', 'Payment screenshot'], ['status', 'Status'], ['notes', 'Notes'], ['source', 'Source'],
].map(([key, label]) => ({ key, label }));

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  try {
    const rows = await store.list('afterPartyBookings');
    rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (req.query.format === 'csv') {
      return sendCsv(res, `poppin-after-party-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, CSV_COLUMNS));
    }
    return res.status(200).json({ bookings: rows });
  } catch (error) {
    console.error('list after-party error:', error.message);
    return res.status(500).json({ message: 'Could not load after-party bookings' });
  }
}

export default withAdmin(handler);
