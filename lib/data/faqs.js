import { WINTER_CARNIVAL as E, eventEnded } from '../config/event';
import { CONTACT, STALL_BOOKING_OPEN } from '../config/site';
import { TABLE_BOOKING } from '../config/tableBooking';

const V = E.venue;
// After 25 Dec the answers switch to the past tense.
const ENDED = eventEnded();

const ALL = [
  {
    q: 'What is Poppin Winter Carnival?',
    a: ENDED
      ? `${E.fullName} was Patna’s biggest flea market event of the Christmas & New Year week: shopping, food, lifestyle brands, workshops, unique finds and a whole lot of festive vibes. That’s a wrap for this year!`
      : `${E.fullName} is Patna’s biggest flea market event, this Christmas & New Year week. Expect shopping, food, lifestyle brands, unique finds and a whole lot of festive vibes.`,
  },
  {
    q: ENDED ? 'When was the event?' : 'When is the event?',
    a: ENDED ? `Over three days: ${E.dateLabelLong}.` : `Over three days: ${E.dateLabelLong}, from 4 PM onwards each day.`,
  },
  {
    q: ENDED ? 'Where did it take place?' : 'Where will it take place?',
    a: `At ${V.name}, ${V.address} (${V.landmark}), the home of Poppin Christmas 2025.`,
  },
  {
    q: 'Is the venue confirmed?',
    hideWhenEnded: true,
    a: `Yes. The venue is ${V.name}, Patna, and it’s open from 4 PM onwards on all three days.`,
  },
  {
    q: 'How can I book a stall?',
    a: STALL_BOOKING_OPEN
      ? `Stall pre-bookings are open. Fill in the stall enquiry form on this site, call ${CONTACT.phone}, or message us on WhatsApp. The team will get back to you with availability and details.`
      : `Stall bookings for the Winter Carnival are closed now that the carnival ${ENDED ? 'is over' : 'is live'}. Want a stall at the next Poppin? Call or WhatsApp ${CONTACT.phone} and we’ll let you know when bookings open.`,
  },
  {
    q: 'Who can apply for a stall?',
    a: 'Businesses, brands and entrepreneurs: fashion, jewellery, beauty, food, home decor, art, handmade, lifestyle and more. Every application is reviewed by the Poppin team.',
  },
  {
    q: 'How can I contact the organisers?',
    a: `Call or WhatsApp ${CONTACT.phone}, or DM ${CONTACT.instagramHandle} on Instagram.`,
  },
  {
    q: 'Are stalls limited?',
    a: STALL_BOOKING_OPEN
      ? 'Yes. Limited stalls are available, so we recommend enquiring early. Submitting the form is an enquiry; your stall is confirmed only once the Poppin team confirms it with you.'
      : 'Yes, stalls are limited. Bookings for this year’s carnival are closed; for future Poppin events, message us early to be first in line.',
  },
  {
    q: 'What can visitors expect?',
    hideWhenEnded: true,
    a: 'Shopping from independent businesses, fashion and lifestyle brands, food and refreshments, handmade products, unique finds and festive Christmas and New Year vibes.',
  },
  {
    q: 'Can I reserve a table?',
    hideWhenEnded: true,
    a: TABLE_BOOKING.enabled
      ? 'Yes. Table reservations are free this year. Book a 45-minute slot on 23, 24 or 25 December (slots start every hour, the first at 4 PM and the last at 9 PM) at poppinflea.in/book and you’ll get an instant confirmation by email.'
      : `Online table bookings are closed now. Seating at ${V.name} is on a walk-in basis; for questions, call or WhatsApp ${CONTACT.phone}.`,
  },
  {
    q: 'Where can I get updates?',
    a: `On Instagram at ${CONTACT.instagramHandle}, or in the Updates section on this website.`,
  },
  {
    q: 'What are the stall prices and sizes?',
    hideWhenEnded: true,
    a: 'Stall pricing, sizes and inclusions are shared by the team when you enquire. They will also be published here once finalised.',
  },
];

const visible = (f) => !(ENDED && f.hideWhenEnded);
export const FAQS = ALL.filter(visible);

// Pick FAQs by their position in the full list (hidden ones are skipped).
export function faqsAt(indices) {
  return indices.map((i) => ALL[i]).filter((f) => f && visible(f));
}
