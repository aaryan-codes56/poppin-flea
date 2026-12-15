// GET: every brand kit, joined with its vendor enquiry.
// POST { refs: [...] }: send (or re-send as a reminder) the brand-kit request
// to confirmed vendors. Creates the kit record on first send.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { kitLink, parsePhotos, slugify } from '@/lib/server/brandKits';
import { body } from '@/lib/server/validate';
import { sendMail, brandKitRequestEmail } from '@/lib/server/mailer';
import { BRAND_KIT } from '@/lib/config/brandKit';

async function list(res) {
  const [kits, enquiries] = await Promise.all([store.list('brandKits'), store.list('vendorEnquiries')]);
  const byRef = new Map(enquiries.map((e) => [e.ref, e]));
  const out = kits.map((k) => {
    const e = byRef.get(k.ref) || {};
    return {
      ...k,
      photos: parsePhotos(k.photos),
      link: kitLink(k.ref),
      contactName: e.contactName || '',
      phone: e.phone || '',
      email: e.email || '',
      enquiryBrand: e.brandName || '',
      category: k.category || e.category || '',
    };
  });
  out.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return res.status(200).json({ kits: out, deadline: BRAND_KIT.deadline, deadlineLabel: BRAND_KIT.deadlineLabel });
}

async function request(req, res) {
  const refs = Array.isArray(body(req).refs) ? body(req).refs.map(String).slice(0, 200) : [];
  if (!refs.length) return res.status(400).json({ message: 'Choose at least one vendor.' });
  const [kits, enquiries] = await Promise.all([store.list('brandKits'), store.list('vendorEnquiries')]);
  const kitBy = new Map(kits.map((k) => [k.ref, k]));
  const enqBy = new Map(enquiries.map((e) => [e.ref, e]));
  const results = [];
  for (const ref of refs) {
    const e = enqBy.get(ref);
    if (!e) { results.push({ ref, ok: false, reason: 'Enquiry not found' }); continue; }
    if (e.status !== 'Confirmed') { results.push({ ref, ok: false, reason: 'Only confirmed vendors can be sent a brand kit request' }); continue; }
    const kit = kitBy.get(ref);
    if (kit && kit.status === 'Live') { results.push({ ref, ok: false, reason: 'Already live' }); continue; }
    if (kit && kit.status === 'Submitted') { results.push({ ref, ok: false, reason: 'Already submitted, waiting for review' }); continue; }
    const now = new Date().toISOString();
    const reminder = Boolean(kit);
    if (!kit) {
      await store.insert('brandKits', {
        ref, status: 'Requested', slug: slugify(e.brandName, ref), requestedAt: now, lastSentAt: now, sentCount: '1',
        submittedAt: '', updatedAt: now, brandName: e.brandName, tagline: '', description: '', instagram: e.instagram || '',
        category: e.category || '', logoUrl: '', photos: '[]', ownerName: e.contactName || '', ownerPhotoUrl: '', consent: '',
        reviewNote: '', publishedAt: '', updatedBy: req.admin.email,
      });
    } else {
      await store.update('brandKits', ref, { lastSentAt: now, sentCount: String((Number(kit.sentCount) || 0) + 1), updatedAt: now, updatedBy: req.admin.email });
    }
    const link = kitLink(ref);
    const mail = await sendMail({
      to: e.email,
      ...brandKitRequestEmail({ contactName: e.contactName, brandName: e.brandName, link, deadlineLabel: BRAND_KIT.deadlineLabel, reminder }),
    });
    results.push({ ref, ok: true, reminder, emailed: mail.sent, link });
  }
  return res.status(200).json({ results });
}

async function handler(req, res) {
  try {
    if (req.method === 'GET') return await list(res);
    if (req.method === 'POST') return await request(req, res);
    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    console.error('brand kits error:', error.message);
    return res.status(500).json({ message: 'Something went wrong with brand kits.' });
  }
}

export default withAdmin(handler);
