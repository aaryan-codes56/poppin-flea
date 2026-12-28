// Poppin × Brew & Brush workshop building blocks, used on /workshops, the
// workshop pages, the homepage and the carnival page.
import Image from 'next/image';
import Link from 'next/link';
import Icon from '../ui/Icon';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { track } from '@/lib/analytics';
import { useEffect, useRef, useState } from 'react';
import Gallery from '../ui/Gallery';
import { PARTNER, WORKSHOPS, CARNIVAL_PHOTO_GROUPS, CARNIVAL_WORKSHOP_PHOTOS, carnivalPhoto, registrationOpen, closedLabel } from '@/lib/config/workshops';
import s from './workshops.module.css';

// "POPPIN' × brew & brush" logo lock-up. `tone` = background it sits on.
export function CollabLockup({ tone = 'dark', size = 'md' }) {
  return (
    <div className={`${s.lockup} ${s[`lockup_${size}`]}`} aria-label={`Poppin × ${PARTNER.name}`} role="img">
      <Image src="/brand/poppin-logo.png" alt="" width={640} height={292} className={s.lockupPoppin} />
      <span className={s.lockupX} aria-hidden="true">
        ×
      </span>
      <Image src={tone === 'dark' ? PARTNER.logoLight : PARTNER.logo} alt="" width={1200} height={271} className={s.lockupPartner} />
    </div>
  );
}

// Little hand-drawn craft stickers that float around the hero (decorative).
export function CraftStickers() {
  return (
    <div className={s.stickers} aria-hidden="true">
      <svg className={`${s.sticker} ${s.st1}`} viewBox="0 0 64 64">
        <path d="M14 50c6-2 9-8 12-14l14-22c2-3 7-1 6 3l-9 24c-3 7-8 12-15 13-4 1-9-2-8-4Z" fill="#f4d92f" stroke="#1e1416" strokeWidth="3" strokeLinejoin="round" />
        <path d="M10 54c3 1 7 0 9-3" fill="none" stroke="#1e1416" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <svg className={`${s.sticker} ${s.st2}`} viewBox="0 0 64 64">
        <path d="M32 6l6 17 18 1-14 11 5 18-15-10-15 10 5-18L8 24l18-1Z" fill="#4fc3c5" stroke="#1e1416" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <svg className={`${s.sticker} ${s.st3}`} viewBox="0 0 64 64">
        <circle cx="16" cy="32" r="9" fill="#e8475a" stroke="#1e1416" strokeWidth="3" />
        <circle cx="34" cy="26" r="8" fill="#f4d92f" stroke="#1e1416" strokeWidth="3" />
        <circle cx="50" cy="36" r="8" fill="#4fc3c5" stroke="#1e1416" strokeWidth="3" />
      </svg>
      <svg className={`${s.sticker} ${s.st4}`} viewBox="0 0 64 64">
        <rect x="12" y="10" width="40" height="46" rx="4" fill="#fbf6ec" stroke="#1e1416" strokeWidth="3" />
        <rect x="18" y="16" width="28" height="26" rx="2" fill="#4fc3c5" stroke="#1e1416" strokeWidth="2.5" />
        <circle cx="38" cy="24" r="4" fill="#f4d92f" />
      </svg>
      <svg className={`${s.sticker} ${s.st5}`} viewBox="0 0 64 64">
        <path d="M32 8c3 10 8 15 18 18-10 3-15 8-18 18-3-10-8-15-18-18 10-3 15-8 18-18Z" fill="#f4d92f" stroke="#1e1416" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function DateStamp({ w }) {
  return (
    <span className={`${s.stamp} ${s[`stamp_${w.accent}`]}`} aria-hidden="true">
      <span>{w.dayLabel}</span>
      <strong>{w.dayNum}</strong>
      <span>Dec</span>
    </span>
  );
}

// Ticket-style card for a Cartel workshop.
export function WorkshopCard({ w, location = 'workshops' }) {
  const open = registrationOpen(w);
  return (
    <article className={`${s.ticket} ${s[`ticket_${w.accent}`]}`}>
      <div className={s.ticketMedia}>
        <Image src={w.poster.src} alt={`${w.name} poster`} width={w.poster.width} height={w.poster.height} sizes="(max-width: 860px) 92vw, 560px" />
        <DateStamp w={w} />
      </div>
      <div className={s.ticketBody}>
        <p className={s.kicker}>{w.kicker}</p>
        <h3 className={s.ticketTitle}>{w.name}</h3>
        <p className={s.ticketDesc}>{w.description}</p>
        <ul className={s.facts}>
          <li>
            <Icon name="calendar" size={18} /> {w.dateLabel}
          </li>
          <li>
            <Icon name="clock" size={18} /> {w.time}
          </li>
          <li>
            <Icon name="pin" size={18} /> {w.venue.name}, {w.venue.area}
          </li>
          {w.photos && (
            <li>
              <Icon name="image" size={18} /> Bring your pictures: upload up to {w.photos.max} when you register
            </li>
          )}
        </ul>
        <div className={s.prices}>
          <span className={s.price}>
            <small>Single</small> ₹{w.price.single}
          </span>
          <span className={`${s.price} ${s.priceCouple}`}>
            <small>Couple</small> ₹{w.price.couple}
          </span>
        </div>
        {open ? (
          <Link
            href={`/workshops/${w.slug}`}
            className={`btn btn-burgundy ${s.ticketCta}`}
            onClick={() => track('cta_click', { cta: 'workshop_register', workshop: w.slug, location })}
          >
            Register &amp; pay <Icon name="arrowRight" />
          </Link>
        ) : (
          <span className={s.closed}>{closedLabel(w)}</span>
        )}
      </div>
    </article>
  );
}

export function CartelWorkshops({ location }) {
  return (
    <div className={s.ticketGrid}>
      {WORKSHOPS.map((w, i) => (
        <Reveal key={w.slug} delay={i * 120} className={s.ticketCell}>
          <WorkshopCard w={w} location={location} />
        </Reveal>
      ))}
    </div>
  );
}

const STEPS = [
  ['Pick a workshop', 'Choose your day and how many seats.'],
  ['Pay by UPI', 'Scan the QR or pay the UPI ID shown.'],
  ['Add your UTR', 'Type the transaction ID from your payment app.'],
  ['You’re in', 'We verify the payment and confirm your seats.'],
];

// Photos from the carnival workshops. The four workshop tiles filter the
// gallery; links to #photos-<key> (from the hero prints) pick a tile too.
export function CarnivalPhotos() {
  const [group, setGroup] = useState('all');
  const root = useRef(null);
  const total = CARNIVAL_WORKSHOP_PHOTOS.length;
  const count = (key) => CARNIVAL_WORKSHOP_PHOTOS.filter((p) => p.group === key).length;
  const items = group === 'all' ? CARNIVAL_WORKSHOP_PHOTOS : CARNIVAL_WORKSHOP_PHOTOS.filter((p) => p.group === group);
  const current = CARNIVAL_PHOTO_GROUPS.find((g) => g.key === group);

  useEffect(() => {
    const fromHash = () => {
      const key = window.location.hash.replace('#photos-', '');
      if (!window.location.hash.startsWith('#photos-') || !CARNIVAL_PHOTO_GROUPS.some((g) => g.key === key)) return;
      setGroup(key);
      root.current?.closest('section')?.scrollIntoView({ block: 'start' });
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  return (
    <div ref={root}>
      <ul className={s.tiles} aria-label="Show photos from one workshop">
        {CARNIVAL_PHOTO_GROUPS.map((g) => {
          const cover = carnivalPhoto(g.cover);
          const on = group === g.key;
          return (
            <li key={g.key}>
              <button type="button" className={s.tile} aria-pressed={on} data-dim={group !== 'all' && !on ? '' : undefined} onClick={() => setGroup(on ? 'all' : g.key)}>
                <span className={s.tileImg}>
                  {cover && <Image src={cover.src} alt="" width={cover.width} height={cover.height} sizes="(max-width: 760px) 46vw, 280px" />}
                </span>
                <span className={s.tileBody}>
                  <strong>{g.label}</strong>
                  <span>{g.when}</span>
                  <span className={s.tileCount}>
                    {on ? 'Showing' : 'See'} {count(g.key)} photos
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className={s.galleryBar} aria-live="polite">
        <p>{current ? `${items.length} photos from ${current.label}` : `All ${total} photos`}</p>
        {current && (
          <button type="button" className="link" onClick={() => setGroup('all')}>
            Show all {total} photos
          </button>
        )}
      </div>
      <div className={s.pastGallery}>
        <Gallery key={group} items={items} />
      </div>
    </div>
  );
}

// Hero after the carnival: one print from each workshop, stacked like
// Polaroids on a table. Each links to that workshop's photos.
export function PrintStack() {
  return (
    <ul className={s.prints} aria-label="A photo from each workshop">
      {CARNIVAL_PHOTO_GROUPS.map((g, i) => {
        const p = carnivalPhoto(g.print);
        if (!p) return null;
        return (
          <li key={g.key} className={`${s.print} ${s[`print${i + 1}`]}`}>
            <a href={`#photos-${g.key}`}>
              <span className={s.printImg}>
                <Image src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="(max-width: 860px) 46vw, 260px" priority={i < 2} />
              </span>
              <span className={s.printCaption}>{g.label}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function HowItWorks() {
  return (
    <ol className={s.steps}>
      {STEPS.map(([title, text], i) => (
        <Reveal as="li" key={title} delay={i * 90} className={s.step}>
          <span className={s.stepNum}>{i + 1}</span>
          <strong>{title}</strong>
          <span>{text}</span>
        </Reveal>
      ))}
    </ol>
  );
}

// After the carnival: a few workshop photos linking to the full gallery.
export function WorkshopsWrap() {
  const picks = ['polaroid-37', 'shell-12', 'vision-08', 'face-18'].map((f) => CARNIVAL_WORKSHOP_PHOTOS.find((p) => p.src.endsWith(`/${f}.jpg`))).filter(Boolean);
  return (
    <section className="section bg-white" aria-labelledby="ws-wrap-title">
      <div className="container">
        <Reveal>
          <CollabLockup tone="light" size="sm" />
        </Reveal>
        <SectionHeading
          id="ws-wrap-title"
          eyebrow="Workshops"
          title={
            <>
              Crafted at <span className="display-italic">the carnival.</span>
            </>
          }
          intro={`Polaroid clay frames, vision boards, shell mirrors and face painting with ${PARTNER.name}. Thank you to everyone who made something with us!`}
        />
        <ul className={s.wrapStrip}>
          {picks.map((p, i) => (
            <Reveal as="li" key={p.src} delay={i * 90}>
              <Link href="/workshops#carnival-photos" tabIndex={-1} aria-hidden="true">
                <Image src={p.src} alt="" width={p.width} height={p.height} sizes="(max-width: 700px) 46vw, 24vw" />
              </Link>
            </Reveal>
          ))}
        </ul>
        <Reveal className="btn-row">
          <Link href="/workshops#carnival-photos" className="btn btn-primary btn-lg" onClick={() => track('cta_click', { cta: 'workshop_photos', location: 'carnival_wrap' })}>
            See all the photos <Icon name="arrowRight" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

// Teaser band for the homepage and carnival page.
export function WorkshopsSpotlight({ tone = 'dark' }) {
  if (!WORKSHOPS.length) return null;
  return (
    <section className={`section ${s.spot} ${tone === 'dark' ? `${s.spotDark} tone-dark` : ''}`} aria-labelledby="ws-spot-title">
      <CraftStickers />
      <div className={`container ${s.spotGrid}`}>
        <div>
          <Reveal>
            <CollabLockup tone={tone} size="sm" />
          </Reveal>
          <SectionHeading
            id="ws-spot-title"
            eyebrow="Workshops"
            title={
              <>
                Don’t just shop. <span className="display-italic">Make something.</span>
              </>
            }
            intro={`Hands-on craft workshops with ${PARTNER.name} at ${WORKSHOPS[0].venue.name} on 24 & 25 December.`}
          />
          <Reveal className="btn-row">
            <Link href="/workshops" className="btn btn-primary btn-lg" onClick={() => track('cta_click', { cta: 'explore_workshops', location: 'spotlight' })}>
              Explore workshops <Icon name="arrowRight" />
            </Link>
          </Reveal>
        </div>
        <ul className={s.spotList}>
          {WORKSHOPS.map((w, i) => {
            const href = `/workshops/${w.slug}`;
            const open = registrationOpen(w);
            const onClick = (cta) => () => track('cta_click', { cta, workshop: w.slug, location: 'spotlight' });
            return (
              <Reveal as="li" key={w.slug} delay={120 + i * 100}>
                <article className={`${s.spotCard} ${s[`spotCard_${w.accent}`]}`}>
                  <Link href={href} className={s.spotPoster} tabIndex={-1} aria-hidden="true" onClick={onClick('workshop_poster')}>
                    <Image src={w.poster.src} alt="" width={w.poster.width} height={w.poster.height} sizes="120px" />
                    <DateStamp w={w} />
                  </Link>
                  <div className={s.spotBody}>
                    <p className={s.kicker}>{w.kicker}</p>
                    <h3 className={s.spotName}>
                      <Link href={href} onClick={onClick('workshop_title')}>
                        {w.name}
                      </Link>
                    </h3>
                    <p className={s.spotDesc}>{w.description.split(/(?<=[!.?])\s/)[0]}</p>
                    <ul className={s.spotFacts}>
                      <li>
                        <Icon name="calendar" size={14} /> {w.dayLabel}, {w.dayNum} Dec
                      </li>
                      <li>
                        <Icon name="clock" size={14} /> {w.time}
                      </li>
                      <li>
                        <Icon name="pin" size={14} /> {w.venue.name}
                      </li>
                    </ul>
                  </div>
                  <div className={s.spotFoot}>
                    <span className={s.spotPrices}>
                      <span className={s.price}>
                        <small>Single</small> ₹{w.price.single}
                      </span>
                      <span className={`${s.price} ${s.priceCouple}`}>
                        <small>Couple</small> ₹{w.price.couple}
                      </span>
                    </span>
                    {open ? (
                      <Link href={href} className="btn btn-burgundy btn-sm" onClick={onClick('workshop_register')}>
                        Register <Icon name="arrowRight" size={16} />
                      </Link>
                    ) : (
                      <span className={s.closed}>{closedLabel(w)}</span>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
