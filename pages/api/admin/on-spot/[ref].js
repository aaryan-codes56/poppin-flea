// PATCH { action: 'cancel' | 'restore', note? }. Payment is taken live at the
// desk, so there is nothing to confirm: only cancel an entry made by mistake.
import { withAdmin } from '@/lib/server/auth';
import { store } from '@/lib/server/store';
import { body, clean } from '@/lib/server/validate';
import { ONSPOT_STATUS } from '@/lib/config/workshops';

const ACTIONS = {
  cancel: ONSPOT_STATUS.cancelled,
  restore: ONSPOT_STATUS.paid,
};

async function handler(req, res) {
  if (req.method !== 'PATCH') return res.status(405).json({ message: 'Method not allowed' });
  const ref = String(req.query.ref || '');
  if (!/^PWO-[A-Z0-9]{6}$/.test(ref)) return res.status(400).json({ message: 'Invalid reference' });
  const input = body(req);
  const current = await store.get('onSpotRegistrations', ref);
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
  if (!log.length) return res.status(200).json({ registration: current });

  const stamp = `[${now.slice(0, 16).replace('T', ' ')} UTC · ${req.admin.email}]`;
  patch.notes = current.notes ? `${stamp} ${log.join(' · ')}\n${current.notes}` : `${stamp} ${log.join(' · ')}`;
  try {
    const registration = await store.update('onSpotRegistrations', ref, patch);
    return res.status(200).json({ registration });
  } catch (error) {
    console.error('update on-spot error:', error.message);
    return res.status(500).json({ message: 'Could not update the registration' });
  }
}

export default withAdmin(handler);
