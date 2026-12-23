import Layout from '@/components/layout/Layout';
import PageHeader from '@/components/layout/PageHeader';
import { BrandWall, PartnerWall } from '@/components/sections/Showcase';
import { StallSpotlight } from '@/components/sections/EventSections';
import { LineupSection } from '@/components/sections/Lineup';
import { liveLineup } from '@/lib/server/brandKits';

export default function Brands({ lineup }) {
  return (
    <Layout
      seo={{
        title: 'Brands at Poppin',
        description: 'Independent brands and home-grown businesses that have set up shop at Poppin flea markets in Patna.',
      }}
    >
      <PageHeader
        eyebrow="Brand directory"
        title={
          <>
            The brands that make <span className="display-italic">Poppin pop.</span>
          </>
        }
        intro="Meet the brands at Poppin Winter Carnival 2026, plus the independent businesses that have set up shop at previous Poppin markets. We only list brands we can verify."
      />
      <LineupSection brands={lineup} tone="white" />
      <BrandWall heading={lineup.length > 0} lineup={lineup} />
      <PartnerWall />
      <StallSpotlight />
    </Layout>
  );
}

// Approved brand kits appear here within a couple of minutes of going live.
export async function getStaticProps() {
  return { props: { lineup: await liveLineup() }, revalidate: 120 };
}
