// Poppin Winter Carnival 2026 — single source of truth.
// Every value here comes from the official announcement. Anything not yet
// announced is `null` and the UI shows "To be announced".

export const WINTER_CARNIVAL = {
  slug: 'winter-carnival',
  name: 'Poppin Winter Carnival',
  edition: '2026',
  fullName: 'Poppin Winter Carnival 2026',
  headline: 'Patna’s biggest flea market event!',
  heroHeadline: 'Patna, get ready for the Winter Carnival!',
  heroSupport:
    'Three days of shopping, food, lifestyle brands, unique finds and unforgettable festive vibes.',
  returnLine: 'Poppin’ is back with a festive twist!',
  description:
    'This Christmas & New Year week, experience Patna’s biggest flea market event with shopping, food, lifestyle brands, unique finds and a whole lot of festive vibes!',

  // Dates (Asia/Kolkata). The countdown runs to the start of 23 December.
  timezone: 'Asia/Kolkata',
  startsAt: '2026-12-23T16:00:00+05:30', // doors open 4 PM on day 1
  // No fixed closing time (open from 4 PM onwards), so the countdown shows
  // "happening now" until the end of day 3.
  endsAt: '2026-12-25T23:59:59+05:30',
  startDate: '2026-12-23',
  endDate: '2026-12-25',
  days: [
    { iso: '2026-12-23', day: '23', weekday: 'Wednesday', short: 'Wed' },
    { iso: '2026-12-24', day: '24', weekday: 'Thursday', short: 'Thu' },
    { iso: '2026-12-25', day: '25', weekday: 'Friday', short: 'Fri' },
  ],
  dateLabel: '23–25 December 2026',
  dateLabelLong: '23, 24 and 25 December 2026',

  city: 'Patna',
  region: 'Bihar',
  locationLabel: 'Patna, Bihar',

  // Venue confirmed 13 Dec 2026: same venue as Poppin Christmas 2025.
  venue: {
    name: 'Cafe The Cartel',
    area: 'Vidyapati Marg, Patna',
    address: 'Vidyapati Marg, beside Vidyapati Bhawan, Lodipur, Patna, Bihar 800001',
    streetAddress: 'Vidyapati Marg, beside Vidyapati Bhawan, Lodipur',
    postalCode: '800001',
    landmark: 'Near Income Tax Golamber',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Cafe+The+Cartel+Vidyapati+Marg+Lodipur+Patna',
  },
  timings: '4 PM onwards', // every day; no fixed closing time
  timeStart: '16:00',
  timeEnd: null,

  stalls: {
    preBookingOpen: false, // keep in step with STALL_BOOKING_OPEN in site.js (closed 25 Dec 2026)
    limited: true,
    callout: 'Calling all businesses, brands & entrepreneurs!',
    pitch:
      'Want to showcase your brand, connect with new customers and be part of Patna’s most exciting carnival? This is your chance!',
    // Business details still to be confirmed by the organisers. Leave `null`
    // until confirmed; the site shows "Shared by the team on enquiry".
    price: null,
    dimensions: null,
    inclusions: null,
    power: null,
    paymentTerms: null,
    refundPolicy: null,
  },
};

export function isVenueAnnounced() {
  return Boolean(WINTER_CARNIVAL.venue && WINTER_CARNIVAL.venue.name);
}

export const VENUE_TBA_LABEL = 'Venue to be announced';

// "Cafe The Cartel, Vidyapati Marg, Patna" once announced, otherwise the TBA label.
export function venueText({ withArea = true } = {}) {
  if (!isVenueAnnounced()) return VENUE_TBA_LABEL;
  return withArea ? `${WINTER_CARNIVAL.venue.name}, ${WINTER_CARNIVAL.venue.area}` : WINTER_CARNIVAL.venue.name;
}

// Things visitors can expect. Only positioning from the official announcement.
export const EXPECTATIONS = [
  { key: 'brands', title: 'Discover unique brands', body: 'Independent labels and home-grown businesses from Patna and beyond, all in one place.' },
  { key: 'fashion', title: 'Fashion & lifestyle', body: 'Clothing, accessories, jewellery and lifestyle finds you won’t see on every high street.' },
  { key: 'local', title: 'Shop independent', body: 'Every purchase goes straight to a local maker, founder or small business.' },
  { key: 'food', title: 'Food & refreshments', body: 'Festive bites and drinks to keep you going between stalls.' },
  { key: 'handmade', title: 'Handmade finds', body: 'Crafted, small-batch and one-of-a-kind pieces, perfect for Christmas gifting.' },
  { key: 'festive', title: 'Festive vibes', body: 'Christmas and New Year week in Patna, with a whole lot of festive vibes.' },
];

// Categories shown on the vendor enquiry form and the carnival page.
export const VENDOR_CATEGORIES = [
  'Fashion & clothing',
  'Jewellery & accessories',
  'Beauty & skincare',
  'Food & beverages',
  'Bakery & desserts',
  'Home decor & fragrance',
  'Art & handmade',
  'Lifestyle & gifting',
  'Kids & toys',
  'Services & experiences',
  'Other',
];

export const STALL_PREFERENCES = [
  'Standard stall',
  'Food stall',
  'Pop-up / display table',
  'Not sure yet — please advise',
];

// True once the carnival is over (after its last day). The homepage hero, the
// footer and the homepage description switch to a "that's a wrap" message.
export function eventEnded(now = Date.now()) {
  return now > Date.parse(WINTER_CARNIVAL.endsAt);
}
