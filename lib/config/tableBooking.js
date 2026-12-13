// Customer table bookings for Poppin Winter Carnival 2026 at Cafe The Cartel.
//
// - Live by default. Set NEXT_PUBLIC_TABLE_BOOKING_ENABLED=false to switch it off.
// - Free this year: no payment, price or UPI screenshot. Bookings are confirmed
//   instantly (subject to seating capacity). To bring paid bookings back, set
//   payment.required = true and pricePerGuest (the UPI QR flow still exists).

import { WINTER_CARNIVAL } from './event';
import { CONTACT } from './site';

export const TABLE_BOOKING = {
  enabled: process.env.NEXT_PUBLIC_TABLE_BOOKING_ENABLED !== 'false',
  edition: 'Poppin Winter Carnival 2026',
  venue: {
    name: WINTER_CARNIVAL.venue.name,
    address: WINTER_CARNIVAL.venue.address,
    mapUrl: WINTER_CARNIVAL.venue.mapUrl,
  },
  dates: [
    { value: '2026-12-23', label: 'Wed 23 Dec', long: 'Wednesday, 23 December 2026' },
    { value: '2026-12-24', label: 'Thu 24 Dec — Christmas Eve', long: 'Thursday, 24 December 2026 (Christmas Eve)' },
    { value: '2026-12-25', label: 'Fri 25 Dec — Christmas Day', long: 'Friday, 25 December 2026 (Christmas Day)' },
  ],
  timeSlots: ['16:00', '17:00', '18:00', '19:00', '20:00', '21:00'],
  areas: [
    { name: 'Indoor', limit: 16 },
    { name: 'Library (Smoking)', limit: 4 },
  ],
  slotMinutes: 45,
  bufferMinutes: 15,
  payment: {
    required: false,
    pricePerGuest: null,
  },
  queriesPhone: CONTACT.phone,
};

export const PAYMENT_REQUIRED = TABLE_BOOKING.payment.required;

export const BOOKING_STATUSES = [
  'Pending Verification',
  'Reserved',
  'Confirmed',
  'Guest Arrived',
  'Completed',
  'Cancelled',
];

export function areaLimit(areaName) {
  return TABLE_BOOKING.areas.find((a) => a.name === areaName)?.limit ?? null;
}

export function dateLong(value) {
  return TABLE_BOOKING.dates.find((d) => d.value === value)?.long || value;
}

// "16:00" → "4:00 PM"
export function slotLabel(slot) {
  const [h, m] = String(slot).split(':').map(Number);
  if (Number.isNaN(h)) return slot;
  const hr = ((h + 11) % 12) + 1;
  return `${hr}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
