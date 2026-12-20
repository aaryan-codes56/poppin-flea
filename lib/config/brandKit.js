// Brand kits: confirmed vendors send their logo, tagline, description, photos
// and owner photo through a private link. Approved kits appear on the website
// line-up (/lineup).

export const BRAND_KIT = {
  // Set both to a date (e.g. '2027-02-10' / 'Wednesday, 10 February') for a fixed
  // deadline. Left empty, vendors are asked to send it as soon as possible.
  deadline: null,
  deadlineLabel: null,
  photos: { min: 3, max: 5 },
  description: { min: 60, max: 700 },
  taglineMax: 120,
};

// Requested → Submitted → (Changes requested → Submitted) → Live
export const KIT_STATUSES = [
  { key: 'Requested', tone: 'info', hint: 'Link sent, waiting for the vendor' },
  { key: 'Submitted', tone: 'warn', hint: 'Ready for review' },
  { key: 'Changes requested', tone: 'bad', hint: 'Sent back to the vendor' },
  { key: 'Live', tone: 'good', hint: 'Showing on the website line-up' },
];

// Statuses in which the vendor can still edit their kit.
export const KIT_EDITABLE = ['Requested', 'Submitted', 'Changes requested'];
