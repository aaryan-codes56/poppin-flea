import Link from 'next/link';
import Icon from '../ui/Icon';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { imgUrl } from '@/lib/images';
import s from './lineup.module.css';

export function initials(name) {
  const w = String(name || '').replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean);
  if (!w.length) return 'P';
  return (w.length === 1 ? w[0].slice(0, 2) : w[0][0] + w[w.length - 1][0]).toUpperCase();
}

export function LineupCard({ brand, index = 0 }) {
  const cover = brand.photos[0];
  return (
    <Reveal as="li" delay={(index % 3) * 70} className={s.cell}>
      <Link href={`/lineup/${brand.slug}`} className={s.card}>
        <span className={s.cover}>
          {cover && <img src={imgUrl(cover, 700)} alt="" loading="lazy" />}
        </span>
        <span className={s.body}>
          <span className={s.logo}>
            {brand.logoUrl ? <img src={imgUrl(brand.logoUrl, 200)} alt={`${brand.brandName} logo`} loading="lazy" /> : <span aria-hidden="true">{initials(brand.brandName)}</span>}
          </span>
          {brand.category && <span className={s.cat}>{brand.category}</span>}
          <span className={s.name}>{brand.brandName}</span>
          {brand.tagline && <span className={s.tagline}>“{brand.tagline}”</span>}
          <span className={s.more}>
            Meet the brand <Icon name="arrowRight" size={16} />
          </span>
        </span>
      </Link>
    </Reveal>
  );
}

// Homepage, carnival page and brands page section. Hidden until at least one
// brand is live. Shows live brands up to `limit`, then a "Show all" button to /lineup.
export function LineupSection({ brands, limit = 12, tone = 'cream' }) {
  if (!brands || !brands.length) return null;
  return (
    <section className={`section ${tone === 'cream' ? 'bg-cream' : 'bg-white'}`} aria-labelledby="lineup-title">
      <div className="container">
        <div className={s.head}>
          <SectionHeading
            id="lineup-title"
            eyebrow="The 2026 line-up"
            title={
              <>
                Brands at the <span className="display-italic">Winter Carnival.</span>
              </>
            }
            intro="Meet the independent brands setting up shop at Cafe The Cartel this Christmas."
          />
        </div>
        <ul className={s.grid}>
          {brands.slice(0, limit).map((b, i) => (
            <LineupCard key={b.slug} brand={b} index={i} />
          ))}
        </ul>
        <Reveal className={s.foot}>
          {brands.length > limit ? (
            <Link href="/lineup" className="btn btn-outline">
              Show all {brands.length} brands <Icon name="arrowRight" />
            </Link>
          ) : (
            <Link href="/lineup" className="link">
              See the full line-up
            </Link>
          )}
        </Reveal>
      </div>
    </section>
  );
}
