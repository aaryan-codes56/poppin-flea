import { WINTER_CARNIVAL as E } from '../config/event';
import { CONTACT } from '../config/site';

const V = E.venue;

export const FAQS = [
  {
    q: 'What is Poppin Winter Carnival?',
    a: `${E.fullName} is Patna’s biggest flea market event, this Christmas & New Year week. Expect shopping, food, lifestyle brands, unique finds and a whole lot of festive vibes.`,
  },
  {
    q: 'When is the event?',
    a: `Over three days: ${E.dateLabelLong}. Daily timings will be announced officially.`,
  },
  {
    q: 'Where will it take place?',
    a: `At ${V.name}, ${V.address} (${V.landmark}), the home of Poppin Christmas 2025.`,
  },
  {
    q: 'Is the venue confirmed?',
    a: `Yes. The venue is ${V.name}, Patna. Daily timings will be announced officially on @poppinflea and on this website.`,
  },
  {
    q: 'How can I book a stall?',
    a: `Stall pre-bookings are open. Fill in the stall enquiry form on this site, call ${CONTACT.phone}, or message us on WhatsApp. The team will get back to you with availability and details.`,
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
    a: 'Yes. Limited stalls are available, so we recommend enquiring early. Submitting the form is an enquiry; your stall is confirmed only once the Poppin team confirms it with you.',
  },
  {
    q: 'What can visitors expect?',
    a: 'Shopping from independent businesses, fashion and lifestyle brands, food and refreshments, handmade products, unique finds and festive Christmas and New Year vibes.',
  },
  {
    q: 'Can I reserve a table?',
    a: 'Yes. Table reservations are free this year. Book a 45-minute slot between 4 PM and 9 PM on 23, 24 or 25 December at poppinflea.in/book and you’ll get an instant confirmation by email.',
  },
  {
    q: 'Where can I get updates?',
    a: `On Instagram at ${CONTACT.instagramHandle}, in the Updates section on this website, or by subscribing to Poppin event updates by email.`,
  },
  {
    q: 'What are the stall prices and sizes?',
    a: 'Stall pricing, sizes and inclusions are shared by the team when you enquire. They will also be published here once finalised.',
  },
];
