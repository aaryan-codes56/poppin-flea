// Upload the payment screenshot for an after-party booking (required).
// The first upload gets a signed upload id back; a replacement sends it again.
// Screenshots are resized in the browser first, so requests stay small.
import formidable from 'formidable';
import { partyUploadId, partyUploadToken, verifyPartyUploadToken } from '@/lib/server/tokens';
import { storePartyScreenshot } from '@/lib/server/media';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { partyBookingOpen } from '@/lib/config/afterParty';

export const config = { api: { bodyParser: false } };

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PER_UPLOAD_ID = 6;
const counts = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  if (!partyBookingOpen()) return res.status(403).json({ message: 'After-party bookings have closed.' });
  if (!rateLimit(`party-upload:${clientIp(req)}`, 20, 10 * 60_000)) {
    return res.status(429).json({ message: 'Too many uploads. Please wait a few minutes and try again.' });
  }
  try {
    const form = formidable({
      maxFiles: 1,
      maxFileSize: 4 * 1024 * 1024,
      maxFields: 4,
      filter: ({ mimetype }) => TYPES.includes(mimetype),
    });
    const [fields, files] = await form.parse(req);
    const get = (k) => String((Array.isArray(fields[k]) ? fields[k][0] : fields[k]) || '');
    let uploadId = get('uploadId');
    let token = get('t');
    if (uploadId) {
      if (!verifyPartyUploadToken(uploadId, token)) return res.status(403).json({ message: 'Please refresh the page and try again.' });
    } else {
      uploadId = partyUploadId();
      token = partyUploadToken(uploadId);
    }
    const used = counts.get(uploadId) || 0;
    if (used >= MAX_PER_UPLOAD_ID) return res.status(429).json({ message: 'Too many screenshots for one booking.' });

    const file = files.file ? (Array.isArray(files.file) ? files.file[0] : files.file) : null;
    if (!file) return res.status(400).json({ message: 'Please choose a JPG, PNG or WebP screenshot.' });

    const url = await storePartyScreenshot({ filePath: file.filepath, uploadId, mimetype: file.mimetype });
    counts.set(uploadId, used + 1);
    if (counts.size > 5000) counts.clear();
    return res.status(200).json({ url, uploadId, t: token });
  } catch (error) {
    if (error?.code === 1009 || /maxFileSize/i.test(error?.message || '')) {
      return res.status(413).json({ message: 'That screenshot is too large. Please choose a smaller one.' });
    }
    console.error('after-party upload error:', error.message);
    return res.status(500).json({ message: 'Upload failed. Please try again.' });
  }
}
