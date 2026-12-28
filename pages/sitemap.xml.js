import { SITE, STALL_BOOKING_OPEN } from '@/lib/config/site';
import { TABLE_BOOKING } from '@/lib/config/tableBooking';
import { liveLineup } from '@/lib/server/brandKits';

const ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/winter-carnival', priority: '0.95', changefreq: 'daily' },
  ...(STALL_BOOKING_OPEN ? [{ path: '/book-a-stall', priority: '0.9', changefreq: 'weekly' }] : []),
  ...(TABLE_BOOKING.enabled ? [{ path: '/book', priority: '0.9', changefreq: 'weekly' }] : []),
  { path: '/lineup', priority: '0.8', changefreq: 'daily' },
  { path: '/after-party', priority: '0.6', changefreq: 'monthly' },
  { path: '/workshops', priority: '0.8', changefreq: 'weekly' },
  { path: '/workshops/clay-polaroid-frame', priority: '0.7', changefreq: 'weekly' },
  { path: '/workshops/vision-board', priority: '0.7', changefreq: 'weekly' },
  { path: '/brands', priority: '0.7', changefreq: 'weekly' },
  { path: '/past-events', priority: '0.6', changefreq: 'monthly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.2', changefreq: 'yearly' },
  { path: '/terms', priority: '0.2', changefreq: 'yearly' },
];

export async function getServerSideProps({ res }) {
  const today = new Date().toISOString().slice(0, 10);
  const brands = (await liveLineup()).map((b) => ({ path: `/lineup/${b.slug}`, priority: '0.6', changefreq: 'weekly' }));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...ROUTES, ...brands].map((r) => `  <url><loc>${SITE.url}${r.path === '/' ? '' : r.path}</loc><lastmod>${today}</lastmod><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`).join('\n')}
</urlset>`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=3600');
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function Sitemap() {
  return null;
}
