// Brand kits: confirmed vendors send their logo, tagline, description, photos
// and owner photo through a private link. Approved kits appear on the website
// line-up (/lineup).

export const BRAND_KIT = {
  deadline: '2026-12-19',
  deadlineLabel: 'Saturday, 19 December',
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
