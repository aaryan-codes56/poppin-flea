import { useEffect, useState } from 'react';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/ui/Reveal';
import SectionHeading from '@/components/ui/SectionHeading';
import Gallery from '@/components/ui/Gallery';
import { Snow } from '@/components/ui/motion';
import { CollabLockup, CraftStickers, CartelWorkshops, HowItWorks, BaileyWorkshops } from '@/components/sections/Workshops';
import { WINTER_CARNIVAL as E } from '@/lib/config/event';
import { whatsappLink } from '@/lib/config/site';
import OnSpotForm from '@/components/forms/OnSpotForm';
import { PARTNER, WORKSHOPS, BAILEY, CARTEL, PAST_WORKSHOP_PHOTOS, ON_SPOT, onSpotOpen, registrationOpen } from '@/lib/config/workshops';
import s from '@/components/sections/workshops.module.css';

export default function Workshops() {
  const from = Math.min(...WORKSHOPS.map((w) => w.price.single));
  // The page is static, so re-check on the device that on-spot is still open.
  const [onSpot, setOnSpot] = useState(onSpotOpen());
  useEffect(() => setOnSpot(onSpotOpen()), []);
  // Once every Cartel workshop has closed, stop asking people to book.
  const anyOpen = WORKSHOPS.some((w) => registrationOpen(w));
  return (
    <Layout
      seo={{
        title: `Workshops: Poppin × ${PARTNER.name}`,
        description: `Hands-on craft workshops by ${PARTNER.name} at ${E.name}: Polaroid clay frames on 24 Dec and vision boards on 25 Dec at ${CARTEL.name}, Patna. From ₹${from}.${anyOpen ? ' Register and pay online.' : ''}`,
      }}
    >
      <header className={`${s.hero} tone-dark`}>
        <Snow count={16} />
        <CraftStickers />
        <div className={`container ${s.heroInner}`}>
          <Reveal>
            <CollabLockup tone="dark" size="lg" />
          </Reveal>
          <p className="eyebrow">Workshops at {E.name}</p>
          <h1 className={s.heroTitle}>
            Get crafty at <span className="display-italic">the carnival.</span>
          </h1>
          <p className={s.heroIntro}>
            Clay, colour and a little bit of mess. Join {PARTNER.name} for hands-on workshops this Christmas: all materials provided, just bring
            your people.
          </p>
          <div className={s.heroChips}>
            <span className={s.heroChip}>
              <Icon name="calendar" size={16} /> 24 &amp; 25 Dec
            </span>
            <span className={s.heroChip}>
              <Icon name="clock" size={16} /> 1 PM onwards
            </span>
            <span className={s.heroChip}>
              <Icon name="pin" size={16} /> {CARTEL.name}
            </span>
          </div>
          <div className="btn-row" style={{ justifyContent: 'center' }}>
            {onSpot && (
              <a href="#on-spot" className="btn btn-primary btn-lg">
                On-spot registration <Icon name="arrowRight" />
              </a>
            )}
            <a href="#cartel" className={`btn ${onSpot ? 'btn-ghost' : 'btn-primary'} btn-lg`}>
              {anyOpen ? 'Register now' : 'See the workshops'} {!onSpot && <Icon name="arrowRight" />}
            </a>
            <a href="#gallery" className="btn btn-ghost btn-lg">
              Past workshops
            </a>
          </div>
        </div>
      </header>

      {onSpot && (
        <section className="section bg-cream-deep" id="on-spot" aria-labelledby="on-spot-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
          <div className="container">
            <SectionHeading
              id="on-spot-title"
              eyebrow={`On-spot at ${E.name} · ${CARTEL.name}`}
              title={
                <>
                  Walk in, <span className="display-italic">join in.</span>
                </>
              }
              intro={`${ON_SPOT.events.map((e) => `${e.name} (₹${e.price} per person)`).join(' and ')} at the Poppin × ${PARTNER.name} desk. Pay at the desk by cash or UPI, then register here and we’ll email your receipt.`}
            />
            <div className={s.onSpotForm}>
              <OnSpotForm />
            </div>
          </div>
        </section>
      )}

      <section className="section bg-cream" id="cartel" aria-labelledby="cartel-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
        <div className="container">
          <SectionHeading
            id="cartel-title"
            eyebrow={`${CARTEL.name} · ${CARTEL.area}`}
            title={
              <>
                Two days, <span className="display-italic">two workshops.</span>
              </>
            }
            intro={anyOpen ? 'Book your seats online. Coming as a pair? Every two seats are charged at the couple price.' : 'Registrations for both workshops are now closed. Thank you to everyone who crafted with us!'}
          />
          <CartelWorkshops location="workshops_page" />
          {anyOpen && (
            <p className="muted" style={{ textAlign: 'center', marginTop: '2rem' }}>
              Group of more than 6?{' '}
              <a className="link" href={whatsappLink(`Hi Poppin! I'd like to book a group for a ${PARTNER.name} workshop.`)} target="_blank" rel="noopener noreferrer">
                WhatsApp us
              </a>{' '}
              and we’ll sort it out.
            </p>
          )}
        </div>
      </section>

      {anyOpen && (
        <section className="section bg-cream-deep" aria-labelledby="how-title">
          <div className="container">
            <SectionHeading id="how-title" eyebrow="How it works" title="Book in a minute." align="center" />
            <HowItWorks />
          </div>
        </section>
      )}

      <section className="section bg-white" aria-labelledby="bailey-title">
        <div className="container">
          <SectionHeading
            id="bailey-title"
            eyebrow={`Also coming to ${BAILEY.name}`}
            title={
              <>
                Ten more ways to <span className="display-italic">make something.</span>
              </>
            }
            intro={`${PARTNER.name} is bringing a whole line-up of workshops to ${BAILEY.name}, ${BAILEY.area}.`}
          />
          <Reveal style={{ marginBottom: '1.5rem' }}>
            <span className={s.soon}>
              <Icon name="sparkle" size={16} /> Dates &amp; registration opening soon
            </span>
          </Reveal>
          <BaileyWorkshops />
        </div>
      </section>

      <section className="section bg-cream" id="gallery" aria-labelledby="gallery-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
        <div className="container">
          <div className={s.galleryHead}>
            <SectionHeading
              id="gallery-title"
              eyebrow={`Past workshops by ${PARTNER.name}`}
              title={
                <>
                  Made with <span className="display-italic">their own hands.</span>
                </>
              }
            />
          </div>
          <div className={s.pastGallery}>
            <Gallery items={PAST_WORKSHOP_PHOTOS} />
          </div>
        </div>
      </section>

      <section className="section bg-forest tone-dark" aria-labelledby="ws-cta">
        <div className="container" style={{ textAlign: 'center', display: 'grid', justifyItems: 'center', gap: '1.25rem' }}>
          <h2 id="ws-cta" className={s.heroTitle} style={{ fontSize: 'var(--fs-2xl)' }}>
            {anyOpen ? (
              <>
                Grab a seat before <span className="display-italic">they’re gone.</span>
              </>
            ) : (
              <>
                Thanks for crafting <span className="display-italic">with us.</span>
              </>
            )}
          </h2>
          <div className="btn-row" style={{ justifyContent: 'center' }}>
            {WORKSHOPS.map((w) => (
              <Link key={w.slug} href={`/workshops/${w.slug}`} className="btn btn-primary">
                {w.dayNum} Dec · {w.name.replace(' Workshop', '')}
              </Link>
            ))}
          </div>
          <p className="muted">
            Questions?{' '}
            <a className="link" href={whatsappLink(`Hi Poppin! I have a question about the ${PARTNER.name} workshops.`)} target="_blank" rel="noopener noreferrer">
              WhatsApp us
            </a>
          </p>
        </div>
      </section>
    </Layout>
  );
}
