// Redirects to a signed Cloudinary link that downloads all of a kit's images as a ZIP.
import { withAdmin } from '@/lib/server/auth';
import { kitZipUrl } from '@/lib/server/media';

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PWC26-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  try {
    const url = await kitZipUrl(ref);
    if (!url) return res.status(501).json({ message: 'ZIP download works on the live site (Cloudinary). Locally, open each image instead.' });
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, url);
  } catch (error) {
    console.error('brand kit zip error:', error.message);
    return res.status(500).json({ message: 'Could not prepare the download.' });
  }
}

export default withAdmin(handler);
