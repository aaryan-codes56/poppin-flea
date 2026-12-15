// Image storage for brand kits.
// Production: Cloudinary (already used by the site). Local development: files
// under .data/uploads, served by /api/brand-kit/file/..., so testing never
// touches the real Cloudinary account.

import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { dataDriver } from './google';

const LOCAL_DIR = path.join(process.cwd(), '.data', 'uploads');
export const KIT_FOLDER = 'poppin_brand_kits';

// Local files only in local development. With the live Google Sheet, images
// must go to Cloudinary (the hosting disk is read-only and not shared).
function useLocal() {
  if (dataDriver() === 'local') return true;
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    throw new Error('Image storage is not configured (CLOUDINARY_* environment variables).');
  }
  return false;
}

async function cloudinary() {
  const c = (await import('cloudinary')).v2;
  c.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return c;
}

// Stores one image for a kit and returns its public URL.
export async function storeKitImage({ filePath, ref, slot, mimetype }) {
  const id = `${slot}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  if (useLocal()) {
    const ext = mimetype === 'image/png' ? '.png' : mimetype === 'image/webp' ? '.webp' : '.jpg';
    const dir = path.join(LOCAL_DIR, ref);
    await fs.mkdir(dir, { recursive: true });
    await fs.copyFile(filePath, path.join(dir, id + ext));
    return `/api/brand-kit/file/${encodeURIComponent(ref)}/${id}${ext}`;
  }
  const c = await cloudinary();
  const res = await c.uploader.upload(filePath, {
    // Full path in the public_id (not `folder`) so URLs and the ZIP prefix are
    // the same whichever folder mode the Cloudinary account uses.
    public_id: `${KIT_FOLDER}/${ref}/${id}`,
    resource_type: 'image',
    overwrite: false,
    // Keep originals reasonable in size; display sizes are made on the fly.
    transformation: [{ width: 2400, height: 2400, crop: 'limit' }],
  });
  return res.secure_url;
}

// A URL is accepted in a submission only if it points at this kit's own uploads.
export function isKitImageUrl(url, ref) {
  if (typeof url !== 'string' || url.length > 500) return false;
  if (url.startsWith(`/api/brand-kit/file/${encodeURIComponent(ref)}/`)) return /^[\w%./-]+$/.test(url);
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  return Boolean(cloud) && url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) && url.includes(`/${KIT_FOLDER}/${ref}/`);
}

export function localFilePath(ref, name) {
  if (!/^[A-Z0-9-]+$/.test(ref) || !/^[\w-]+\.(jpg|png|webp)$/.test(name)) return null;
  return path.join(LOCAL_DIR, ref, name);
}

// Signed Cloudinary link that downloads every image of a kit as one ZIP.
export async function kitZipUrl(ref) {
  if (useLocal()) return null;
  const c = await cloudinary();
  return c.utils.download_zip_url({ prefixes: [`${KIT_FOLDER}/${ref}/`], resource_type: 'image', target_public_id: `poppin-brand-kit-${ref}` });
}
