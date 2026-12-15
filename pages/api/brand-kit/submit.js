import { store } from '@/lib/server/store';
import { verifyBrandKitToken } from '@/lib/server/tokens';
import { validateKit } from '@/lib/server/brandKits';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { body } from '@/lib/server/validate';
import { sendMail, brandKitSubmittedOrganiserEmail, organiserEmail } from '@/lib/server/mailer';
import { KIT_EDITABLE } from '@/lib/config/brandKit';
import { SITE } from '@/lib/config/site';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  if (!rateLimit(`kit-submit:${clientIp(req)}`, 20, 10 * 60_000)) {
    return res.status(429).json({ message: 'Too many attempts. Please try again in a few minutes.' });
  }
  const input = body(req);
  const ref = String(input.ref || '');
  if (!verifyBrandKitToken(ref, String(input.t || ''))) return res.status(403).json({ message: 'This link is not valid.' });

  try {
    const kit = await store.get('brandKits', ref);
    if (!kit) return res.status(404).json({ message: 'This brand kit link is no longer active.' });
    if (!KIT_EDITABLE.includes(kit.status)) return res.status(409).json({ message: 'Your brand kit is already live. Contact us to make changes.' });

    const { values, errors } = validateKit(ref, input);
    if (Object.keys(errors).length) return res.status(400).json({ message: 'Please check the highlighted fields.', errors });

    const now = new Date().toISOString();
    const firstSubmission = kit.status === 'Requested';
    await store.update('brandKits', ref, {
      status: 'Submitted',
      submittedAt: now,
      updatedAt: now,
      updatedBy: 'vendor',
      brandName: values.brandName,
      tagline: values.tagline,
      description: values.description,
      instagram: values.instagram || '',
      logoUrl: values.logoUrl,
      photos: JSON.stringify(values.photos),
      ownerName: values.ownerName,
      ownerPhotoUrl: values.ownerPhotoUrl,
      consent: 'yes',
      reviewNote: '',
    });

    const organiser = organiserEmail();
    if (organiser) {
      await sendMail({
        to: organiser,
        fromName: 'Poppin website',
        ...brandKitSubmittedOrganiserEmail({
          ref,
          brandName: values.brandName + (firstSubmission ? '' : ' (updated)'),
          ownerName: values.ownerName,
          photoCount: values.photos.length,
          adminUrl: `${SITE.url}/admin`,
        }),
      });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('brand kit submit error:', error.message);
    return res.status(500).json({ message: 'We couldn’t save your brand kit. Please try again.' });
  }
}
