import Image from 'next/image';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import Reveal from '@/components/ui/Reveal';
import SectionHeading from '@/components/ui/SectionHeading';
import Icon from '@/components/ui/Icon';
import { PartnerWall } from '@/components/sections/Showcase';
import { WhatToExpect } from '@/components/sections/EventSections';
import { PAST_EVENTS } from '@/lib/data/events';
import { SITE } from '@/lib/config/site';
import { WINTER_CARNIVAL as E, eventEnded } from '@/lib/config/event';
import { CARNIVAL_2026_PARTNERS as PARTNERS } from '@/lib/data/partners';
import { liveLineup } from '@/lib/server/brandKits';
import { organizationSchema } from '@/lib/schema';
import p from '@/styles/pages.module.css';

const PILLARS = [
  { icon: 'store', title: 'Independent first', body: 'Poppin is built for home-grown businesses, small labels and first-time founders, not big-box retail.' },
  { icon: 'users', title: 'Community-driven', body: 'Every market is a meeting place: makers meet customers, neighbours meet neighbours, and new brands find their people.' },
  { icon: 'sparkle', title: 'Always an occasion', body: 'Each edition is tied to a celebration — Christmas, Valentine’s, Holi, Navratri — so shopping feels like a festival.' },
];

// Winter Carnival 2026 recap: what happened, each linking to its own page.
function CarnivalWrap({ brands }) {
  const items = [
    {
      href: '/lineup',
      title: brands > 0 ? `${brands} brands` : 'The brands',
      body: 'Independent labels, makers and food stalls in the line-up.',
    },
    {
      href: '/workshops',
      title: '4 workshops',
      body: 'Polaroid clay frames, vision boards, shell mirrors and face painting with Brew & Brush.',
    },
    {
      href: '/after-party',
      title: 'The After Party',
      body: 'House music by DR34M$ at Cafe The Cartel on 26 December.',
    },
  ];
  return (
    <section className="section bg-wine tone-dark" aria-labelledby="wc-wrap">
      <div className={`container ${p.wrapGrid}`}>
        <div>
          <SectionHeading
            id="wc-wrap"
            eyebrow={E.fullName}
            title={
              <>
                That’s a wrap on <span className="display-italic">the Winter Carnival.</span>
              </>
            }
            intro={`Three days, 23–25 December 2026, at ${E.venue.name} in Patna. Thank you to every brand, partner and visitor who came out and made it so special.`}
          />
          <Reveal as="dl" className={p.wrapCredits}>
            {[PARTNERS.presentedBy, PARTNERS.official, PARTNERS.venue].map((x) => (
              <div key={x.name}>
                <dt>{x.role}</dt>
                <dd>{x.name}</dd>
              </div>
            ))}
          </Reveal>
        </div>
        <ul className={p.wrapList}>
          {items.map((x, i) => (
            <Reveal as="li" key={x.href} delay={i * 90}>
              <Link href={x.href} className={p.wrapItem}>
                <strong>{x.title}</strong>
                <span>{x.body}</span>
                <Icon name="arrowRight" size={20} />
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function About({ brands = 0 }) {
  const ended = eventEnded();
  return (
    <Layout seo={{ title: 'About Poppin', description: SITE.description, jsonLd: organizationSchema() }}>
      <PageHeader
        eyebrow="About Poppin"
        title={
          <>
            Part market, <span className="display-italic">part celebration.</span>
          </>
        }
        intro="Poppin — Poppin’ Fun & Flea — is a community-driven flea market and lifestyle event platform from Patna, Bihar."
      />

      <section className="section bg-cream">
        <div className={`container ${p.twoCol}`}>
          <div>
            <SectionHeading eyebrow="Our story" title="Bringing Patna’s makers and shoppers together." />
            <Reveal className={p.prose}>
              <p>
                Poppin brings independent businesses, brands and entrepreneurs together with the customers who love discovering them. Our
                markets mix shopping, food and festive atmosphere, so a stall at Poppin is as much about meeting people as it is about selling.
              </p>
              <p>
                Poppin is presented together with our official partner <strong>Garda Patna</strong>, a unit of Garda Media Pvt Ltd. Along the way
                we’ve worked with venue partners like Cafe Buddy’s Espresso, Kiki Cafe and Cafe The Cartel, and co-produced bigger celebrations
                such as the Garda Holi Festival and Garda Garba.
              </p>
              <p>
                Our December 2025 edition welcomed Satvika Celebration as Official Celebration Partner and Dream Maker as Official Décor Partner.
                {ended
                  ? ' On 23–25 December 2026 we went bigger with the Poppin Winter Carnival at Cafe The Cartel: three days of independent brands, food, craft workshops and a house After Party to close it out.'
                  : ' On 23–25 December 2026 we’re back at Cafe The Cartel, going bigger with the Poppin Winter Carnival.'}
              </p>
            </Reveal>
            <Reveal className={p.aboutCtas}>
              <Link href="/winter-carnival" className="btn btn-burgundy">
                {ended ? 'The Winter Carnival' : 'Winter Carnival 2026'} <Icon name="arrowRight" />
              </Link>
              <Link href="/past-events" className="btn btn-outline">
                {PAST_EVENTS.length} past events
              </Link>
            </Reveal>
          </div>
          <Reveal className={p.aboutImage} delay={120}>
            <Image src="/christmas-flea-2024.jpg" alt="Visitors at a Poppin Christmas market beside a glowing snowman" fill sizes="(max-width: 900px) 92vw, 45vw" className={p.cover} />
          </Reveal>
        </div>
      </section>

      {ended && <CarnivalWrap brands={brands} />}

      <section className="section bg-cream-deep" aria-labelledby="pillars">
        <div className="container">
          <SectionHeading id="pillars" eyebrow="What we stand for" title="Three things every Poppin gets right." />
          <ul className={p.pillars}>
            {PILLARS.map((x, i) => (
              <Reveal as="li" key={x.title} delay={i * 90} className={p.pillar}>
                <Icon name={x.icon} size={28} />
                <h3>{x.title}</h3>
                <p className="muted">{x.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <div id="partners">
        <PartnerWall />
      </div>
      <WhatToExpect tone="dark" />
    </Layout>
  );
}

export async function getStaticProps() {
  // Live line-up count for the carnival recap (refreshed every 10 minutes).
  const lineup = await liveLineup().catch(() => []);
  return { props: { brands: lineup.length }, revalidate: 600 };
}
