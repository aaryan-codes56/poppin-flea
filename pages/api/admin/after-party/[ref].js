// PATCH { action: 'confirm' | 'notFound' | 'cancel' | 'reopen', note? }
// Confirming emails the person that their booking is confirmed.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { body, clean } from '@/lib/server/validate';
import { sendMail, afterPartyConfirmedEmail, afterPartyPaymentIssueEmail } from '@/lib/server/mailer';
import { PARTY_STATUS, nightBySlug } from '@/lib/config/afterParty';

const ACTIONS = {
  confirm: PARTY_STATUS.confirmed,
  notFound: PARTY_STATUS.notFound,
  cancel: PARTY_STATUS.cancelled,
  reopen: PARTY_STATUS.pending,
};

async function handler(req, res) {
  if (req.method !== 'PATCH') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PAP-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  const input = body(req);
  const current = await store.get('afterPartyBookings', ref);
  if (!current) return res.status(404).json({ message: 'Booking not found' });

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
  if (!log.length) return res.status(200).json({ booking: current, emailed: false });

  const stamp = `[${now.slice(0, 16).replace('T', ' ')} UTC · ${req.admin.email}]`;
  patch.notes = current.notes ? `${stamp} ${log.join(' · ')}\n${current.notes}` : `${stamp} ${log.join(' · ')}`;

  try {
    const booking = await store.update('afterPartyBookings', ref, patch);
    let emailed = false;
    const n = nightBySlug(current.nightSlug);
    if (n && booking.email && patch.status === PARTY_STATUS.confirmed) {
      emailed = (await sendMail({ to: booking.email, ...afterPartyConfirmedEmail(booking, n) })).sent;
    } else if (n && booking.email && patch.status === PARTY_STATUS.notFound) {
      emailed = (await sendMail({ to: booking.email, ...afterPartyPaymentIssueEmail(booking, n) })).sent;
    }
    return res.status(200).json({ booking, emailed });
  } catch (error) {
    console.error('update after-party error:', error.message);
    return res.status(500).json({ message: 'Could not update the booking' });
  }
}

export default withAdmin(handler);
