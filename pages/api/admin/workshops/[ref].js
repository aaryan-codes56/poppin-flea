// PATCH { action: 'confirm' | 'notFound' | 'cancel' | 'reopen', note? }
// Confirming emails the person (if they gave an email); the dashboard also
// offers a ready-made WhatsApp message.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { body, clean } from '@/lib/server/validate';
import { sendMail, workshopConfirmedEmail, workshopPaymentIssueEmail } from '@/lib/server/mailer';
import { REG_STATUS, workshopBySlug } from '@/lib/config/workshops';

const ACTIONS = {
  confirm: REG_STATUS.confirmed,
  notFound: REG_STATUS.notFound,
  cancel: REG_STATUS.cancelled,
  reopen: REG_STATUS.pending,
};

async function handler(req, res) {
  if (req.method !== 'PATCH') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PWS-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  const input = body(req);
  const current = await store.get('workshopRegistrations', ref);
  if (!current) return res.status(404).json({ message: 'Registration not found' });

  const now = new Date().toISOString();
  const patch = { updatedAt: now, updatedBy: req.admin.email };
  const log = [];
  const next = input.action ? ACTIONS[input.action] : undefined;
  if (input.action && !next) return res.status(400).json({ message: 'Unknown action' });
  if (next && next !== current.status) {
    patch.status = next;
    log.push(`Status: ${current.status} → ${next}`);
  }
  const note = clean(input.note, 1000);
  if (note) log.push(note);
  if (!log.length) return res.status(200).json({ registration: current, emailed: false });

  const stamp = `[${now.slice(0, 16).replace('T', ' ')} UTC · ${req.admin.email}]`;
  patch.notes = current.notes ? `${stamp} ${log.join(' · ')}\n${current.notes}` : `${stamp} ${log.join(' · ')}`;

  try {
    const updated = await store.update('workshopRegistrations', ref, patch);
    let emailed = false;
    const w = workshopBySlug(current.workshopSlug);
    if (w && updated.email && patch.status === REG_STATUS.confirmed) {
      emailed = (await sendMail({ to: updated.email, ...workshopConfirmedEmail(updated, w) })).sent;
    } else if (w && updated.email && patch.status === REG_STATUS.notFound) {
      emailed = (await sendMail({ to: updated.email, ...workshopPaymentIssueEmail(updated, w) })).sent;
    }
    const { uploadId, ...safe } = updated;
    return res.status(200).json({ registration: { ...safe, photos: safe.photos ? safe.photos.split(/\s+/).filter(Boolean) : [], hasZip: Boolean(uploadId) }, emailed });
  } catch (error) {
    console.error('update workshop registration error:', error.message);
    return res.status(500).json({ message: 'Could not update the registration' });
  }
}

export default withAdmin(handler);
