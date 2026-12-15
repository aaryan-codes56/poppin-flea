import { store } from './store';
import { clean, normaliseInstagram, LIMITS } from './validate';
import { brandKitToken } from './tokens';
import { isKitImageUrl } from './media';
import { BRAND_KIT } from '../config/brandKit';
import { SITE } from '../config/site';

export function kitLink(ref) {
  return `${SITE.url}/brand-kit/${encodeURIComponent(ref)}?t=${brandKitToken(ref)}`;
}

export function parsePhotos(v) {
  try {
    const arr = JSON.parse(v || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function slugify(name, ref) {
  const base = String(name || 'brand')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${base || 'brand'}-${ref.slice(-4).toLowerCase()}`;
}

// Validates a vendor's submission. Image URLs must be this kit's own uploads.
export function validateKit(ref, input) {
  const errors = {};
  const photos = Array.isArray(input.photos) ? input.photos.filter(Boolean) : [];
  const v = {
    brandName: clean(input.brandName),
    tagline: clean(input.tagline, BRAND_KIT.taglineMax),
    description: clean(input.description, BRAND_KIT.description.max),
    instagram: normaliseInstagram(input.instagram),
    logoUrl: clean(input.logoUrl, 500),
    ownerName: clean(input.ownerName),
    ownerPhotoUrl: clean(input.ownerPhotoUrl, 500),
    photos,
    consent: input.consent === true || input.consent === 'true',
  };
  if (v.brandName.length < 2) errors.brandName = 'Please enter your brand name.';
  if (v.description.length < BRAND_KIT.description.min) errors.description = `Please write at least ${BRAND_KIT.description.min} characters about your brand.`;
  if (v.instagram === null) errors.instagram = 'That doesn’t look like an Instagram handle.';
  if (v.logoUrl && !isKitImageUrl(v.logoUrl, ref)) errors.logoUrl = 'Please upload your logo again.';
  if (v.ownerName.length < 2) errors.ownerName = 'Please enter the owner’s name.';
  if (!v.ownerPhotoUrl) errors.ownerPhotoUrl = 'Please add a photo of the brand owner.';
  else if (!isKitImageUrl(v.ownerPhotoUrl, ref)) errors.ownerPhotoUrl = 'Please upload the owner photo again.';
  if (photos.length < BRAND_KIT.photos.min) errors.photos = `Please add at least ${BRAND_KIT.photos.min} photos (up to ${BRAND_KIT.photos.max}).`;
  else if (photos.length > BRAND_KIT.photos.max || !photos.every((u) => isKitImageUrl(u, ref))) errors.photos = 'Please upload your photos again.';
  if (!v.consent) errors.consent = 'Please confirm Poppin can use these images.';
  return { values: v, errors };
}

// Public line-up: only kits marked Live, newest first. Never throws.
export async function liveLineup() {
  try {
    const [kits, enquiries] = await Promise.all([store.list('brandKits'), store.list('vendorEnquiries')]);
    const byRef = new Map(enquiries.map((e) => [e.ref, e]));
    return kits
      .filter((k) => k.status === 'Live')
      .sort((a, b) => (a.publishedAt || '').localeCompare(b.publishedAt || ''))
      .map((k) => ({
        slug: k.slug,
        brandName: k.brandName,
        tagline: k.tagline || '',
        description: k.description,
        instagram: k.instagram || '',
        category: k.category || byRef.get(k.ref)?.category || '',
        logoUrl: k.logoUrl || '',
        photos: parsePhotos(k.photos),
        ownerName: k.ownerName,
        ownerPhotoUrl: k.ownerPhotoUrl,
      }));
  } catch (e) {
    console.error('Could not load line-up:', e.message);
    return [];
  }
}

export { LIMITS };
