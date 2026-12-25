import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import EnquiryForm from '@/components/forms/EnquiryForm';
import Icon from '@/components/ui/Icon';
import Countdown from '@/components/ui/Countdown';
import { WINTER_CARNIVAL as E } from '@/lib/config/event';
import VenueChip from '@/components/ui/VenueChip';
import { CONTACT, WHATSAPP_MESSAGES, STALL_BOOKING_OPEN, whatsappLink } from '@/lib/config/site';
import { track } from '@/lib/analytics';
import p from '@/styles/pages.module.css';

// Shown instead of the form once stall bookings close (STALL_BOOKING_OPEN).
function StallsClosed() {
  return (
    <Layout stickyCta={false} seo={{ title: `Stall bookings closed — ${E.fullName}`, description: `Stall bookings for ${E.fullName} are closed. The carnival is live at ${E.venue.name}, Patna.`, noindex: true }}>
      <PageHeader
        eyebrow={`${E.fullName} · We’re live`}
        title={
          <>
            Stall bookings are <span className="display-italic">closed.</span>
          </>
        }
        intro={`The Winter Carnival is live at ${E.venue.name}, ${E.timings}. Thank you to every brand that applied! Want a stall at the next Poppin? Message us and we’ll let you know when bookings open.`}
      />
      <section className="section bg-cream">
        <div className="container" style={{ display: 'grid', justifyItems: 'center', gap: '1rem', textAlign: 'center' }}>
          <div className="btn-row" style={{ justifyContent: 'center' }}>
            <a
              href={whatsappLink('Hi Poppin! I’d like a stall at the next Poppin event.\n\nBrand name:\nCategory:\nInstagram:')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-lg"
              onClick={() => track('contact_click', { method: 'whatsapp', location: 'stalls_closed' })}
            >
              <Icon name="whatsapp" /> WhatsApp us
            </a>
            <Link href="/lineup" className="btn btn-outline btn-lg">
              Meet this year’s brands <Icon name="arrowRight" />
            </Link>
          </div>
          <p className="muted">
            Or call {CONTACT.phoneDisplay} · Instagram {CONTACT.instagramHandle}
          </p>
        </div>
      </section>
    </Layout>
  );
}

export default function BookAStall() {
  if (!STALL_BOOKING_OPEN) return <StallsClosed />;
  return (
    <Layout
      stickyCta={false}
      seo={{
        title: `Book a stall — ${E.fullName}`,
        description: `Stall pre-bookings are open for ${E.fullName}, ${E.dateLabel} in Patna. Limited stalls. Send an enquiry or call ${CONTACT.phone}.`,
      }}
    >
      <PageHeader
        eyebrow={`${E.fullName} · Stall pre-bookings open`}
        title={
          <>
            Let’s get your brand <span className="display-italic">to Poppin!</span>
          </>
        }
        intro={E.stalls.pitch}
      />

      <section className="section bg-cream">
        <div className={`container ${p.formLayout}`}>
          <div className={p.formCard}>
            <EnquiryForm />
          </div>

          <aside className={p.formAside} aria-label="Event details and other ways to book">
            <div className={p.asideCard}>
              <h2 className={p.asideTitle}>The event</h2>
              <ul className={p.asideList}>
                <li>
                  <Icon name="calendar" size={18} /> {E.dateLabelLong}
                </li>
                <li>
                  <Icon name="pin" size={18} /> {E.locationLabel}
                </li>
                <li>
                  <VenueChip location="book_aside" />
                </li>
                <li>
                  <Icon name="ticket" size={18} /> Limited stalls available
                </li>
              </ul>
              <Countdown tone="light" compact />
            </div>

            <div className={`${p.asideCard} ${p.asideDark} tone-dark`}>
              <h2 className={p.asideTitle}>Prefer to talk?</h2>
              <p className="muted">Call to reserve your spot, or message us on WhatsApp.</p>
              <a href={`tel:${CONTACT.phoneE164}`} className={p.asidePhone} onClick={() => track('contact_click', { method: 'call', location: 'book_aside' })}>
                {CONTACT.phone}
              </a>
              <div className="btn-row">
                <a href={`tel:${CONTACT.phoneE164}`} className="btn btn-primary btn-sm" onClick={() => track('contact_click', { method: 'call', location: 'book_aside' })}>
                  <Icon name="phone" /> Call now
                </a>
                <a
                  href={whatsappLink(WHATSAPP_MESSAGES.stall)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm"
                  onClick={() => track('contact_click', { method: 'whatsapp', location: 'book_aside' })}
                >
                  <Icon name="whatsapp" /> WhatsApp
                </a>
              </div>
            </div>

            <div className={p.asideCard}>
              <h2 className={p.asideTitle}>Good to know</h2>
              <ul className={p.asideNotes}>
                <li>Submitting the form is an enquiry, not a confirmed booking.</li>
                <li>Stall pricing, sizes and inclusions are shared by the team when they contact you.</li>
                <li>
                  Questions? See the{' '}
                  <Link href="/winter-carnival#faq" className="link">
                    carnival FAQ
                  </Link>
                  .
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </Layout>
  );
}
