// Homepage section for the Poppin After Party, styled like its posters.
import Image from 'next/image';
import Link from 'next/link';
import Icon from '../ui/Icon';
import Reveal from '../ui/Reveal';
import { Snow } from '../ui/motion';
import { track } from '@/lib/analytics';
import { AFTER_PARTY as P, nightOpen, partyContactsText, pricePerPerson } from '@/lib/config/afterParty';
import s from './afterparty.module.css';

export default function AfterPartySpotlight() {
  const open = P.bookingOpen && P.nights.some((n) => nightOpen(n));
  if (!open) return null;
  const price = pricePerPerson();
  return (
    <section className={`${s.page} ${s.spot} tone-dark`} aria-labelledby="ap-spot-title" id="after-party">
      <Snow count={16} />
      <div className={`container ${s.spotGrid}`}>
        <div className={s.spotCopy}>
          <p className={s.presents}>
            <strong>{P.presentedBy}</strong> welcomes you to
          </p>
          <h2 id="ap-spot-title" className={s.title}>
            <span className={s.chrome}>
              The Poppin <span className="display-italic">After Party.</span>
            </span>
          </h2>
          <p className={s.djLabel}>House music by</p>
          <p className={`${s.dj} ${s.spotDj}`}>{P.dj}</p>
          <ul className={s.spotNights}>
            {P.nights.map((n) => (
              <li key={n.slug}>
                <strong>
                  {n.dayLabel} {n.dayNum} Dec
                </strong>{' '}
                · {n.name} · {n.time}
              </li>
            ))}
          </ul>
          <div className={s.price}>
            {P.earlyBird && <span className={s.priceTag}>Early bird</span>}
            <span className={s.priceNow}>₹{price}</span>
            {P.earlyBird && <span className={s.priceWas}>₹{P.price.full}</span>}
            <span className={s.pricePer}>per person</span>
          </div>
          <div className="btn-row">
            <Link href="/after-party#book" className="btn btn-primary btn-lg" onClick={() => track('cta_click', { cta: 'after_party', location: 'home_section' })}>
              Book the after party <Icon name="arrowRight" />
            </Link>
            <Link href="/after-party" className="btn btn-ghost btn-lg">
              See details
            </Link>
          </div>
          <p className={s.spotMeta}>
            <Icon name="pin" size={16} /> {P.venue.name}, {P.venue.area} · Queries: {partyContactsText()}
          </p>
        </div>
        <div className={s.spotPosters}>
          {P.nights.map((n, i) => (
            <Reveal key={n.slug} delay={i * 120} className={`${s.spotPoster} ${i ? s.spotPosterB : s.spotPosterA}`}>
              <Link href={`/after-party?night=${n.slug}#book`} aria-label={`Book the ${n.name}, ${n.dateLabel}`}>
                <Image src={n.poster.src} alt={`${n.name} poster: ${n.dateLabel}, ${P.venue.name}`} width={n.poster.width} height={n.poster.height} sizes="(max-width: 860px) 45vw, 260px" />
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
