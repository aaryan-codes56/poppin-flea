// GET: every on-spot registration (newest first). ?format=csv downloads them.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { toCsv, sendCsv } from '@/lib/server/csv';

const CSV_COLUMNS = [
  ['ref', 'Reference'], ['createdAt', 'Registered at (UTC)'], ['event', 'Activity'], ['eventDate', 'Date'],
  ['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['seats', 'Seats'], ['attendees', 'Attendees'],
  ['pricePerPerson', 'Price per person (₹)'], ['amount', 'Amount (₹)'], ['paymentMethod', 'Paid by'],
  ['utr', 'UPI transaction ID'], ['status', 'Status'], ['notes', 'Notes'],
].map(([key, label]) => ({ key, label }));

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  try {
    const rows = await store.list('onSpotRegistrations');
    rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (req.query.format === 'csv') {
      return sendCsv(res, `poppin-on-spot-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, CSV_COLUMNS));
    }
    return res.status(200).json({ registrations: rows });
  } catch (error) {
    console.error('list on-spot error:', error.message);
    return res.status(500).json({ message: 'Could not load on-spot registrations' });
  }
}

export default withAdmin(handler);
