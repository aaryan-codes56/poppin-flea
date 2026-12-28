import Image from 'next/image';
import Layout from '@/components/layout/Layout';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/ui/Reveal';
import SectionHeading from '@/components/ui/SectionHeading';
import { Snow } from '@/components/ui/motion';
import { CONTACT } from '@/lib/config/site';
import { AFTER_PARTY as P } from '@/lib/config/afterParty';
import s from '@/components/sections/afterparty.module.css';

// The After Party (26 Dec) is over: this page is now its wrap-up. Bookings
// are closed in lib/config/afterParty.js; past bookings stay in the admin.
export default function AfterParty() {
  const night = P.nights[0];
  return (
    <Layout
      stickyCta={false}
      seo={{
        title: `${P.name}: that’s a wrap · 26 Dec, Patna`,
        description: `That’s a wrap on the Poppin After Party: house music by ${P.dj} at ${P.venue.name}, Patna, on Saturday 26 December. Thank you for dancing with us! Follow ${CONTACT.instagramHandle} for the next one.`,
        image: night.poster.src,
        imageAlt: `${P.name} poster`,
      }}
    >
      <div className={s.page}>
        <header className={`${s.hero} tone-dark`}>
          <Snow count={22} />
          <div className={`container ${s.heroInner}`}>
            <p className={s.presents}>
              <strong>{night.dateLabel}</strong> at {P.venue.name}
            </p>
            <h1 className={s.title}>
              <span className={s.chrome}>
                The Poppin <span className="display-italic">After Party.</span>
              </span>
            </h1>
            <p className={s.wrapStamp}>That’s a wrap!</p>
            <p className={s.tagline}>Not for normal people</p>
            <p className={s.djLabel}>House music by</p>
            <p className={s.dj}>{P.dj}</p>
            <p className={s.thanks}>Flea’s closed, house was open. Thank you to everyone who danced with us the night after the carnival.</p>
            <div className="btn-row" style={{ justifyContent: 'center' }}>
              <a href={CONTACT.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg">
                <Icon name="instagram" /> Follow {CONTACT.instagramHandle}
              </a>
              <a href="#night" className="btn btn-ghost btn-lg">
                About the night
              </a>
            </div>
          </div>
          <div className={s.strip}>
            <p className={`container ${s.stripInner}`}>
              <span className={s.stripGroup}>
                Sat 26 Dec <span className={s.star} aria-hidden="true">✦</span> {P.venue.name}
              </span>
              <span className={`${s.star} ${s.stripSep}`} aria-hidden="true">✦</span>
              <span className={s.stripGroup}>
                That’s a wrap <span className={s.star} aria-hidden="true">✦</span> Thank you, Patna
              </span>
            </p>
          </div>
        </header>

        <section className={`section ${s.dark} tone-dark`} id="night" aria-labelledby="night-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
          <div className="container">
            <SectionHeading
              id="night-title"
              eyebrow={`${P.venue.name}, ${P.venue.area}`}
              title={
                <>
                  One night, <span className="display-italic">one DJ.</span>
                </>
              }
              intro={`The day after Poppin Winter Carnival closed, ${P.dj} took over ${P.venue.name} with a night of house music.`}
              align="center"
            />
            <Reveal className={s.solo}>
              <a href={night.poster.src} target="_blank" rel="noopener noreferrer" className={s.soloPoster} aria-label={`Open the ${night.name} poster full size`}>
                <Image src={night.poster.src} alt={`${night.name} poster: ${night.dateLabel}, ${P.venue.name}`} width={night.poster.width} height={night.poster.height} sizes="(max-width: 760px) 80vw, 340px" />
              </a>
              <div className={s.soloBody}>
                <p className={s.nightDay}>
                  {night.dayLabel} {night.dayNum} Dec
                </p>
                <h2 className={s.nightName}>{night.name}</h2>
                <p className={s.nightTag}>{night.tagline}</p>
                <ul className={s.nightMeta}>
                  <li>
                    <Icon name="clock" size={16} /> {night.time}
                  </li>
                  <li>
                    <Icon name="star" size={16} /> House music by {P.dj}
                  </li>
                  <li>
                    <Icon name="pin" size={16} />{' '}
                    <a href={P.venue.mapUrl} target="_blank" rel="noopener noreferrer">
                      {P.venue.name}, {P.venue.area}
                    </a>
                  </li>
                </ul>
                <p className={s.closed}>That’s a wrap</p>
                <p className={s.soloCredits}>
                  {P.presentedBy} welcomed you. An event by {P.organisers.join(' and ')}.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

      </div>
    </Layout>
  );
}
