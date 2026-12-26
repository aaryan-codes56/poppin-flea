// Poppin After Party at Cafe The Cartel: house music by DR34M$ on 26 Dec and
// 31st Night. Details come from the posters (Satvika Celebration welcomes you;
// an event by Garda Patna and Poppin). Bookings are paid by UPI, then checked
// and confirmed by the team in the admin.
import { WINTER_CARNIVAL as E } from './event';

export const AFTER_PARTY = {
  name: 'Poppin After Party',
  dj: 'DR34M$',
  presentedBy: 'Satvika Celebration',
  organisers: ['Garda Patna', 'Poppin'],
  venue: E.venue,
  // Turn bookings on or off for both nights at once.
  bookingOpen: true,
  maxPeople: 10,
  // Booking and query contacts from the 26 Dec poster.
  contacts: [
    { name: 'Krish', phone: '8709294143', display: '87092 94143' },
    { name: 'Kundan', phone: '9341019857', display: '93410 19857' },
  ],
  // Early-bird price for now; set earlyBird: false to charge the full price.
  // Raised from ₹199 to ₹299 on 26 Dec 2026. Each booking stores the price it
  // was made at, so earlier bookings keep their ₹199 amounts.
  price: { full: 799, earlyBird: 299 },
  earlyBird: true,
  nights: [
    {
      slug: 'house-26-dec',
      name: 'House After Party',
      tagline: 'Flea’s closed. House is open.',
      date: '2026-12-26',
      dateLabel: 'Saturday, 26 December',
      dayLabel: 'Sat',
      dayNum: '26',
      time: 'From 6 PM',
      timeStart: '18:00',
      poster: { src: '/after-party/house-26-dec.jpg', width: 900, height: 1800 },
      accent: 'red',
    },
    {
      slug: 'nye-31-dec',
      name: '31st Night',
      tagline: 'Don’t make plans yet.',
      date: '2026-12-31',
      dateLabel: 'Thursday, 31 December',
      dayLabel: 'Thu',
      dayNum: '31',
      // The poster says "Coming soon": no time announced yet.
      time: 'Time to be announced',
      timeStart: null,
      poster: { src: '/after-party/nye-31-dec.jpg', width: 900, height: 1800 },
      accent: 'gold',
    },
  ],
};

// Payments go to this UPI (QR sent by the team on 25 Dec 2026).
export const AFTER_PARTY_PAYMENT = {
  upiId: '8863836430@sbi',
  payeeName: 'Sarwagya Sharan Singh',
  qr: '/after-party/upi-qr.png',
  qrWidth: 847,
  qrHeight: 1280,
};

export const PARTY_STATUS = {
  pending: 'Pending verification',
  confirmed: 'Confirmed',
  notFound: 'Payment not found',
  cancelled: 'Cancelled',
};
export const PARTY_STATUSES = Object.values(PARTY_STATUS);

export function nightBySlug(slug) {
  return AFTER_PARTY.nights.find((n) => n.slug === slug) || null;
}

export function pricePerPerson() {
  return AFTER_PARTY.earlyBird ? AFTER_PARTY.price.earlyBird : AFTER_PARTY.price.full;
}

export function partyTotal(people) {
  const n = Math.max(0, Math.floor(Number(people) || 0));
  return n * pricePerPerson();
}

// Bookings for a night stay open until the end of that day (IST).
export function nightOpen(night, now = new Date()) {
  if (!AFTER_PARTY.bookingOpen || !night || night.closed) return false;
  return now.getTime() < new Date(`${night.date}T23:59:00+05:30`).getTime();
}

// WhatsApp / call links for the after-party contacts.
export const partyWhatsApp = (contact, message) => `https://wa.me/91${contact.phone}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
export const partyTel = (contact) => `tel:+91${contact.phone}`;
export const partyContactsText = () => AFTER_PARTY.contacts.map((c) => `${c.name} ${c.display}`).join(' or ');

// True while at least one night can still be booked online.
export const partyBookingOpen = (now = new Date()) => AFTER_PARTY.bookingOpen && AFTER_PARTY.nights.some((n) => nightOpen(n, now));
