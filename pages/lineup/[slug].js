import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import Icon from '@/components/ui/Icon';
import Reveal from '@/components/ui/Reveal';
import { LineupCard, initials } from '@/components/sections/Lineup';
import { WINTER_CARNIVAL as E } from '@/lib/config/event';
import { liveLineup } from '@/lib/server/brandKits';
import { imgUrl } from '@/lib/images';
import s from '@/components/sections/lineup.module.css';

function Viewer({ photos, index, onClose, onMove, name }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, onMove]);

  return (
    <div className={s.viewer} role="dialog" aria-modal="true" aria-label={`${name} photos`} onClick={onClose}>
      <img src={imgUrl(photos[index], 1600)} alt={`${name} — photo ${index + 1} of ${photos.length}`} onClick={(e) => e.stopPropagation()} />
      <button type="button" className={s.viewerClose} onClick={onClose} aria-label="Close">
        <Icon name="close" />
      </button>
      {photos.length > 1 && (
        <div className={s.viewerNav} onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => onMove(-1)} aria-label="Previous photo">
            <Icon name="chevronLeft" />
          </button>
          <button type="button" onClick={() => onMove(1)} aria-label="Next photo">
            <Icon name="chevronRight" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function Brand({ brand, others }) {
  const [open, setOpen] = useState(-1);
  const close = useCallback(() => setOpen(-1), []);
  const move = useCallback((d) => setOpen((i) => (i + d + brand.photos.length) % brand.photos.length), [brand.photos.length]);

  return (
    <Layout
      seo={{
        title: `${brand.brandName} at ${E.name}`,
        description: (brand.tagline ? `${brand.tagline} — ` : '') + brand.description.slice(0, 140),
        image: brand.photos[0] ? imgUrl(brand.photos[0], 1200) : undefined,
        imageAlt: brand.brandName,
      }}
    >
      <PageHeader
        eyebrow={`${E.name} · Line-up`}
        title={brand.brandName}
        intro={brand.tagline ? `“${brand.tagline}”` : undefined}
      />
      <section className="section bg-cream">
        <div className={`container ${s.detail}`}>
          <Reveal>
            <div className={s.brandHead}>
              <span className={s.logo}>
                {brand.logoUrl ? <img src={imgUrl(brand.logoUrl, 240)} alt={`${brand.brandName} logo`} /> : <span aria-hidden="true">{initials(brand.brandName)}</span>}
              </span>
              <div>
                {brand.category && <p className={s.cat}>{brand.category}</p>}
                <h2 className={s.h}>About {brand.brandName}</h2>
              </div>
            </div>
            <p className={s.desc}>{brand.description}</p>

            <div className={s.owner}>
              {brand.ownerPhotoUrl && <img className={s.ownerImg} src={imgUrl(brand.ownerPhotoUrl, 300)} alt={brand.ownerName} />}
              <div>
                <p className={s.ownerLabel}>The face behind the brand</p>
                <p className={s.ownerName}>{brand.ownerName}</p>
              </div>
            </div>

            <div className={s.actions}>
              {brand.instagram && (
                <a className="btn btn-primary" href={`https://www.instagram.com/${brand.instagram}/`} target="_blank" rel="noopener noreferrer">
                  <Icon name="instagram" /> @{brand.instagram}
                </a>
              )}
              <Link href="/lineup" className="btn btn-outline">
                Full line-up
              </Link>
            </div>
          </Reveal>

          {brand.photos.length > 0 && (
            <Reveal delay={100}>
              <div className={s.shots}>
                {brand.photos.map((src, i) => (
                  <button key={src} type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${brand.photos.length}`}>
                    <img src={imgUrl(src, i === 0 ? 1100 : 600)} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
                  </button>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {others.length > 0 && (
        <section className="section bg-white">
          <div className="container">
            <h2 className={s.h} style={{ marginBottom: 'var(--sp-5)' }}>
              More brands at the carnival
            </h2>
            <ul className={s.grid}>
              {others.map((b, i) => (
                <LineupCard key={b.slug} brand={b} index={i} />
              ))}
            </ul>
          </div>
        </section>
      )}

      {open >= 0 && <Viewer photos={brand.photos} index={open} onClose={close} onMove={move} name={brand.brandName} />}
    </Layout>
  );
}

export async function getStaticPaths() {
  return { paths: [], fallback: 'blocking' };
}

export async function getStaticProps({ params }) {
  const all = await liveLineup();
  const brand = all.find((b) => b.slug === params.slug);
  if (!brand) return { notFound: true, revalidate: 60 };
  const others = all.filter((b) => b.slug !== brand.slug).slice(0, 3);
  return { props: { brand, others }, revalidate: 300 };
}
