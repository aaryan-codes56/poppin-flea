import Image from 'next/image';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import Icon from '@/components/ui/Icon';
import { Snow } from '@/components/ui/motion';
import { CollabLockup, CraftStickers } from '@/components/sections/Workshops';
import WorkshopForm from '@/components/forms/WorkshopForm';
import { whatsappLink } from '@/lib/config/site';
import Gallery from '@/components/ui/Gallery';
import SectionHeading from '@/components/ui/SectionHeading';
import { WINTER_CARNIVAL as E, eventEnded } from '@/lib/config/event';
import { PARTNER, WORKSHOPS, workshopBySlug, registrationOpen, carnivalPhotosFor } from '@/lib/config/workshops';
import s from '@/components/sections/workshops.module.css';

export default function WorkshopPage({ slug }) {
  const w = workshopBySlug(slug);
  const open = registrationOpen(w);
  const photos = carnivalPhotosFor(slug);
  const ended = eventEnded();
  return (
    <Layout
      stickyCta={false}
      seo={{
        title: `${w.name}: Poppin × ${PARTNER.name}`,
        description: ended
          ? `That’s a wrap on the ${w.name} at ${E.fullName}: ${w.dateLabel} at ${w.venue.name}, ${w.venue.area}. See the photos.`
          : `${w.description} ${w.dateLabel}, ${w.time} at ${w.venue.name}, ${w.venue.area}. ₹${w.price.single} single, ₹${w.price.couple} couple.${open ? ' Register and pay online.' : ''}`,
        image: w.poster.src,
        imageAlt: w.name,
      }}
    >
      <header className={`${s.wsHero} tone-dark`}>
        <Snow count={12} />
        <div className={s.desktopOnly}>
          <CraftStickers />
        </div>
        <div className={`container ${s.wsHeroGrid}`}>
          <div>
            <Link href="/workshops" className={s.back}>
              <Icon name="arrowRight" size={16} /> All workshops
            </Link>
            <CollabLockup tone="dark" size="sm" />
            <p className="eyebrow">{w.kicker}</p>
            <h1 className={s.wsTitle}>{w.name}</h1>
            <p className="lead">{w.description}</p>
          </div>
          <div>
            <a href={w.poster.src} target="_blank" rel="noopener noreferrer" className={`${s.poster} ${w.accent === 'teal' ? s.posterTeal : ''}`} aria-label={`Open the ${w.name} poster full size`}>
              <Image src={w.poster.src} alt={`${w.name} poster: ${w.dateLabel}, ${w.venue.name}, ${w.time}, all materials provided`} width={w.poster.width} height={w.poster.height} priority sizes="(max-width: 860px) 300px, 360px" />
              <span className={`${s.stamp} ${s[`stamp_${w.accent}`]}`} aria-hidden="true">
                <span>{w.dayLabel}</span>
                <strong>{w.dayNum}</strong>
                <span>Dec</span>
              </span>
            </a>
            <ul className={s.heroChips} style={{ justifyContent: 'center', marginTop: '2rem' }}>
              <li className={s.heroChip}>
                <Icon name="calendar" size={16} /> {w.dateLabel}
              </li>
              <li className={s.heroChip}>
                <Icon name="clock" size={16} /> {w.time}
              </li>
              <li className={s.heroChip}>
                <Icon name="pin" size={16} />{' '}
                <a href={w.venue.mapUrl} target="_blank" rel="noopener noreferrer">
                  {w.venue.name}, {w.venue.area}
                </a>
              </li>
              <li className={s.heroChip}>
                <Icon name="gift" size={16} /> All materials provided
              </li>
              <li className={s.heroChip}>
                <Icon name="ticket" size={16} /> ₹{w.price.single} single · ₹{w.price.couple} couple
              </li>
            </ul>
          </div>
        </div>
      </header>

      <section className="section bg-cream" aria-label="Register">
        <div className="container" style={{ maxWidth: '820px' }}>
          {open ? (
            <WorkshopForm workshop={w} />
          ) : (
            <div style={{ textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
              {ended ? (
                <>
                  <h2 className={s.wsTitle} style={{ color: 'var(--ink-900)' }}>
                    That’s a <span className="display-italic">wrap!</span>
                  </h2>
                  <p className="muted">
                    The {w.name} took place on {w.dateLabel} at {w.venue.name}. Thank you to everyone who came and crafted with {PARTNER.name}!
                  </p>
                  <div className="btn-row" style={{ justifyContent: 'center' }}>
                    {photos.length > 0 && (
                      <a href="#ws-photos" className="btn btn-primary">
                        See the photos <Icon name="arrowRight" />
                      </a>
                    )}
                    <Link href="/workshops" className="btn btn-outline">
                      All workshops
                    </Link>
                  </div>
                </>
              ) : (
                <>
              <h2 className={s.wsTitle} style={{ color: 'var(--ink-900)' }}>
                {w.soldOut ? 'We’re full!' : 'Registration is closed.'}
              </h2>
              <p className="muted">
                {w.soldOut
                  ? `Every seat for the ${w.name} has been taken, so registrations are now closed. Thank you to everyone who registered. See you at ${w.venue.name}!`
                  : 'Online registration for this workshop has closed. WhatsApp us to check for walk-in seats.'}
              </p>
              <a
                href={whatsappLink(w.soldOut ? `Hi Poppin! I have a question about the ${w.name}.` : `Hi Poppin! Are there any seats left for the ${w.name}?`)}
                className="btn btn-whatsapp"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="whatsapp" /> {w.soldOut ? 'Questions? WhatsApp us' : 'WhatsApp us'}
              </a>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {photos.length > 0 && (
        <section className="section bg-cream-deep" id="ws-photos" aria-labelledby="ws-photos-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
          <div className="container">
            <SectionHeading
              id="ws-photos-title"
              eyebrow={`${E.fullName} · ${w.dateLabel}`}
              title={
                <>
                  How it <span className="display-italic">went.</span>
                </>
              }
              intro={`Photos from the ${w.name} at ${w.venue.name}. Tap a photo to see it bigger.`}
            />
            <div className={s.wsGallery}>
              <Gallery items={photos} />
            </div>
            <p style={{ marginTop: '2rem' }}>
              <Link href="/workshops#carnival-photos" className="link">
                See photos from every carnival workshop →
              </Link>
            </p>
          </div>
        </section>
      )}
    </Layout>
  );
}

export function getStaticPaths() {
  return { paths: WORKSHOPS.map((w) => ({ params: { slug: w.slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  if (!workshopBySlug(params.slug)) return { notFound: true };
  return { props: { slug: params.slug }, revalidate: 600 };
}
