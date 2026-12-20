// Private brand-kit page for a confirmed vendor: /brand-kit/<ref>?t=<token>
import { useState } from 'react';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import Icon from '@/components/ui/Icon';
import BrandKitForm from '@/components/forms/BrandKitForm';
import { BRAND_KIT } from '@/lib/config/brandKit';
import { WINTER_CARNIVAL as E } from '@/lib/config/event';
import { CONTACT } from '@/lib/config/site';
import f from '@/components/forms/forms.module.css';
import p from '@/styles/pages.module.css';

function Message({ title, children }) {
  return (
    <section className="section bg-cream">
      <div className="container-narrow">
        <div className={p.formCard}>
          <div className={f.success}>
            <h2>{title}</h2>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function BrandKitPage({ invalid, refId, token, kit }) {
  const [done, setDone] = useState(false);
  const header = (
    <PageHeader
      eyebrow={`${E.fullName} · Brand kit`}
      title={kit ? <>Let’s show off <span className="display-italic">{kit.brandName}.</span></> : 'Brand kit'}
      intro={kit && !done && kit.status !== 'Live' ? `Your stall is confirmed! Share your logo, photos and story so we can feature you on the Poppin website and Instagram. ${BRAND_KIT.deadlineLabel ? `Please send it by ${BRAND_KIT.deadlineLabel}.` : 'Please send it as soon as possible.'}` : undefined}
    />
  );

  if (invalid) {
    return (
      <Layout stickyCta={false} seo={{ title: 'Brand kit', noindex: true }}>
        {header}
        <Message title="This link isn’t working">
          <p className="muted">Please use the exact link from your email or WhatsApp. If it still doesn’t work, call or WhatsApp {CONTACT.phone}.</p>
        </Message>
      </Layout>
    );
  }

  if (done) {
    return (
      <Layout stickyCta={false} seo={{ title: 'Brand kit received', noindex: true }}>
        {header}
        <Message title="Thank you! We’ve got your brand kit 🎉">
          <p className="muted">The Poppin team will review it and add your brand to the line-up. We’ll email you when it’s live. You can use this same link to update your kit until then.</p>
          <div className="btn-row">
            <button type="button" className="btn btn-outline" onClick={() => setDone(false)}>Edit my brand kit</button>
            <Link href="/winter-carnival" className="btn btn-burgundy">About the carnival <Icon name="arrowRight" /></Link>
          </div>
        </Message>
      </Layout>
    );
  }

  if (kit.status === 'Live') {
    return (
      <Layout stickyCta={false} seo={{ title: 'Brand kit', noindex: true }}>
        {header}
        <Message title="Your brand is live on the line-up! 🎉">
          <p className="muted">To change anything now, call or WhatsApp {CONTACT.phone} and we’ll reopen your kit.</p>
          <Link href={`/lineup/${kit.slug}`} className="btn btn-primary">See your brand page <Icon name="arrowRight" /></Link>
        </Message>
      </Layout>
    );
  }

  return (
    <Layout stickyCta={false} seo={{ title: 'Brand kit', noindex: true }}>
      {header}
      <section className="section bg-cream">
        <div className="container-narrow">
          <div className={p.formCard}>
            <BrandKitForm refId={refId} token={token} initial={kit} status={kit.status} reviewNote={kit.reviewNote} onDone={() => { setDone(true); window.scrollTo({ top: 0 }); }} />
          </div>
        </div>
      </section>
    </Layout>
  );
}

export async function getServerSideProps({ params, query, res }) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const { verifyBrandKitToken } = await import('@/lib/server/tokens');
  const { store } = await import('@/lib/server/store');
  const { parsePhotos } = await import('@/lib/server/brandKits');
  const refId = String(params.ref || '');
  const token = String(query.t || '');
  if (!verifyBrandKitToken(refId, token)) return { props: { invalid: true } };
  const kit = await store.get('brandKits', refId);
  if (!kit) return { props: { invalid: true } };
  return {
    props: {
      refId,
      token,
      kit: {
        status: kit.status,
        slug: kit.slug || '',
        brandName: kit.brandName || '',
        tagline: kit.tagline || '',
        description: kit.description || '',
        instagram: kit.instagram || '',
        logoUrl: kit.logoUrl || '',
        photos: parsePhotos(kit.photos),
        ownerName: kit.ownerName || '',
        ownerPhotoUrl: kit.ownerPhotoUrl || '',
        reviewNote: kit.reviewNote || '',
      },
    },
  };
}
