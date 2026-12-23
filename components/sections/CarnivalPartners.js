import Image from 'next/image';
import Icon from '../ui/Icon';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { CARNIVAL_2026_PARTNERS as P } from '@/lib/data/partners';
import s from './partners.module.css';

// "Presented by / Sponsors / Official & venue partner" for Winter Carnival 2026.
export function CarnivalPartners({ tone = 'wine' }) {
  return (
    <section className={`section tone-dark ${tone === 'burgundy' ? 'bg-burgundy' : 'bg-wine'}`} aria-labelledby="carnival-partners-title">
      <div className="container">
        <SectionHeading
          id="carnival-partners-title"
          align="center"
          eyebrow="Poppin Winter Carnival 2026"
          title={
            <>
              Made possible by our <span className="display-italic">partners.</span>
            </>
          }
          intro="A big thank you to the partners and sponsors who make this year’s carnival bigger and better."
        />

        {/* Top row: Satvika | Garda Patna (centre, largest) | Cafe The Cartel.
            On phones Garda Patna comes first. */}
        <Reveal className={s.featured}>
          <div className={`${s.feature} ${s.featureSide}`}>
            <span className={s.label}>{P.presentedBy.role}</span>
            <Image src={P.presentedBy.logo.src} alt={`${P.presentedBy.name} logo`} width={P.presentedBy.logo.width} height={P.presentedBy.logo.height} sizes="(max-width: 860px) 70vw, 280px" className={s.presentedLogo} />
          </div>
          <a href={P.official.url} target="_blank" rel="noopener noreferrer" className={`${s.feature} ${s.featureLead} ${s.cardLink}`}>
            <span className={s.label}>{P.official.role}</span>
            <Image src={P.official.logo.src} alt={`${P.official.name} logo`} width={P.official.logo.width} height={P.official.logo.height} sizes="(max-width: 860px) 60vw, 280px" className={s.gardaLogo} />
            <Icon name="arrowUpRight" size={18} className={s.arrow} />
            <span className="visually-hidden"> (opens Instagram in a new tab)</span>
          </a>
          <div className={`${s.feature} ${s.featureSide}`}>
            <span className={s.label}>{P.venue.role}</span>
            <Image src={P.venue.logo.src} alt={`${P.venue.name} logo`} width={P.venue.logo.width} height={P.venue.logo.height} sizes="(max-width: 860px) 60vw, 240px" className={s.venueLogo} />
          </div>
        </Reveal>

        <Reveal className={s.group} delay={80}>
          <h3 className={s.label}>Sponsors</h3>
          <ul className={s.sponsors}>
            {P.sponsors.map((p) => (
              <li key={p.slug} className={s.tile}>
                <Image src={p.logo.src} alt={`${p.name} logo`} width={p.logo.width} height={p.logo.height} sizes="(max-width: 640px) 70vw, 260px" className={s.logo} />
              </li>
            ))}
          </ul>
        </Reveal>

      </div>
    </section>
  );
}
