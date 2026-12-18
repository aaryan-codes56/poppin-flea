// Hidden campaign page: only reachable by its address or the universal QR code
// (admin → Christmas game). It is not linked anywhere on the site, not in the
// sitemap, and asks search engines not to index it (meta tag + X-Robots-Tag).
// Hidden is not private: anyone with the address can play.
import Seo from '@/components/layout/Seo';
import ChristmasGame from '@/components/christmas/ChristmasGame';

export default function ChristmasGamePage() {
  return (
    <>
      <Seo
        title="Decorate your Christmas tree"
        description="A Poppin Christmas challenge: decorate a tree in 60 seconds, earn your festive title and share it to your Story."
        noindex
        path="/christmas-game"
      />
      <ChristmasGame />
    </>
  );
}
