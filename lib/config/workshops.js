// Poppin × Brew & Brush workshops: single source of truth.
// Cartel workshop details come from Brew & Brush's own registration forms
// (date, venue, time, prices, questions). Bailey Square workshops have no
// dates yet, so they are listed without registration.

export const PARTNER = {
  name: 'Brew & Brush',
  tagline: 'workshop | patna',
  logo: '/workshops/brew-brush-logo.png', // taupe, for light backgrounds
  logoLight: '/workshops/brew-brush-logo-cream.png', // cream, for dark backgrounds
  logoRatio: 1200 / 271,
};

// Payments go straight to Brew & Brush's UPI (same QR as their Google Forms).
export const WORKSHOP_PAYMENT = {
  upiId: 'ashwika0507@okicici',
  payeeName: 'Ashwika Singh',
  qr: '/workshops/upi-qr.jpg',
};

export const AGE_GROUPS = ['14-18', '18-24', '24-30', '30 onwards'];
export const MAX_ONLINE_SEATS = 6; // the forms offer "6+": bigger groups message us

// Turn online registration on or off for every workshop at once.
export const WORKSHOP_REGISTRATION_OPEN = true;

export const CARTEL = {
  name: 'Cafe The Cartel',
  area: 'Lodipur, Patna',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Cafe+The+Cartel+Vidyapati+Marg+Lodipur+Patna',
};

export const WORKSHOPS = [
  {
    slug: 'clay-polaroid-frame',
    name: 'Polaroid Clay Frame Workshop',
    sheetName: 'Clay Polaroid Frame Making Workshop',
    kicker: 'Clay · keepsake',
    description:
      'Turn your favourite memories into little keepsakes! Create and decorate your very own clay Polaroid frame with fun colours, textures and embellishments.',
    date: '2026-12-24',
    dateLabel: 'Thursday, 24 December',
    dayLabel: 'Thu',
    dayNum: '24',
    time: '1 PM onwards',
    venue: CARTEL,
    // All seats taken (Brew & Brush closed registrations on 23 Dec).
    soldOut: true,
    price: { single: 299, couple: 499 },
    poster: { src: '/workshops/posters/clay-polaroid-frame.jpg', width: 900, height: 1100 },
    accent: 'yellow',
    photos: null,
  },
  {
    slug: 'vision-board',
    name: 'Vision Board Workshop',
    sheetName: 'Vision Board Making Workshop',
    kicker: 'Collage · manifest',
    description:
      'Dream it, plan it, create it! Put together a personalised vision board filled with your goals, aspirations and everything you want to manifest for the year ahead. ✨',
    date: '2026-12-25',
    dateLabel: 'Friday, 25 December',
    dayLabel: 'Fri',
    dayNum: '25',
    time: '1 PM onwards',
    venue: CARTEL,
    // Registrations closed early by the team on 25 Dec.
    closed: true,
    price: { single: 199, couple: 349 },
    poster: { src: '/workshops/posters/vision-board.jpg', width: 897, height: 1100 },
    accent: 'teal',
    // The Google Form asks for these; we print them for your board.
    photos: { min: 1, max: 10, label: 'Upload preferred pictures for the vision board' },
  },
];

export function workshopBySlug(slug) {
  return WORKSHOPS.find((w) => w.slug === slug) || null;
}

// Pairs are charged at the couple price, a leftover seat at the single price.
export function priceFor(workshop, seats) {
  const n = Math.max(0, Math.floor(Number(seats) || 0));
  const pairs = Math.floor(n / 2);
  const singles = n % 2;
  return { pairs, singles, total: pairs * workshop.price.couple + singles * workshop.price.single };
}

export function priceBreakdown(workshop, seats) {
  const { pairs, singles, total } = priceFor(workshop, seats);
  const parts = [];
  if (pairs) parts.push(`${pairs} × couple (₹${workshop.price.couple})`);
  if (singles) parts.push(`${singles} × single (₹${workshop.price.single})`);
  return { text: parts.join(' + '), total };
}

// Registration stays open until the workshop starts (1 PM IST on the day).
// Close one early with soldOut: true (every seat taken) or closed: true.
export function registrationOpen(workshop, now = new Date()) {
  if (!WORKSHOP_REGISTRATION_OPEN || !workshop || workshop.soldOut || workshop.closed) return false;
  const close = new Date(`${workshop.date}T13:00:00+05:30`).getTime();
  return now.getTime() < close;
}

// Label shown in place of the Register button once registration has closed
// (the same for sold-out and closed workshops, as asked on 25 Dec).
export function closedLabel() {
  return 'Registration closed';
}

// Statuses shown in the admin and written to the sheet.
export const REG_STATUS = {
  pending: 'Pending verification',
  confirmed: 'Confirmed',
  notFound: 'Payment not found',
  cancelled: 'Cancelled',
};
export const REG_STATUSES = Object.values(REG_STATUS);

// On-spot registration at the carnival desk: pay by cash or UPI there, then
// fill in the form (a receipt is emailed). Priced per person. Stored in the main sheet (tab
// "On-spot Registrations"), not the sheet shared with Brew & Brush.
export const ON_SPOT = {
  open: false, // turned off by the team on 25 Dec 2026
  closesAt: '2026-12-25T23:59:00+05:30',
  maxSeats: 10,
  events: [
    {
      slug: 'shell-mirror',
      name: 'Shell Mirror Making',
      price: 199,
      description: 'Give a mirror a coastal makeover with pretty shells and pearl accents.',
      accent: 'teal',
    },
    {
      slug: 'face-painting',
      name: 'Face Painting',
      price: 99,
      description: 'Get a festive design painted on, right there at the carnival.',
      accent: 'yellow',
    },
  ],
};
export const PAYMENT_METHODS = ['Cash', 'UPI'];
// Paid live at the desk, so there is nothing to verify: entries are saved as
// Paid, and the team can cancel one entered by mistake.
export const ONSPOT_STATUS = { paid: 'Paid', cancelled: 'Cancelled' };

export function onSpotEvent(slug) {
  return ON_SPOT.events.find((e) => e.slug === slug) || null;
}

export function onSpotOpen(now = new Date()) {
  return ON_SPOT.open && now.getTime() < new Date(ON_SPOT.closesAt).getTime();
}

// Coming up at Bailey Square Mall (no dates or registration yet).
export const BAILEY = {
  name: 'Bailey Square Mall',
  area: 'Patna',
  workshops: [
    { n: '01', name: 'Phone Charm Making', description: 'Create a cute, personalised phone charm using colourful beads, strings and fun little details.' },
    { n: '02', name: 'Stone Painting', description: 'Turn simple stones into tiny works of art with your own colours, patterns and designs.' },
    { n: '03', name: 'Mirror Shell Decoration', description: 'Give your mirror a coastal-inspired makeover with pretty shells and pearl accents.' },
    { n: '04', name: 'Pot Painting', description: 'Paint and personalise your very own pot with playful patterns, colours and creative designs.', kids: true },
    { n: '05', name: 'Nail Art Workshop', description: 'Explore fun nail-art designs using colours, delicate details and decorative accessories.' },
    { n: '06', name: 'Bracelet Making', description: 'Make a bracelet that’s uniquely yours with colourful beads, charms and alphabet beads.', kids: true },
    { n: '07', name: 'Mini Canvas Painting', description: 'Create a mini masterpiece on canvas, perfect for adding a little handmade art to your space.' },
    { n: '08', name: 'Hair Brush Decoration', description: 'Add a personal touch to hair brushes and accessories with beads, charms and embellishments.' },
    { n: '09', name: 'Candle Making', description: 'Design your own scented candle with wax, colour and pretty dried-flower details.' },
    { n: '10', name: 'Clay Frame Decoration', description: 'Decorate a photo frame with cute, colourful clay creations and make a keepsake of your own.', kids: true },
  ],
};

// Photos from earlier Brew & Brush workshops (public/workshops/past).
export const PAST_WORKSHOP_PHOTOS = [
  { src: '/workshops/past/bb-01.jpg', width: 960, height: 1280, alt: 'Three guests holding up their finished clay flower frames' },
  { src: '/workshops/past/bb-02.jpg', width: 720, height: 1280, alt: 'Guests shaping colourful air-dry clay at a café table' },
  { src: '/workshops/past/bb-04.jpg', width: 960, height: 1280, alt: 'Clay-decorated mirrors in progress with bags of coloured clay' },
  { src: '/workshops/past/bb-16.jpg', width: 1050, height: 1400, alt: 'Two guests showing their rhinestone art cards' },
  { src: '/workshops/past/bb-05.jpg', width: 960, height: 1280, alt: 'A hand-painted rose vine on a round mirror' },
  { src: '/workshops/past/bb-12.jpg', width: 720, height: 1280, alt: 'Hand-painted tulip and mermaid tote bags' },
  { src: '/workshops/past/bb-08.jpg', width: 960, height: 1280, alt: 'Handmade beaded earrings displayed on playing cards' },
  { src: '/workshops/past/bb-03.jpg', width: 720, height: 1280, alt: 'Mug-decorating kits with red ribbons and rhinestones' },
  { src: '/workshops/past/bb-11.jpg', width: 720, height: 1280, alt: 'A guest painting a red star on a canvas tote bag' },
  { src: '/workshops/past/bb-06.jpg', width: 960, height: 1280, alt: 'Earring-making station with charms, beads and marigolds' },
  { src: '/workshops/past/bb-13.jpg', width: 720, height: 1280, alt: 'A guest painting pink lettering on a tote bag' },
  { src: '/workshops/past/bb-09.jpg', width: 960, height: 1280, alt: 'A table of finished earrings on playing cards' },
  { src: '/workshops/past/bb-07.jpg', width: 720, height: 1280, alt: 'Guests decorating glass mugs with paper umbrellas' },
  { src: '/workshops/past/bb-14.jpg', width: 960, height: 1280, alt: '“Poke a Prize” game board next to an instant camera' },
  { src: '/workshops/past/bb-10.jpg', width: 960, height: 1280, alt: 'Pink and blue beaded earrings on playing cards' },
  { src: '/workshops/past/bb-15.jpg', width: 720, height: 1280, alt: 'Painting a Spider-Man design at a workshop table' },
].map((p) => ({ ...p, caption: p.alt }));
