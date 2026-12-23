// Poppin × Brew & Brush workshop building blocks, used on /workshops, the
// workshop pages, the homepage and the carnival page.
import Image from 'next/image';
import Link from 'next/link';
import Icon from '../ui/Icon';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { track } from '@/lib/analytics';
import { PARTNER, WORKSHOPS, BAILEY, registrationOpen, closedLabel } from '@/lib/config/workshops';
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

export function BaileyWorkshops() {
  return (
    <ul className={s.baileyGrid}>
      {BAILEY.workshops.map((w, i) => (
        <Reveal as="li" key={w.n} delay={(i % 5) * 60} className={`${s.bTile} ${s[`bTile_${i % 4}`]}`}>
          <span className={s.bNum}>{w.n}</span>
          <h3 className={s.bName}>{w.name}</h3>
          <p>{w.description}</p>
          {w.kids && <span className={s.kids}>Kid-friendly</span>}
        </Reveal>
      ))}
    </ul>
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
            intro={`Hands-on craft workshops with ${PARTNER.name} at ${WORKSHOPS[0].venue.name} on 24 & 25 December, with more coming to ${BAILEY.name}.`}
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
