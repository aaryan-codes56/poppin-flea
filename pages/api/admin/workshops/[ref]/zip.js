// Redirects to a signed Cloudinary link that downloads one registration's vision-board pictures as a ZIP.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { workshopZipUrl } from '@/lib/server/media';

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PWS-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  try {
    const reg = await store.get('workshopRegistrations', ref);
    if (!reg?.uploadId) return res.status(404).json({ message: 'No pictures for this registration' });
    const url = await workshopZipUrl(reg.uploadId, ref);
    if (!url) return res.status(501).json({ message: 'ZIP download works on the live site (Cloudinary). Locally, open each picture instead.' });
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, url);
  } catch (error) {
    console.error('workshop zip error:', error.message);
    return res.status(500).json({ message: 'Could not prepare the download.' });
  }
}

export default withAdmin(handler);
