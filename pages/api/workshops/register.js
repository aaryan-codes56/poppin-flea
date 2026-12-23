// Public registration for the Poppin × Brew & Brush workshops at Cafe The Cartel.
// Payment is made by UPI to Brew & Brush first; the person then enters the UPI
// transaction ID (UTR) here. The organisers check it and confirm in the admin.
import { store } from '@/lib/server/store';
import { rateLimit, clientIp } from '@/lib/server/rateLimit';
import { clean, isEmail, normalisePhone, normaliseInstagram, body, LIMITS } from '@/lib/server/validate';
import { workshopRef, verifyWorkshopUploadToken } from '@/lib/server/tokens';
import { isWorkshopImageUrl } from '@/lib/server/media';
import { sendMail, organiserEmail, workshopReceivedEmail, workshopOrganiserEmail } from '@/lib/server/mailer';
import { AGE_GROUPS, MAX_ONLINE_SEATS, REG_STATUS, priceFor, registrationOpen, workshopBySlug } from '@/lib/config/workshops';

// UPI transaction IDs / UTRs are usually 12 digits; some apps show longer
// alphanumeric IDs, so accept 8–35 letters and digits (spaces and dashes removed).
export function normaliseUtr(v) {
  const s = String(v || '').replace(/[\s-]/g, '').toUpperCase();
  return /^[A-Z0-9]{8,35}$/.test(s) ? s : null;
}

export function validateRegistration(input) {
  const errors = {};
  const workshop = workshopBySlug(String(input.workshop || ''));
  const seats = Number.parseInt(input.seats, 10);
  const ages = Array.isArray(input.ageGroups) ? [...new Set(input.ageGroups.map(String))].filter((a) => AGE_GROUPS.includes(a)) : [];
  const v = {
    name: clean(input.name),
    attendees: clean(input.attendees, LIMITS.medium * 2),
    ageGroups: AGE_GROUPS.filter((a) => ages.includes(a)), // keep the form's order
    phone: normalisePhone(input.phone),
    email: clean(input.email, LIMITS.medium).toLowerCase(),
    instagram: normaliseInstagram(input.instagram),
    seats: Number.isInteger(seats) ? seats : 0,
    utr: normaliseUtr(input.utr),
    paidConfirm: input.paidConfirm === true || input.paidConfirm === 'true',
  };
  if (!workshop) errors.workshop = 'Please choose a workshop.';
  if (v.name.length < 2) errors.name = 'Please enter your name.';
  if (v.attendees.length < 2) errors.attendees = 'Please enter the name of everyone attending.';
  if (!v.ageGroups.length) errors.ageGroups = 'Please choose at least one age group.';
  if (!v.phone) errors.phone = 'Please enter a valid 10-digit Indian mobile number.';
  if (!v.email) errors.email = 'Please enter your email: your confirmation is sent there.';
  else if (!isEmail(v.email)) errors.email = 'Please enter a valid email address.';
  if (!v.instagram) errors.instagram = v.instagram === null ? 'That doesn’t look like an Instagram handle.' : 'Please enter your Instagram handle.';
  if (v.seats < 1 || v.seats > MAX_ONLINE_SEATS) errors.seats = `Please choose 1 to ${MAX_ONLINE_SEATS} seats.`;
  if (!v.utr) errors.utr = 'Please enter the UPI transaction ID (UTR) from your payment app: usually 12 digits.';
  if (!v.paidConfirm) errors.paidConfirm = 'Please confirm you have made the payment.';

  // Vision board: pictures uploaded earlier under a signed upload id.
  let photos = [];
  let uploadId = '';
  if (workshop?.photos) {
    uploadId = String(input.uploadId || '');
    const list = Array.isArray(input.photos) ? input.photos.map(String) : [];
    const valid = verifyWorkshopUploadToken(uploadId, String(input.uploadToken || ''));
    photos = valid ? [...new Set(list)].filter((u) => isWorkshopImageUrl(u, uploadId)) : [];
    if (photos.length < workshop.photos.min) errors.photos = 'Please upload at least one picture for your vision board.';
    else if (photos.length > workshop.photos.max) errors.photos = `Please upload at most ${workshop.photos.max} pictures.`;
  }
  return { workshop, values: v, photos, uploadId, errors };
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

// Extra people to notify about new registrations (e.g. Brew & Brush), comma-separated.
function partnerList() {
  const own = (organiserEmail() || '').trim().toLowerCase();
  return (process.env.WORKSHOP_NOTIFY_EMAIL || '')
    .split(',')
    .map((x) => x.trim())
    .filter((x, i, all) => x && isEmail(x) && x.toLowerCase() !== own && all.indexOf(x) === i);
}

function partnerSheetUrl() {
  const id = process.env.WORKSHOPS_SHEET_ID;
  return id && /^[A-Za-z0-9_-]{20,}$/.test(id) ? `https://docs.google.com/spreadsheets/d/${id}/edit` : '';
}

const inFlight = new Set();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  const input = body(req);
  if (clean(input.website)) return res.status(200).json({ ok: true, ref: 'PWS-RECEIVED' }); // honeypot

  if (!rateLimit(`ws-register:${clientIp(req)}`, 8, 10 * 60_000)) {
    return res.status(429).json({ message: 'Too many registrations from this connection. Please try again later or WhatsApp us.' });
  }

  const { workshop, values, photos, uploadId, errors } = validateRegistration(input);
  if (workshop && !registrationOpen(workshop)) {
    const message = workshop.soldOut
      ? 'Sorry, this workshop is full and registrations have closed.'
      : 'Registration for this workshop has closed. WhatsApp us to check for spots.';
    return res.status(403).json({ message });
  }
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Please check the highlighted parts.', errors });

  const amount = priceFor(workshop, values.seats).total;
  if (inFlight.has(values.utr)) return res.status(409).json({ message: 'This registration is already being submitted.' });
  inFlight.add(values.utr);
  try {
    const all = await store.list('workshopRegistrations');
    // Same person submitting twice (double tap / refresh): return the first one.
    const same = all.find((r) => r.utr === values.utr && r.phone === values.phone && r.workshopSlug === workshop.slug);
    if (same) return res.status(200).json({ ok: true, ref: same.ref, amount: Number(same.amount), duplicate: true });
    // A transaction ID can only pay for one registration.
    if (all.some((r) => r.utr === values.utr && r.status !== REG_STATUS.cancelled)) {
      return res.status(409).json({
        message: 'This UPI transaction ID has already been used for another registration. Please check it, or WhatsApp us if you think this is a mistake.',
        errors: { utr: 'This transaction ID has already been used.' },
      });
    }

    const now = new Date().toISOString();
    const reg = {
      ref: workshopRef(),
      createdAt: now,
      workshop: workshop.sheetName,
      workshopDate: workshop.date,
      name: values.name,
      attendees: values.attendees,
      ageGroups: values.ageGroups.join(', '),
      phone: values.phone,
      email: values.email,
      instagram: values.instagram,
      seats: String(values.seats),
      amount: String(amount),
      utr: values.utr,
      photoCount: String(photos.length),
      photos: photos.join(' '),
      status: REG_STATUS.pending,
      notes: '',
      updatedAt: now,
      updatedBy: '',
      workshopSlug: workshop.slug,
      uploadId,
      source: sourceFrom(input),
    };
    await store.insert('workshopRegistrations', reg);

    const mail = reg.email ? await sendMail({ to: reg.email, ...workshopReceivedEmail(reg, workshop) }) : { sent: false };
    const organiser = organiserEmail();
    if (organiser) await sendMail({ to: organiser, ...workshopOrganiserEmail(reg, workshop), fromName: 'Poppin website' });
    for (const to of partnerList()) {
      await sendMail({ to, ...workshopOrganiserEmail(reg, workshop, { partner: true, sheetUrl: partnerSheetUrl() }), fromName: 'Poppin website' });
    }

    return res.status(201).json({ ok: true, ref: reg.ref, amount, emailSent: mail.sent });
  } catch (error) {
    console.error('workshop registration error:', error.message);
    return res.status(500).json({ message: 'We couldn’t save your registration. Please try again or WhatsApp us with your transaction ID.' });
  } finally {
    inFlight.delete(values.utr);
  }
}
