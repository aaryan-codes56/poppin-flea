// Upload one vision-board picture for a workshop registration.
// The first upload gets a signed upload id back; later uploads send it so all
// of one person's pictures stay together. Pictures are resized in the browser
// first, so each request stays well under the hosting limit.
import formidable from 'formidable';
import { workshopUploadId, workshopUploadToken, verifyWorkshopUploadToken } from '@/lib/server/tokens';
import { storeWorkshopImage } from '@/lib/server/media';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { WORKSHOPS, registrationOpen } from '@/lib/config/workshops';

export const config = { api: { bodyParser: false } };

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PER_UPLOAD_ID = 14; // 10 allowed in a registration, plus a few replacements
const counts = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  if (!WORKSHOPS.some((w) => w.photos && registrationOpen(w))) {
    return res.status(403).json({ message: 'Registration for this workshop is closed.' });
  }
  if (!rateLimit(`ws-upload:${clientIp(req)}`, 40, 10 * 60_000)) {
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
      if (!verifyWorkshopUploadToken(uploadId, token)) return res.status(403).json({ message: 'Please refresh the page and try again.' });
    } else {
      uploadId = workshopUploadId();
      token = workshopUploadToken(uploadId);
    }
    const used = counts.get(uploadId) || 0;
    if (used >= MAX_PER_UPLOAD_ID) return res.status(429).json({ message: 'That’s the maximum number of pictures.' });

    const file = files.file ? (Array.isArray(files.file) ? files.file[0] : files.file) : null;
    if (!file) return res.status(400).json({ message: 'Please choose a JPG, PNG or WebP picture.' });

    const url = await storeWorkshopImage({ filePath: file.filepath, uploadId, mimetype: file.mimetype });
    counts.set(uploadId, used + 1);
    if (counts.size > 5000) counts.clear();
    return res.status(200).json({ url, uploadId, t: token });
  } catch (error) {
    if (error?.code === 1009 || /maxFileSize/i.test(error?.message || '')) {
      return res.status(413).json({ message: 'That picture is too large. Please choose a smaller one.' });
    }
    console.error('workshop upload error:', error.message);
    return res.status(500).json({ message: 'Upload failed. Please try again.' });
  }
}
