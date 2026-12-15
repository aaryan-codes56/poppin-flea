// Upload one brand-kit image (logo, brand photo or owner photo).
// Images are already resized in the vendor's browser, so each request stays
// well under the hosting limit; the server checks size and type again.
import formidable from 'formidable';
import { store } from '@/lib/server/store';
import { verifyBrandKitToken } from '@/lib/server/tokens';
import { storeKitImage } from '@/lib/server/media';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { KIT_EDITABLE } from '@/lib/config/brandKit';

export const config = { api: { bodyParser: false } };

const SLOTS = ['logo', 'photo', 'owner'];
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  if (!rateLimit(`kit-upload:${clientIp(req)}`, 60, 10 * 60_000)) {
    return res.status(429).json({ message: 'Too many uploads. Please wait a few minutes and try again.' });
  }
  try {
    const form = formidable({
      maxFiles: 1,
      maxFileSize: 4 * 1024 * 1024,
      maxFields: 5,
      filter: ({ mimetype }) => TYPES.includes(mimetype),
    });
    const [fields, files] = await form.parse(req);
    const get = (k) => (Array.isArray(fields[k]) ? fields[k][0] : fields[k]);
    const ref = String(get('ref') || '');
    const slot = String(get('slot') || '');
    if (!verifyBrandKitToken(ref, String(get('t') || ''))) return res.status(403).json({ message: 'This link is not valid.' });
    if (!SLOTS.includes(slot)) return res.status(400).json({ message: 'Unknown upload type.' });

    const kit = await store.get('brandKits', ref);
    if (!kit) return res.status(404).json({ message: 'This brand kit link is no longer active.' });
    if (!KIT_EDITABLE.includes(kit.status)) return res.status(409).json({ message: 'Your brand kit is already live. Contact us to make changes.' });

    const file = files.file ? (Array.isArray(files.file) ? files.file[0] : files.file) : null;
    if (!file) return res.status(400).json({ message: 'Please choose a JPG, PNG or WebP image.' });

    const url = await storeKitImage({ filePath: file.filepath, ref, slot, mimetype: file.mimetype });
    return res.status(200).json({ url });
  } catch (error) {
    if (error?.code === 1009 || /maxFileSize/i.test(error?.message || '')) {
      return res.status(413).json({ message: 'That image is too large. Please choose a smaller one.' });
    }
    console.error('brand kit upload error:', error.message);
    return res.status(500).json({ message: 'Upload failed. Please try again.' });
  }
}
