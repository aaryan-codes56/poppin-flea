import { useEffect, useState } from 'react';
import Image from 'next/image';
import Layout from '@/components/layout/Layout';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/ui/Reveal';
import SectionHeading from '@/components/ui/SectionHeading';
import { Snow } from '@/components/ui/motion';
import AfterPartyForm from '@/components/forms/AfterPartyForm';
import { AFTER_PARTY as P, nightBySlug, nightOpen, partyTel, partyWhatsApp, pricePerPerson } from '@/lib/config/afterParty';
import s from '@/components/sections/afterparty.module.css';

function ContactCard() {
  return (
    <div className={s.contact}>
      <span className={s.contactIcon} aria-hidden="true">
        <Icon name="phone" size={26} />
      </span>
      <ul className={s.contactRows}>
        {P.contacts.map((c) => (
          <li key={c.phone} className={s.contactRow}>
            <span className={s.contactName}>{c.name}</span>
            <a href={partyTel(c)} className={s.contactNum}>
              {c.display}
            </a>
            <span className={s.contactBtns}>
              <a href={partyWhatsApp(c, `Hi ${c.name}! I have a question about the Poppin After Party.`)} target="_blank" rel="noopener noreferrer" className={`${s.contactBtn} ${s.contactBtnWa}`} aria-label={`WhatsApp ${c.name}`}>
                <Icon name="whatsapp" size={18} />
              </a>
              <a href={partyTel(c)} className={s.contactBtn} aria-label={`Call ${c.name}`}>
                <Icon name="phone" size={18} />
              </a>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AfterParty() {
  const [night, setNight] = useState('');
  const price = pricePerPerson();

  // QR codes on the posters link here with ?night=… so that night is ready to book.
  useEffect(() => {
    const n = nightBySlug(new URLSearchParams(window.location.search).get('night') || '');
    if (n && nightOpen(n)) setNight(n.slug);
  }, []);

  function book(slug) {
    setNight(slug);
    requestAnimationFrame(() => document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  return (
    <Layout
      stickyCta={false}
      seo={{
        title: `${P.name}: house music by ${P.dj} · 26 & 31 Dec, Patna`,
        description: `Poppin After Party at ${P.venue.name}, Patna: house music by ${P.dj} on Sat 26 Dec from 6 PM and on 31st Night.${P.earlyBird ? ` Early bird ₹${P.price.earlyBird} per person (₹${P.price.full} later).` : ` ₹${P.price.full} per person.`} Book online.`,
      }}
    >
      <div className={s.page}>
        <header className={`${s.hero} tone-dark`}>
          <Snow count={22} />
          <div className={`container ${s.heroInner}`}>
            <p className={s.presents}>
              <strong>{P.presentedBy}</strong> welcomes you to
            </p>
            <h1 className={s.title}>
              <span className={s.chrome}>
                The Poppin <span className="display-italic">After Party.</span>
              </span>
            </h1>
            <p className={s.tagline}>Not for normal people</p>
            <p className={s.djLabel}>House music by</p>
            <p className={s.dj}>{P.dj}</p>
            <div className={s.price}>
              {P.earlyBird && <span className={s.priceTag}>Early bird</span>}
              <span className={s.priceNow}>₹{price}</span>
              {P.earlyBird && <span className={s.priceWas}>₹{P.price.full}</span>}
              <span className={s.pricePer}>per person</span>
            </div>
            <div className="btn-row" style={{ justifyContent: 'center' }}>
              <a href="#book" className="btn btn-primary btn-lg">
                Book now <Icon name="arrowRight" />
              </a>
              <a href="#nights" className="btn btn-ghost btn-lg">
                See both nights
              </a>
            </div>
            <a href={P.venue.mapUrl} target="_blank" rel="noopener noreferrer" className={s.venueLink}>
              <Icon name="pin" size={16} /> {P.venue.name}, {P.venue.area}
            </a>
          </div>
          <div className={s.strip}>
            <p className={`container ${s.stripInner}`}>
              <span className={s.stripGroup}>
                Sat 26 Dec <span className={s.star} aria-hidden="true">✦</span> From 6 PM
              </span>
              <span className={`${s.star} ${s.stripSep}`} aria-hidden="true">✦</span>
              <span className={s.stripGroup}>
                31st Night <span className={s.star} aria-hidden="true">✦</span> Coming soon
              </span>
            </p>
          </div>
        </header>

        <section className={`section ${s.dark} tone-dark`} id="nights" aria-labelledby="nights-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
          <div className="container">
            <SectionHeading
              id="nights-title"
              eyebrow={`${P.venue.name} · ${P.venue.area}`}
              title={
                <>
                  Two nights, <span className="display-italic">one DJ.</span>
                </>
              }
              intro={`${P.dj} is spinning house at both. Flea’s closed, house is open: pick your night and book your spot.`}
              align="center"
            />
            <ul className={s.nights}>
              {P.nights.map((n, i) => {
                const open = nightOpen(n);
                return (
                  <Reveal as="li" key={n.slug} className={`${s.night} ${n.accent === 'gold' ? s.nightGold : ''}`} delay={i * 90}>
                    <a href={n.poster.src} target="_blank" rel="noopener noreferrer" className={s.nightPoster} aria-label={`Open the ${n.name} poster full size`}>
                      <Image src={n.poster.src} alt={`${n.name} poster: ${n.dateLabel}, ${P.venue.name}`} width={n.poster.width} height={n.poster.height} sizes="(max-width: 760px) 90vw, 480px" />
                    </a>
                    <div className={s.nightBody}>
                      <p className={s.nightDay}>
                        {n.dayLabel} {n.dayNum} Dec
                      </p>
                      <h3 className={s.nightName}>{n.name}</h3>
                      <p className={s.nightTag}>{n.tagline}</p>
                      <ul className={s.nightMeta}>
                        <li>
                          <Icon name="clock" size={16} /> {n.time}
                        </li>
                        <li>
                          <Icon name="star" size={16} /> House music by {P.dj}
                        </li>
                        <li>
                          <Icon name="ticket" size={16} /> ₹{price} per person{P.earlyBird ? ` (early bird, ₹${P.price.full} later)` : ''}
                        </li>
                      </ul>
                      <div className={s.nightActions}>
                        {open ? (
                          <button type="button" className="btn btn-burgundy" onClick={() => book(n.slug)}>
                            Book for {n.dayNum} Dec <Icon name="arrowRight" />
                          </button>
                        ) : (
                          <span className={s.closed}>Bookings closed</span>
                        )}
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>

        <section className={`section ${s.blush}`} id="book" aria-labelledby="book-title" style={{ scrollMarginTop: 'var(--nav-h)' }}>
          <div className="container">
            <SectionHeading
              id="book-title"
              eyebrow="Book your spot"
              title={
                <>
                  Get on <span className="display-italic">the list.</span>
                </>
              }
              intro="Fill in your details, pay by UPI and enter your transaction ID. We’ll email you that we’ve received your booking, then again once the team confirms it."
              align="center"
            />
            <div className={s.form}>
              <AfterPartyForm selected={night} onSelect={setNight} />
            </div>
          </div>
        </section>

        <section className={`section ${s.dark} tone-dark`} aria-labelledby="ap-contact">
          <div className={`container ${s.contactWrap}`}>
            <SectionHeading
              id="ap-contact"
              eyebrow="Bookings & queries"
              title={
                <>
                  See you on <span className="display-italic">the dance floor.</span>
                </>
              }
              intro="Questions about entry, payment or your booking? Call or WhatsApp:"
              align="center"
            />
            <ContactCard />
            <p className={s.credits}>
              {P.presentedBy} welcomes you · An event by {P.organisers.join(' and ')} · {P.venue.name}, {P.venue.area}
            </p>
          </div>
        </section>
      </div>
    </Layout>
  );
}
