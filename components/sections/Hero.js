import { useId } from 'react';
import Link from 'next/link';
import { AFTER_PARTY, nightOpen, pricePerPerson } from '@/lib/config/afterParty';
import Image from 'next/image';
import Icon from '../ui/Icon';
import Countdown from '../ui/Countdown';
import StringLights from '../ui/StringLights';
import { WINTER_CARNIVAL as E, eventEnded } from '@/lib/config/event';
import VenueChip from '../ui/VenueChip';
import { TABLE_BOOKING } from '@/lib/config/tableBooking';
import { STALL_BOOKING_OPEN, CONTACT } from '@/lib/config/site';
import { track } from '@/lib/analytics';
import { Snow, SplitWords, useParallax } from '../ui/motion';
import s from './sections.module.css';

export function EventFacts({ tone = 'dark', past = false }) {
  return (
    <ul className={`${s.facts} ${tone === 'light' ? s.factsLight : ''}`}>
      <li>
        <Icon name="calendar" size={20} />
        <span>
          <strong>{E.dateLabel}</strong>
        </span>
      </li>
      {E.timings && !past && (
        <li>
          <Icon name="clock" size={20} />
          <span>
            <strong>{E.timings}</strong>
          </span>
        </li>
      )}
      <li>
        <Icon name="pin" size={20} />
        <span>
          <strong>{E.locationLabel}</strong>
        </span>
      </li>
      <li>
        <VenueChip location="event_facts" />
      </li>
    </ul>
  );
}

export function Stamp({ text = 'Christmas & New Year week · Patna · 2026 · ' }) {
  const id = `stamp-${useId().replace(/:/g, '')}`;
  return (
    <svg className={s.stamp} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <path id={id} d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" />
      </defs>
      <circle cx="60" cy="60" r="58" fill="var(--pop-yellow)" />
      <text fontSize="10.4" fontWeight="800" letterSpacing="2.2" fill="var(--burgundy-900)">
        <textPath href={`#${id}`} textLength="289" lengthAdjust="spacing">{text.toUpperCase()}</textPath>
      </text>
      <g transform="translate(60 60)" fill="var(--burgundy-900)">
        <path d="M0-16c1.2 9 4 12 13 13.5C4-1 1.2 2 0 11-1.2 2-4-1-13-2.5-4-4-1.2-7 0-16Z" />
      </g>
    </svg>
  );
}

export default function Hero() {
  const visual = useParallax();
  const ended = eventEnded();
  const partyOpen = AFTER_PARTY.bookingOpen && AFTER_PARTY.nights.some((n) => nightOpen(n));
  const partyBtn = partyOpen && (
    <Link href="/after-party" className={`btn btn-lg ${s.heroParty} ${s.heroIn}`} style={{ '--d': '370ms' }} onClick={() => track('cta_click', { cta: 'after_party', location: 'hero' })}>
      🪩 Book the After Party · ₹{pricePerPerson()} <Icon name="arrowRight" />
    </Link>
  );
  if (ended) return <WrapHero visual={visual} partyBtn={partyBtn} />;
  return (
    <section className={`${s.hero} tone-dark`} aria-labelledby="hero-title">
      <StringLights className={s.heroLights} count={24} />
      <div className={s.heroGlow} aria-hidden="true" />
      <Snow />
      <div className={`container ${s.heroGrid}`}>
        <div className={s.heroCopy}>
          <p className={`eyebrow ${s.heroIn}`} style={{ '--d': '80ms' }}>
            {E.fullName}
          </p>
          <h1 id="hero-title" className={s.heroTitle}>
            <SplitWords delay={160}>
              Patna, get ready for the <span className="display-italic">Winter Carnival!</span>
            </SplitWords>
          </h1>
          <p className={`${s.heroLead} ${s.heroIn}`} style={{ '--d': '220ms' }}>
            {E.heroSupport}
          </p>
          <div className={s.heroIn} style={{ '--d': '280ms' }}>
            <EventFacts />
          </div>
          <div className={`btn-row ${s.heroIn}`} style={{ '--d': '340ms' }}>
            {STALL_BOOKING_OPEN && (
              <Link href="/book-a-stall" className="btn btn-primary btn-lg" onClick={() => track('cta_click', { cta: 'book_stall', location: 'hero' })}>
                Book a stall <Icon name="arrowRight" />
              </Link>
            )}
            {TABLE_BOOKING.enabled ? (
              <Link href="/book" className={`btn ${STALL_BOOKING_OPEN ? 'btn-outline' : 'btn-primary'} btn-lg`} onClick={() => track('cta_click', { cta: 'book_table', location: 'hero' })}>
                Book a table <Icon name="arrowRight" />
              </Link>
            ) : (
              <Link href="/winter-carnival" className={`btn ${STALL_BOOKING_OPEN ? 'btn-outline' : 'btn-primary'} btn-lg`} onClick={() => track('cta_click', { cta: 'explore_carnival', location: 'hero' })}>
                Explore the carnival
              </Link>
            )}
          </div>
          {partyBtn}
          {TABLE_BOOKING.enabled && (
            <Link href="/winter-carnival" className={`link ${s.heroIn} ${s.heroMore}`} style={{ '--d': '400ms' }}>
              Explore the carnival →
            </Link>
          )}
        </div>

        <HeroVisual visual={visual} />
      </div>

      <div className={`container ${s.heroBottom}`}>
        <Countdown />
        <p className={s.heroTagline}>
          <span className="display-italic">“{E.headline}”</span>
        </p>
      </div>
    </section>
  );
}

function HeroVisual({ visual }) {
  return (
    <div ref={visual} className={`${s.heroVisual} ${s.heroIn}`} style={{ '--d': '200ms' }}>
      <div className={s.heroArch}>
        <Image
          src="/christmas-flea.jpg"
          alt="Poppin’s Christmas installation with a red bow, silver stars, a reindeer, a snowman and a lit Christmas tree"
          fill
          preload
          loading="eager"
          sizes="(max-width: 1023px) 80vw, 40vw"
          className={s.cover}
        />
      </div>
      <div className={s.heroThumb}>
        <Image src="/flea-stalls.jpg" alt="Vendors at their stalls at a previous Poppin market" fill sizes="200px" className={s.cover} />
      </div>
      <div className={s.heroDate} aria-hidden="true">
        <span>Dec</span>
        <strong>23–25</strong>
        <span>2026</span>
      </div>
      <Stamp />
    </div>
  );
}

// After the carnival: thank-you message; the After Party stays bookable.
function WrapHero({ visual, partyBtn }) {
  return (
    <section className={`${s.hero} tone-dark`} aria-labelledby="hero-title">
      <StringLights className={s.heroLights} count={24} />
      <div className={s.heroGlow} aria-hidden="true" />
      <Snow />
      <div className={`container ${s.heroGrid}`}>
        <div className={s.heroCopy}>
          <p className={`eyebrow ${s.heroIn}`} style={{ '--d': '80ms' }}>
            {E.fullName}
          </p>
          <h1 id="hero-title" className={s.heroTitle}>
            <SplitWords delay={160}>
              That’s a wrap on the <span className="display-italic">Winter Carnival!</span>
            </SplitWords>
          </h1>
          <p className={`${s.heroLead} ${s.heroIn}`} style={{ '--d': '220ms' }}>
            Three days of shopping, food, independent brands and festive vibes at {E.venue.name}. Thank you, Patna, and every brand and partner who made it so special.
          </p>
          <div className={s.heroIn} style={{ '--d': '280ms' }}>
            <EventFacts past />
          </div>
          {partyBtn}
          <div className={`btn-row ${s.heroIn}`} style={{ '--d': '400ms' }}>
            <Link href="/lineup" className={`btn ${partyBtn ? 'btn-outline' : 'btn-primary'} btn-lg`} onClick={() => track('cta_click', { cta: 'lineup', location: 'hero_wrap' })}>
              Meet the brands <Icon name="arrowRight" />
            </Link>
          </div>
          <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer" className={`link ${s.heroIn} ${s.heroMore}`} style={{ '--d': '440ms' }} onClick={() => track('cta_click', { cta: 'instagram', location: 'hero_wrap' })}>
            Follow {CONTACT.instagramHandle} for what’s next →
          </a>
        </div>
        <HeroVisual visual={visual} />
      </div>

      <div className={`container ${s.heroBottom}`}>
        <p className={s.heroTagline}>
          <span className="display-italic">“{E.headline}”</span>
        </p>
      </div>
    </section>
  );
}

const RIBBON = ['Shopping', 'Food', 'Lifestyle brands', 'Unique finds', 'Independent businesses', 'Festive vibes'];

export function Ribbon() {
  const row = (
    <>
      {RIBBON.map((w) => (
        <span key={w} className={s.ribbonItem}>
          {w}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2c.6 5 2.4 7.4 8 8-5.6.6-7.4 3-8 8-.6-5-2.4-7.4-8-8 5.6-.6 7.4-3 8-8Z" fill="currentColor" />
          </svg>
        </span>
      ))}
    </>
  );
  return (
    <div className={s.ribbon}>
      <p className="visually-hidden">{RIBBON.join(', ')}</p>
      <div className={s.ribbonTrack} aria-hidden="true">
        {row}
        {row}
      </div>
    </div>
  );
}
