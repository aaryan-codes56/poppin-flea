// Public booking for the Poppin After Party (26 Dec).
// People pay by UPI first, then enter the UPI transaction ID (UTR). The team
// checks it and confirms in the admin; both steps send an email.
import { store } from '@/lib/server/store';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { clean, isEmail, normalisePhone, body, LIMITS } from '@/lib/server/validate';
import { afterPartyRef, verifyPartyUploadToken } from '@/lib/server/tokens';
import { isPartyScreenshotUrl } from '@/lib/server/media';
import { sendMail, organiserEmail, afterPartyReceivedEmail, afterPartyOrganiserEmail } from '@/lib/server/mailer';
import { AFTER_PARTY, PARTY_STATUS, nightBySlug, nightOpen, partyBookingOpen, pricePerPerson } from '@/lib/config/afterParty';
import { REG_STATUS } from '@/lib/config/workshops';
import { normaliseUtr } from '../workshops/register';

export function validateBooking(input) {
  const errors = {};
  const night = nightBySlug(String(input.night || ''));
  const people = Number.parseInt(input.people, 10);
  const v = {
    name: clean(input.name),
    phone: normalisePhone(input.phone),
    email: clean(input.email, LIMITS.medium).toLowerCase(),
    people: Number.isInteger(people) ? people : 0,
    attendees: clean(input.attendees, LIMITS.medium * 2),
    utr: normaliseUtr(input.utr),
    paidConfirm: input.paidConfirm === true || input.paidConfirm === 'true',
  };
  if (!night) errors.night = 'Please choose a night.';
  if (v.name.length < 2) errors.name = 'Please enter your name.';
  if (!v.phone) errors.phone = 'Please enter a valid 10-digit Indian mobile number.';
  if (!v.email) errors.email = 'Please enter your email: your confirmation is sent there.';
  else if (!isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (v.people < 1 || v.people > AFTER_PARTY.maxPeople) errors.people = `Please choose 1 to ${AFTER_PARTY.maxPeople} people.`;
  if (v.people > 1 && v.attendees.length < 2) errors.attendees = 'Please enter the names of everyone coming.';
  if (v.people === 1 && !v.attendees) v.attendees = v.name;
  if (!v.utr) errors.utr = 'Please enter the UPI transaction ID (UTR) from your payment app: usually 12 digits.';
  if (!v.paidConfirm) errors.paidConfirm = 'Please confirm you have made the payment.';
  // Payment screenshot (required), uploaded earlier under a signed upload id.
  const uploadId = String(input.uploadId || '');
  const shot = String(input.screenshot || '');
  v.screenshot = shot && verifyPartyUploadToken(uploadId, String(input.uploadToken || '')) && isPartyScreenshotUrl(shot, uploadId) ? shot : '';
  if (!v.screenshot) errors.screenshot = 'Please attach a screenshot of your payment.';
  return { night, values: v, errors };
}

function sourceFrom(input) {
  const s = input.source && typeof input.source === 'object' ? input.source : {};
  const parts = [
    s.utm_source && `utm_source=${s.utm_source}`,
    s.utm_medium && `utm_medium=${s.utm_medium}`,
    s.utm_campaign && `utm_campaign=${s.utm_campaign}`,
    s.referrer && `ref=${s.referrer}`,
  ].filter(Boolean);
  return clean(parts.join(' · '), 300);
}

const inFlight = new Set();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  if (!partyBookingOpen()) return res.status(403).json({ message: 'After-party bookings have closed.' });
  const input = body(req);
  if (clean(input.website)) return res.status(200).json({ ok: true, ref: 'PAP-RECEIVED' }); // honeypot

  if (!rateLimit(`party-book:${clientIp(req)}`, 8, 10 * 60_000)) {
    return res.status(429).json({ message: 'Too many bookings from this connection. Please try again later or WhatsApp us.' });
  }

  const { night, values, errors } = validateBooking(input);
  if (night && !nightOpen(night)) return res.status(403).json({ message: 'Bookings for this night have closed. WhatsApp us to check for entry.' });
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Please check the highlighted parts.', errors });

  if (inFlight.has(values.utr)) return res.status(409).json({ message: 'This booking is already being submitted.' });
  inFlight.add(values.utr);
  try {
    const all = await store.list('afterPartyBookings');
    // Same person submitting twice (double tap / refresh): return the first one.
    const same = all.find((r) => r.utr === values.utr && r.phone === values.phone && r.nightSlug === night.slug);
    if (same) return res.status(200).json({ ok: true, ref: same.ref, amount: Number(same.amount), duplicate: true });
    // A transaction ID can only pay for one booking or registration.
    const others = [
      ...all,
      ...(await store.list('workshopRegistrations').catch(() => [])),
      ...(await store.list('onSpotRegistrations').catch(() => [])),
    ];
    if (others.some((r) => r.utr === values.utr && r.status !== PARTY_STATUS.cancelled && r.status !== REG_STATUS.cancelled)) {
      return res.status(409).json({
        message: 'This UPI transaction ID has already been used for another booking. Please check it, or WhatsApp us if you think this is a mistake.',
        errors: { utr: 'This transaction ID has already been used.' },
      });
    }

    const now = new Date().toISOString();
    const price = pricePerPerson();
    const booking = {
      ref: afterPartyRef(),
      createdAt: now,
      night: night.name,
      nightDate: night.date,
      name: values.name,
      phone: values.phone,
      email: values.email,
      people: String(values.people),
      attendees: values.attendees,
      pricePerPerson: String(price),
      amount: String(price * values.people),
      utr: values.utr,
      status: PARTY_STATUS.pending,
      notes: '',
      updatedAt: now,
      updatedBy: '',
      nightSlug: night.slug,
      source: sourceFrom(input),
      screenshot: values.screenshot,
    };
    await store.insert('afterPartyBookings', booking);

    const mail = await sendMail({ to: booking.email, ...afterPartyReceivedEmail(booking, night) });
    const organiser = organiserEmail();
    if (organiser) await sendMail({ to: organiser, ...afterPartyOrganiserEmail(booking, night), fromName: 'Poppin website' });

    return res.status(201).json({ ok: true, ref: booking.ref, amount: Number(booking.amount), emailSent: mail.sent });
  } catch (error) {
    console.error('after-party booking error:', error.message);
    return res.status(500).json({ message: 'We couldn’t save your booking. Please try again or WhatsApp us with your transaction ID.' });
  } finally {
    inFlight.delete(values.utr);
  }
}
