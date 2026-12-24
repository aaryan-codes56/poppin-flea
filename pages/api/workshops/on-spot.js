// On-spot registration at the carnival desk (shell mirror making, face painting).
// People pay live at the desk by cash or UPI, then fill this in. Entries are
// saved as Paid and a Poppin × Brew & Brush receipt (PDF attached) is emailed
// to them, with a copy to the organiser inbox.
import { store } from '@/lib/server/store';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { clean, isEmail, normalisePhone, body, LIMITS } from '@/lib/server/validate';
import { onSpotRef } from '@/lib/server/tokens';
import { ON_SPOT, ONSPOT_STATUS, PAYMENT_METHODS, REG_STATUS, onSpotEvent, onSpotOpen } from '@/lib/config/workshops';
import { sendMail, organiserEmail, onSpotReceiptEmail } from '@/lib/server/mailer';
import { onSpotReceiptPdf, receiptFilename, originOf } from '@/lib/server/receipt';
import { normaliseUtr } from './register';

export function validateOnSpot(input) {
  const errors = {};
  const event = onSpotEvent(String(input.event || ''));
  const seats = Number.parseInt(input.seats, 10);
  const v = {
    name: clean(input.name),
    phone: normalisePhone(input.phone),
    email: clean(input.email, LIMITS.medium).toLowerCase(),
    seats: Number.isInteger(seats) ? seats : 0,
    attendees: clean(input.attendees, LIMITS.medium * 2),
    paymentMethod: PAYMENT_METHODS.includes(input.paymentMethod) ? input.paymentMethod : '',
    utr: '',
  };
  if (!event) errors.event = 'Please choose an activity.';
  if (v.name.length < 2) errors.name = 'Please enter your name.';
  if (!v.phone) errors.phone = 'Please enter a valid 10-digit Indian mobile number.';
  if (!v.email) errors.email = 'Please enter your email.';
  else if (!isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (v.seats < 1 || v.seats > ON_SPOT.maxSeats) errors.seats = `Please choose 1 to ${ON_SPOT.maxSeats} seats.`;
  if (v.attendees.length < 2) errors.attendees = 'Please enter the name of everyone taking part.';
  if (!v.paymentMethod) errors.paymentMethod = 'Please choose how you paid.';
  if (v.paymentMethod === 'UPI') {
    v.utr = normaliseUtr(input.utr) || '';
    if (!v.utr) errors.utr = 'Please enter the UPI transaction ID (UTR) from your payment app: usually 12 digits.';
  }
  return { event, values: v, errors };
}

// Today's date in India, e.g. 2026-12-24.
const todayIST = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

const inFlight = new Set();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  const input = body(req);
  if (clean(input.website)) return res.status(200).json({ ok: true, ref: 'PWO-RECEIVED' }); // honeypot
  if (!onSpotOpen()) return res.status(403).json({ message: 'On-spot registration has closed.' });

  // A phone at the desk may register many people, so allow plenty per connection.
  if (!rateLimit(`ws-onspot:${clientIp(req)}`, 60, 10 * 60_000)) {
    return res.status(429).json({ message: 'Too many registrations from this connection. Please wait a few minutes.' });
  }

  const { event, values, errors } = validateOnSpot(input);
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Please check the highlighted parts.', errors });

  const lock = values.utr || `${values.phone}:${event.slug}`;
  if (inFlight.has(lock)) return res.status(409).json({ message: 'This registration is already being submitted.' });
  inFlight.add(lock);
  try {
    const all = await store.list('onSpotRegistrations');
    const recent = Date.now() - 10 * 60_000;
    // Double tap / resubmit: same person, same activity, same payment, in the last few minutes.
    const same = all.find(
      (r) =>
        r.eventSlug === event.slug &&
        r.phone === values.phone &&
        r.seats === String(values.seats) &&
        r.paymentMethod === values.paymentMethod &&
        r.utr === values.utr &&
        Date.parse(r.createdAt) > recent
    );
    if (same) return res.status(200).json({ ok: true, ref: same.ref, amount: Number(same.amount), duplicate: true });

    if (values.utr) {
      const online = await store.list('workshopRegistrations').catch(() => []);
      const used = [...all, ...online].some((r) => r.utr === values.utr && r.status !== REG_STATUS.cancelled && r.status !== ONSPOT_STATUS.cancelled);
      if (used) {
        return res.status(409).json({
          message: 'This UPI transaction ID has already been used for another registration. Please check it with the team at the desk.',
          errors: { utr: 'This transaction ID has already been used.' },
        });
      }
    }

    const now = new Date().toISOString();
    const amount = event.price * values.seats;
    const reg = {
      ref: onSpotRef(),
      createdAt: now,
      event: event.name,
      eventDate: todayIST(),
      name: values.name,
      phone: values.phone,
      email: values.email,
      seats: String(values.seats),
      attendees: values.attendees,
      pricePerPerson: String(event.price),
      amount: String(amount),
      paymentMethod: values.paymentMethod,
      utr: values.utr,
      status: ONSPOT_STATUS.paid,
      notes: '',
      updatedAt: now,
      updatedBy: '',
      eventSlug: event.slug,
    };
    await store.insert('onSpotRegistrations', reg);

    let emailSent = false;
    try {
      const pdf = await onSpotReceiptPdf(reg, { origin: originOf(req) });
      const attachments = [{ filename: receiptFilename(reg), content: Buffer.from(pdf), contentType: 'application/pdf' }];
      emailSent = (await sendMail({ to: reg.email, ...onSpotReceiptEmail(reg), attachments, fromName: 'Poppin × Brew & Brush' })).sent;
      const organiser = organiserEmail();
      if (organiser) await sendMail({ to: organiser, ...onSpotReceiptEmail(reg, { copy: true }), attachments, fromName: 'Poppin website' });
    } catch (e) {
      console.error('on-spot receipt error:', e.message);
    }
    return res.status(201).json({ ok: true, ref: reg.ref, amount, emailSent });
  } catch (error) {
    console.error('on-spot registration error:', error.message);
    return res.status(500).json({ message: 'We couldn’t save this registration. Please try again or tell the team at the desk.' });
  } finally {
    inFlight.delete(lock);
  }
}
