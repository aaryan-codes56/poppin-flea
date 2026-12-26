// Email sending. In development emails are rendered and logged, never sent,
// unless EMAIL_DRIVER=smtp is set explicitly.

import nodemailer from 'nodemailer';
import { escapeHtml as h } from './validate';
import { CONTACT, SITE } from '../config/site';
import { WINTER_CARNIVAL as E, VENUE_TBA_LABEL, venueText } from '../config/event';
import { dateLong, slotLabel } from '../config/tableBooking';
import { partyContactsText } from '../config/afterParty';

export function emailDriver() {
  const explicit = process.env.EMAIL_DRIVER;
  if (explicit === 'smtp' || explicit === 'log') return explicit;
  return process.env.NODE_ENV === 'production' ? 'smtp' : 'log';
}

export function emailConfigured() {
  return emailDriver() === 'log' || Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

let transporter = null;
function getTransport() {
  if (transporter) return transporter;
  transporter =
    emailDriver() === 'smtp'
      ? nodemailer.createTransport({
          service: 'gmail',
          auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        })
      : nodemailer.createTransport({ jsonTransport: true });
  return transporter;
}

export const outbox = []; // last few logged emails (dev only), handy for tests

// Never throws: email failure must not break a booking or enquiry.
export async function sendMail({ to, subject, html, replyTo, fromName = 'Poppin', attachments }) {
  if (!to) return { sent: false, reason: 'no-recipient' };
  if (emailDriver() === 'smtp' && !(process.env.EMAIL_USER && process.env.EMAIL_PASS)) {
    return { sent: false, reason: 'not-configured' };
  }
  try {
    const from = `"${fromName}" <${process.env.EMAIL_USER || 'no-reply@poppinflea.in'}>`;
    await getTransport().sendMail({ from, to, subject, html, replyTo, ...(attachments?.length ? { attachments } : {}) });
    if (emailDriver() === 'log') {
      outbox.unshift({ to, subject, at: new Date().toISOString() });
      outbox.length = Math.min(outbox.length, 20);
      console.info(`[email:log] to=${to} subject="${subject}"`);
    }
    return { sent: true };
  } catch (err) {
    console.error('Email sending failed:', err.message);
    return { sent: false, reason: 'error' };
  }
}

export function organiserEmail() {
  return process.env.ORGANISER_EMAIL || process.env.EMAIL_USER || null;
}

// ---------- Layout ----------
function layout(inner) {
  return `<!doctype html><html><body style="margin:0;background:#f6efe3;font-family:Arial,Helvetica,sans-serif;color:#2a1a1d">
  <div style="max-width:600px;margin:0 auto;padding:24px">
    <div style="background:#4a0d1a;border-radius:16px 16px 0 0;padding:20px 28px;color:#f6efe3">
      <div style="font-size:22px;font-weight:bold;letter-spacing:.5px;color:#f4d92f">POPPIN’</div>
      <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.8">${h(E.fullName)}</div>
    </div>
    <div style="background:#fffaf2;border-radius:0 0 16px 16px;padding:28px;border:1px solid #ead9c0;border-top:0">${inner}</div>
    <p style="text-align:center;font-size:12px;color:#7a6560;margin-top:16px">
      Call / WhatsApp ${h(CONTACT.phone)} · Instagram ${h(CONTACT.instagramHandle)} · <a href="${SITE.url}" style="color:#7a1f2e">${h(SITE.url.replace(/^https?:\/\//, ''))}</a>
    </p>
  </div></body></html>`;
}

function refBox(label, ref) {
  return `<div style="background:#f6efe3;border:1px dashed #c9a24a;border-radius:12px;padding:14px 18px;margin:20px 0">
    <div style="font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#7a6560">${h(label)}</div>
    <div style="font-size:22px;font-weight:bold;color:#4a0d1a;letter-spacing:1px">${h(ref)}</div></div>`;
}

function rows(pairs) {
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">${pairs
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#7a6560;width:40%;vertical-align:top">${h(k)}</td><td style="padding:6px 0">${h(v)}</td></tr>`
    )
    .join('')}</table>`;
}

// ---------- Vendor enquiry emails ----------
export function vendorConfirmationEmail(enq) {
  return {
    subject: `We’ve got your stall enquiry — ${enq.ref} · ${E.fullName}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Thanks, ${h(enq.contactName)}! 🎄</h1>
      <p>We’ve received the stall enquiry for <strong>${h(enq.brandName)}</strong> at ${h(E.fullName)}.</p>
      ${refBox('Enquiry reference', enq.ref)}
      <p><strong>What happens next:</strong> the Poppin team will review your enquiry and contact you on <strong>${h(enq.phone)}</strong> with availability and stall details.</p>
      <p style="background:#fff3cd;border-radius:8px;padding:10px 14px;font-size:13px">This is an enquiry, not a confirmed booking. Your stall is confirmed only once the Poppin team confirms it with you.</p>
      ${rows([
        ['Event', `${E.dateLabelLong}`],
        ['Venue', venueText()],
        ['Timings', E.timings || ''],
        ['Category', enq.category],
        ['Stall preference', enq.stallPreference],
      ])}
      <p style="margin-top:20px">Questions? Call or WhatsApp <strong>${h(CONTACT.phone)}</strong> and quote your reference.</p>
      <p>See you at the carnival,<br><strong>Team Poppin</strong></p>`),
  };
}

export function vendorOrganiserEmail(enq) {
  return {
    subject: `New stall enquiry ${enq.ref}: ${enq.brandName} (${enq.category})`,
    html: layout(`
      <h1 style="font-size:20px;margin:0 0 12px;color:#4a0d1a">New stall enquiry</h1>
      ${refBox('Reference', enq.ref)}
      ${rows([
        ['Brand', enq.brandName],
        ['Contact', enq.contactName],
        ['Phone', enq.phone],
        ['Email', enq.email],
        ['Instagram', enq.instagram ? `@${enq.instagram}` : ''],
        ['Category', enq.category],
        ['Stall preference', enq.stallPreference],
        ['Products / services', enq.description],
        ['Requirements', enq.requirements],
        ['Source', enq.source],
      ])}
      <p style="margin-top:16px">Manage it in the admin dashboard → Vendor enquiries.</p>`),
    replyTo: enq.email,
  };
}

// ---------- Table booking emails (copy preserved from the original system) ----------
export function bookingReceivedEmail({ refId, name, date, timeSlot, area, adults, children, transactionId, total, queriesPhone }) {
  return {
    subject: `Booking Received - #${refId} - PoppinFlea`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Booking request received ⏳</h1>
      <p>Hi ${h(name)},</p><p>We have received your booking request.</p>
      ${refBox('Reference ID · Pending verification', `#${refId}`)}
      <p>We will verify your payment (Transaction ID: ${h(transactionId || 'N/A')}) within <strong>12–15 hours</strong>. Once verified, you will receive a final confirmation email.</p>
      ${rows([
        ['Date', date],
        ['Time', timeSlot],
        ['Area', area],
        ['Guests', `${adults} Adults, ${children} Children`],
        ['Total amount', `Rs. ${total}`],
      ])}
      <p style="margin-top:16px;font-size:13px;color:#7a6560">For any queries: ${h(queriesPhone)}</p>`),
  };
}

export function bookingConfirmedEmail({ refId, name, date, timeSlot, area, adults, children, venue, queriesPhone, paid = false }) {
  return {
    subject: `🎉 Table confirmed for ${dateLong(date).split(' (')[0]} - #${refId} - Poppin Winter Carnival`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Your table is reserved${name ? `, ${h(name)}` : ''}! 🎄</h1>
      <p>Your table at <strong>${h(E.fullName)}</strong> is confirmed. We can't wait to host you!</p>
      ${refBox('Reference ID', `#${refId}`)}
      ${rows([
        ['Date', dateLong(date)],
        ['Time', slotLabel(timeSlot)],
        ['Area', area],
        ['Guests', `${adults} adult${Number(adults) === 1 ? '' : 's'}${Number(children) ? `, ${children} child${Number(children) === 1 ? '' : 'ren'}` : ''}`],
        ['Venue', venue.name ? `${venue.name}, ${venue.address}` : VENUE_TBA_LABEL],
      ])}
      ${venue.mapUrl ? `<p><a href="${h(venue.mapUrl)}" style="display:inline-block;background:#f4d92f;color:#2a1a1d;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">📍 Get directions</a></p>` : ''}
      ${paid ? `<h3 style="color:#4a0d1a">About your payment</h3>
      <p>The total amount you paid will be <strong>fully reimbursed in your final bill</strong>. Collect your voucher from the <strong>Reception at the entry gate</strong> when you arrive.</p>` : `<p>There's nothing to pay to reserve your table. Just show this email (or your reference number) at the entrance.</p>`}
      <h3 style="color:#4a0d1a">Table time</h3>
      <ul><li>Your table is reserved for <strong>45 minutes</strong></li><li>We give a <strong>15-minute buffer</strong> for small delays</li><li>Please arrive on time so you get the best experience!</li></ul>
      <p>Poppin gets packed, so this helps us keep the vibe smooth for everyone 💃🕺</p>
      <p>Can't make it? Please call or WhatsApp <strong>${h(queriesPhone)}</strong> so we can give your table to someone else.</p>
      <p><strong>See you at Poppin — let's make it fun! ✨</strong><br>Cheers, Team Poppin</p>
      <p style="font-size:12px;color:#7a6560;border-top:1px solid #ead9c0;padding-top:12px;margin-top:20px">Full terms: <a href="${SITE.url}/terms" style="color:#7a1f2e">${h(SITE.url.replace(/^https?:\/\//, ''))}/terms</a> · Queries: ${h(queriesPhone)}</p>`),
  };
}

export function bookingCancelledEmail({ refId, name, queriesPhone, paid = false }) {
  return {
    subject: `Table booking cancelled - #${refId || 'N/A'} - Poppin`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Booking cancelled</h1>
      <p>Hi ${h(name)},</p>
      <p>We're sorry, but your table reservation at ${h(E.fullName)} has been cancelled.</p>
      ${refBox('Reference ID', `#${refId || 'N/A'}`)}
      ${paid ? `<p style="color:#9a5b00;font-weight:bold">If you have already made the payment, please contact us immediately at ${h(queriesPhone)}.</p>` : `<p>If you think this is a mistake, or you'd like another slot, call or WhatsApp ${h(queriesPhone)}.</p>`}
      <p>We hope to see you another time!</p>`),
  };
}

function kitButton(link, label) {
  return `<p style="margin:22px 0"><a href="${h(link)}" style="display:inline-block;background:#f4d92f;color:#2a1a1d;padding:13px 22px;border-radius:999px;text-decoration:none;font-weight:bold">${h(label)}</a></p>`;
}
const KIT_LIST = `<ul style="line-height:1.8;padding-left:18px">
  <li>Your <strong>logo</strong> (if you have one)</li>
  <li>Your <strong>tagline or quote</strong> (optional)</li>
  <li>A short <strong>description</strong> of your brand</li>
  <li><strong>5 photos</strong> of your products or stall</li>
  <li>A <strong>photo of the brand owner</strong></li>
</ul>`;

export function brandKitRequestEmail({ contactName, brandName, link, deadlineLabel, reminder = false }) {
  return {
    subject: reminder
      ? (deadlineLabel ? `Reminder: your Poppin brand kit is due ${deadlineLabel} — ${brandName}` : `Reminder: please send your Poppin brand kit — ${brandName}`)
      : `Let’s feature ${brandName} at ${E.fullName}! 🎄`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">${reminder ? 'Quick reminder' : 'You’re on the line-up!'}${contactName ? `, ${h(contactName)}` : ''} ✨</h1>
      <p>${reminder ? `We haven’t received the brand kit for <strong>${h(brandName)}</strong> yet.` : `Your stall for <strong>${h(brandName)}</strong> at ${h(E.fullName)} is confirmed, and we’d love to show your brand on the Poppin website and Instagram before the carnival.`}</p>
      <p>It takes about 5 minutes from your phone. We need:</p>
      ${KIT_LIST}
      ${kitButton(link, reminder ? 'Upload my brand kit' : 'Share my brand kit')}
      <p>${deadlineLabel ? `Please send it by <strong>${h(deadlineLabel)}</strong>.` : 'Please send it <strong>as soon as possible</strong> so we can feature you before the carnival.'} This link is private to your brand, so please don’t share it.</p>
      <p style="font-size:13px;color:#7a6560">Button not working? Copy this link: <br><a href="${h(link)}" style="color:#7a1f2e;word-break:break-all">${h(link)}</a></p>
      <p>Questions? Call or WhatsApp <strong>${h(CONTACT.phone)}</strong>.</p>
      <p>See you at the carnival,<br><strong>Team Poppin</strong></p>`),
  };
}

export function brandKitChangesEmail({ contactName, brandName, link, note }) {
  return {
    subject: `Small update needed on your Poppin brand kit — ${brandName}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Almost there${contactName ? `, ${h(contactName)}` : ''}!</h1>
      <p>Thanks for sending the brand kit for <strong>${h(brandName)}</strong>. Before it goes live, could you make one change?</p>
      <div style="background:#f6efe3;border-left:4px solid #c9a24a;border-radius:8px;padding:12px 16px;margin:16px 0;white-space:pre-wrap">${h(note)}</div>
      ${kitButton(link, 'Update my brand kit')}
      <p>Your earlier answers and photos are saved, so you only need to change what’s mentioned above.</p>
      <p>Thanks,<br><strong>Team Poppin</strong></p>`),
  };
}

export function brandKitLiveEmail({ contactName, brandName, pageUrl }) {
  return {
    subject: `${brandName} is now live on the Poppin line-up 🎉`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">You’re live${contactName ? `, ${h(contactName)}` : ''}! 🎉</h1>
      <p><strong>${h(brandName)}</strong> is now featured on the ${h(E.fullName)} line-up.</p>
      ${kitButton(pageUrl, 'See your brand page')}
      <p>Share the link on your Instagram and WhatsApp so your customers know where to find you on ${h(E.dateLabel)}.</p>
      <p>See you at the carnival,<br><strong>Team Poppin</strong></p>`),
  };
}

export function brandKitSubmittedOrganiserEmail({ ref, brandName, ownerName, photoCount, adminUrl }) {
  return {
    subject: `Brand kit received: ${brandName} (${ref})`,
    html: layout(`
      <h1 style="font-size:20px;margin:0 0 12px;color:#4a0d1a">New brand kit to review</h1>
      ${rows([
        ['Brand', brandName],
        ['Owner', ownerName],
        ['Photos', String(photoCount)],
        ['Reference', ref],
      ])}
      ${kitButton(adminUrl, 'Review in the dashboard')}`),
  };
}

// ---------- Poppin × Brew & Brush workshop emails ----------
function workshopRows(reg, w) {
  return rows([
    ['Workshop', w.name],
    ['When', `${w.dateLabel}, ${w.time}`],
    ['Where', `${w.venue.name}, ${w.venue.area}`],
    ['Seats', reg.seats],
    ['Amount', `₹${reg.amount}`],
    ['UPI transaction ID', reg.utr],
    ['Attendees', reg.attendees],
  ]);
}

export function workshopReceivedEmail(reg, w) {
  return {
    subject: `Registration received: ${w.name} · ${reg.ref}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Thanks, ${h(reg.name)}! 🎨</h1>
      <p>We’ve received your registration for the <strong>Poppin × Brew &amp; Brush ${h(w.name)}</strong>.</p>
      ${refBox('Registration reference', reg.ref)}
      <p style="background:#fff3cd;border-radius:8px;padding:10px 14px;font-size:13px">We’re checking your payment now. Your seats are confirmed once it’s verified; we’ll let you know.</p>
      ${workshopRows(reg, w)}
      <p style="margin-top:20px">Questions? Call or WhatsApp <strong>${h(CONTACT.phone)}</strong> and quote your reference.</p>
      <p>See you there,<br><strong>Team Poppin × Brew &amp; Brush</strong></p>`),
  };
}

export function workshopConfirmedEmail(reg, w) {
  return {
    subject: `You’re in! ${w.name} on ${w.dateLabel} · ${reg.ref}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">You’re in, ${h(reg.name)}! ✨</h1>
      <p>Your payment is verified and your seats for the <strong>Poppin × Brew &amp; Brush ${h(w.name)}</strong> are confirmed.</p>
      ${refBox('Registration reference', reg.ref)}
      ${workshopRows(reg, w)}
      <p style="margin-top:20px">Show this email or your reference at the venue. Need directions? <a href="${w.venue.mapUrl}" style="color:#7a1f2e">Open in Google Maps</a>.</p>
      <p>See you there,<br><strong>Team Poppin × Brew &amp; Brush</strong></p>`),
  };
}

export function workshopPaymentIssueEmail(reg, w) {
  return {
    subject: `We couldn’t find your payment · ${w.name} · ${reg.ref}`,
    html: layout(`
      <h1 style="font-size:20px;margin:0 0 12px;color:#4a0d1a">Hi ${h(reg.name)}, quick check on your payment</h1>
      <p>We couldn’t match the UPI transaction ID <strong>${h(reg.utr)}</strong> to a payment for your <strong>${h(w.name)}</strong> registration.</p>
      <p>Please WhatsApp <strong>${h(CONTACT.phone)}</strong> a screenshot of the payment with your reference <strong>${h(reg.ref)}</strong> and we’ll sort it out.</p>
      <p>Team Poppin × Brew &amp; Brush</p>`),
  };
}

// `partner`: the copy for Brew & Brush, who can't open the Poppin dashboard,
// so it links to the shared registrations sheet instead (if there is one).
export function workshopOrganiserEmail(reg, w, { partner = false, sheetUrl = '' } = {}) {
  const button = partner
    ? sheetUrl
      ? kitButton(sheetUrl, 'Open the registrations sheet')
      : ''
    : kitButton(`${SITE.url}/admin`, 'Verify in the dashboard');
  return {
    subject: `New workshop registration: ${w.name} · ${reg.seats} seat${reg.seats === '1' ? '' : 's'} · ₹${reg.amount}`,
    html: layout(`
      <h1 style="font-size:20px;margin:0 0 12px;color:#4a0d1a">${partner ? 'New workshop registration' : 'New registration to verify'}</h1>
      ${refBox('Reference', reg.ref)}
      ${rows([
        ['Name', reg.name],
        ['Phone', reg.phone],
        ['Instagram', reg.instagram ? `@${reg.instagram}` : ''],
        ['Age groups', reg.ageGroups],
        ['Pictures', reg.photoCount !== '0' ? `${reg.photoCount} uploaded` : ''],
      ])}
      ${workshopRows(reg, w)}
      ${button}`),
  };
}

// ---------- On-spot workshop receipt ----------
// `copy`: the organiser's copy of the same receipt, so the team has the data.
export function onSpotReceiptEmail(reg, { copy = false } = {}) {
  const paidBy = reg.paymentMethod === 'UPI' ? `UPI · ${reg.utr}` : reg.paymentMethod;
  return {
    subject: copy
      ? `On-spot: ${reg.event} · ${reg.seats} × ₹${reg.pricePerPerson} = ₹${reg.amount} (${reg.paymentMethod}) · ${reg.ref}`
      : `Your receipt: ${reg.event} · Poppin × Brew & Brush · ${reg.ref}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">${copy ? 'On-spot registration' : `Thanks, ${h(reg.name)}! 🎨`}</h1>
      <p>${copy ? 'A new on-spot registration was taken at the carnival desk.' : `Here’s your receipt for <strong>${h(reg.event)}</strong> at the <strong>Poppin × Brew &amp; Brush</strong> workshop desk. A PDF copy is attached.`}</p>
      ${refBox('Receipt number', reg.ref)}
      ${rows([
        ['Activity', reg.event],
        ['Date', reg.eventDate],
        ['Name', reg.name],
        ['Phone', copy ? reg.phone : ''],
        ['Email', copy ? reg.email : ''],
        ['Attendees', reg.attendees],
        ['Seats', `${reg.seats} × ₹${reg.pricePerPerson}`],
        ['Amount paid', `₹${reg.amount}`],
        ['Paid by', paidBy],
      ])}
      ${copy ? kitButton(`${SITE.url}/admin`, 'Open the dashboard') : `<p style="margin-top:20px">Have fun! Questions? Call or WhatsApp <strong>${h(CONTACT.phone)}</strong>.</p><p>Team Poppin × Brew &amp; Brush</p>`}`),
  };
}

// ---------- Poppin After Party ----------
function partyRows(b, n) {
  return rows([
    ['Night', `${n.name} · ${n.dateLabel}`],
    ['Time', n.time],
    ['Where', `${E.venue.name}, ${E.venue.area}`],
    ['People', `${b.people} × ₹${b.pricePerPerson}`],
    ['Amount', `₹${b.amount}`],
    ['UPI transaction ID', b.utr],
    ['Attendees', b.attendees],
  ]);
}

export function afterPartyReceivedEmail(b, n) {
  return {
    subject: `Booking received: ${n.name} · ${n.dayNum} Dec · ${b.ref}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">Thanks, ${h(b.name)}! 🪩</h1>
      <p>We’ve received your booking for the <strong>Poppin ${h(n.name)}</strong> on ${h(n.dateLabel)} at ${h(E.venue.name)}.</p>
      ${refBox('Booking reference', b.ref)}
      <p style="background:#fff3cd;border-radius:8px;padding:10px 14px;font-size:13px">We’re checking your payment now and will confirm your booking in a while. You’ll get another email once it’s confirmed.</p>
      ${partyRows(b, n)}
      <p style="margin-top:20px">Questions? Call or WhatsApp <strong>${h(partyContactsText())}</strong> and quote your reference.</p>
      <p>See you on the dance floor,<br><strong>Team Poppin</strong></p>`),
  };
}

export function afterPartyConfirmedEmail(b, n) {
  return {
    subject: `You’re in! ${n.name} on ${n.dateLabel} · ${b.ref}`,
    html: layout(`
      <h1 style="font-size:22px;margin:0 0 12px;color:#4a0d1a">You’re in, ${h(b.name)}! ✨</h1>
      <p>Your payment is verified and your booking for the <strong>Poppin ${h(n.name)}</strong> is confirmed.</p>
      ${refBox('Booking reference', b.ref)}
      ${partyRows(b, n)}
      <p style="margin-top:20px">Show this email or your reference at the entry. Need directions? <a href="${E.venue.mapUrl}" style="color:#7a1f2e">Open in Google Maps</a>.</p>
      <p>Questions? Call or WhatsApp <strong>${h(partyContactsText())}</strong>.</p>
      <p>See you there,<br><strong>Team Poppin</strong></p>`),
  };
}

export function afterPartyPaymentIssueEmail(b, n) {
  return {
    subject: `We couldn’t find your payment · ${n.name} · ${b.ref}`,
    html: layout(`
      <h1 style="font-size:20px;margin:0 0 12px;color:#4a0d1a">Hi ${h(b.name)}, quick check on your payment</h1>
      <p>We couldn’t match the UPI transaction ID <strong>${h(b.utr)}</strong> to a payment of ₹${h(b.amount)} for your <strong>${h(n.name)}</strong> booking.</p>
      <p>Please WhatsApp <strong>${h(partyContactsText())}</strong> a screenshot of the payment with your reference <strong>${h(b.ref)}</strong> and we’ll sort it out.</p>
      <p>Team Poppin</p>`),
  };
}

export function afterPartyOrganiserEmail(b, n) {
  return {
    subject: `New after-party booking: ${n.name} ${n.dayNum} Dec · ${b.people} × ₹${b.pricePerPerson} = ₹${b.amount}`,
    html: layout(`
      <h1 style="font-size:20px;margin:0 0 12px;color:#4a0d1a">New booking to verify</h1>
      ${refBox('Reference', b.ref)}
      ${rows([
        ['Name', b.name],
        ['Phone', b.phone],
        ['Email', b.email],
      ])}
      ${partyRows(b, n)}
      ${b.screenshot ? `<p style="margin-top:12px">Payment screenshot: <a href="${h(b.screenshot.startsWith('http') ? b.screenshot : SITE.url + b.screenshot)}" style="color:#7a1f2e">open it</a></p>` : '<p style="margin-top:12px;color:#666">No payment screenshot attached.</p>'}
      ${kitButton(`${SITE.url}/admin`, 'Verify in the dashboard')}`),
  };
}
