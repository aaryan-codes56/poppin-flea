// Serves after-party screenshots stored locally during development (.data/uploads).
// On the live site screenshots live on Cloudinary and this route is not used.
import fs from 'fs/promises';
import { localPartyFilePath } from '@/lib/server/media';

const TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export default async function handler(req, res) {
  const file = localPartyFilePath(String(req.query.uploadId || ''), String(req.query.name || ''));
  if (!file) return res.status(404).end();
  try {
    const data = await fs.readFile(file);
    res.setHeader('Content-Type', TYPES[file.split('.').pop()] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.status(200).send(data);
  } catch {
    return res.status(404).end();
  }
}
