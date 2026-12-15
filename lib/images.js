// Image helpers used in the browser and on pages.

// Cloudinary URLs get on-the-fly resizing + modern formats. Local test URLs pass through.
export function imgUrl(url, width = 800) {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/')) {
    return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return url;
}

// Resize/compress an image file in the browser before uploading, so phone
// photos (often 5–12 MB) upload quickly and stay under the server limit.
// Logos keep PNG (transparency); everything else becomes JPEG.
export async function compressImage(file, { maxSize = 1800, quality = 0.84, keepPng = false } = {}) {
  if (typeof window === 'undefined') return file;
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const png = keepPng && file.type === 'image/png';
  if (!png) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  if (bitmap.close) bitmap.close();
  const type = png ? 'image/png' : 'image/jpeg';
  let q = quality;
  let blob = await new Promise((r) => canvas.toBlob(r, type, q));
  // Keep each upload under ~3 MB.
  while (blob && blob.size > 3 * 1024 * 1024 && type === 'image/jpeg' && q > 0.5) {
    q -= 0.1;
    blob = await new Promise((r) => canvas.toBlob(r, type, q));
  }
  if (!blob) throw new Error('Could not read this image. Please try a different photo.');
  const name = (file.name || 'image').replace(/\.[^.]+$/, '') + (png ? '.png' : '.jpg');
  return new File([blob], name, { type });
}

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* fall back to <img> below (e.g. some HEIC files on older browsers) */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file couldn’t be opened as an image. Please choose a JPG or PNG photo.'));
    };
    img.src = url;
  });
}
