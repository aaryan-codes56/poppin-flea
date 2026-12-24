// GET: the Poppin × Brew & Brush PDF receipt for one on-spot registration.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { onSpotReceiptPdf, receiptFilename, originOf } from '@/lib/server/receipt';

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PWO-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  try {
    const reg = await store.get('onSpotRegistrations', ref);
    if (!reg) return res.status(404).json({ message: 'Registration not found' });
    const pdf = await onSpotReceiptPdf(reg, { origin: originOf(req) });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${req.query.view ? 'inline' : 'attachment'}; filename="${receiptFilename(reg)}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).send(Buffer.from(pdf));
  } catch (error) {
    console.error('on-spot receipt error:', error.message);
    return res.status(500).json({ message: 'Could not make the receipt' });
  }
}

export default withAdmin(handler);
