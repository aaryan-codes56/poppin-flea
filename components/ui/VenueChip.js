import Icon from './Icon';
import { WINTER_CARNIVAL as E, VENUE_TBA_LABEL, isVenueAnnounced } from '@/lib/config/event';
import { track } from '@/lib/analytics';

// The event's venue: a tappable badge that opens Google Maps once the venue is
// set in lib/config/event.js, or a "Venue to be announced" badge before that.
export default function VenueChip({ location = 'unknown' }) {
  if (!isVenueAnnounced()) {
    return (
      <span className="chip chip-tba">
        <Icon name="sparkle" size={14} /> {VENUE_TBA_LABEL}
      </span>
    );
  }
  return (
    <a
      href={E.venue.mapUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="chip chip-tba chip-venue"
      onClick={() => track('contact_click', { method: 'map', location })}
      aria-label={`Venue: ${E.venue.name}, ${E.venue.area}. Open in Google Maps (opens in a new tab)`}
    >
      <Icon name="pin" size={14} /> {E.venue.name}
    </a>
  );
}
