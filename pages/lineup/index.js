import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import Icon from '@/components/ui/Icon';
import { LineupCard } from '@/components/sections/Lineup';
import { TableCta } from '@/components/sections/EventSections';
import { WINTER_CARNIVAL as E } from '@/lib/config/event';
import { STALL_BOOKING_OPEN } from '@/lib/config/site';
import { liveLineup } from '@/lib/server/brandKits';
import s from '@/components/sections/lineup.module.css';

export default function Lineup({ brands }) {
  return (
    <Layout
      seo={{
        title: 'The 2026 line-up',
        description: `Meet the independent brands at ${E.name}, 23–25 December at Cafe The Cartel, Patna.`,
      }}
    >
      <PageHeader
        eyebrow={E.name}
        title={
          <>
            Meet the <span className="display-italic">line-up.</span>
          </>
        }
        intro="Independent, home-grown brands setting up shop this Christmas. New brands are added as their stalls are confirmed."
      />
      <section className="section bg-cream">
        <div className="container">
          {brands.length ? (
            <ul className={s.grid}>
              {brands.map((b, i) => (
                <LineupCard key={b.slug} brand={b} index={i} />
              ))}
            </ul>
          ) : (
            <div className={s.empty}>
              <h2 className={s.h}>The line-up drops soon.</h2>
              <p className="muted" style={{ marginTop: '0.5rem' }}>
                We’re confirming this year’s brands now. Follow us on Instagram or check back closer to the carnival.
              </p>
              <div className={s.actions} style={{ justifyContent: 'center' }}>
                {STALL_BOOKING_OPEN && (
                  <Link href="/book-a-stall" className="btn btn-primary">
                    Book a stall <Icon name="arrowRight" />
                  </Link>
                )}
                <Link href="/brands" className="btn btn-outline">
                  Past brands
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
      <TableCta />
    </Layout>
  );
}

export async function getStaticProps() {
  return { props: { brands: await liveLineup() }, revalidate: 300 };
}
