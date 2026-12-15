// PATCH { action: 'publish' | 'changes' | 'unpublish', note? }
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { kitLink, slugify } from '@/lib/server/brandKits';
import { body, clean } from '@/lib/server/validate';
import { sendMail, brandKitChangesEmail, brandKitLiveEmail } from '@/lib/server/mailer';
import { SITE } from '@/lib/config/site';

async function revalidate(res, slug) {
  for (const p of ['/', '/winter-carnival', '/brands', '/lineup', slug ? `/lineup/${slug}` : null].filter(Boolean)) {
    try {
      await res.revalidate(p);
    } catch {
      /* page not statically built, or not available in dev */
    }
  }
}

async function handler(req, res) {
  if (req.method !== 'PATCH') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PWC26-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  const { action, note } = body(req);

  try {
    const kit = await store.get('brandKits', ref);
    if (!kit) return res.status(404).json({ message: 'Brand kit not found' });
    const enquiry = (await store.get('vendorEnquiries', ref)) || {};
    const now = new Date().toISOString();
    const by = req.admin.email;

    if (action === 'publish') {
      if (!['Submitted', 'Changes requested'].includes(kit.status) || !kit.submittedAt) {
        return res.status(409).json({ message: 'Only a submitted brand kit can be published.' });
      }
      const slug = kit.slug || slugify(kit.brandName, ref);
      const updated = await store.update('brandKits', ref, { status: 'Live', slug, publishedAt: now, updatedAt: now, updatedBy: by, reviewNote: '' });
      await revalidate(res, slug);
      if (enquiry.email) {
        await sendMail({ to: enquiry.email, ...brandKitLiveEmail({ contactName: enquiry.contactName, brandName: kit.brandName, pageUrl: `${SITE.url}/lineup/${slug}` }) });
      }
      return res.status(200).json({ kit: updated });
    }

    if (action === 'changes') {
      const msg = clean(note, 800);
      if (msg.length < 5) return res.status(400).json({ message: 'Please write what the vendor should change.' });
      const wasLive = kit.status === 'Live';
      const updated = await store.update('brandKits', ref, { status: 'Changes requested', reviewNote: msg, updatedAt: now, updatedBy: by });
      if (wasLive) await revalidate(res, kit.slug);
      if (enquiry.email) {
        await sendMail({ to: enquiry.email, ...brandKitChangesEmail({ contactName: enquiry.contactName, brandName: kit.brandName, link: kitLink(ref), note: msg }) });
      }
      return res.status(200).json({ kit: updated });
    }

    if (action === 'unpublish') {
      if (kit.status !== 'Live') return res.status(409).json({ message: 'This brand kit is not live.' });
      const updated = await store.update('brandKits', ref, { status: 'Submitted', updatedAt: now, updatedBy: by });
      await revalidate(res, kit.slug);
      return res.status(200).json({ kit: updated });
    }

    return res.status(400).json({ message: 'Unknown action' });
  } catch (error) {
    console.error('brand kit action error:', error.message);
    return res.status(500).json({ message: 'Could not update the brand kit.' });
  }
}

export default withAdmin(handler);
