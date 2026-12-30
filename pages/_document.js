import { Html, Head, Main, NextScript } from 'next/document';
import Splash, { splashCss, splashHeadScript } from '@/components/layout/Splash';
import { WINTER_CARNIVAL as EV, eventEnded } from '@/lib/config/event';

export default function Document() {
  return (
    <Html lang="en-IN">
      <Head>
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <meta name="theme-color" content="#2b0710" />
        <meta name="format-detection" content="telephone=no" />
        {/* `js`: JS is running, so scroll-reveal styles only apply when they can be undone.
            `pp-cursor`: Poppin cursor everywhere except the admin panel (see CursorFx). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "var h=document.documentElement;h.classList.add('js');if(!/^\\/admin(\\/|$)/.test(location.pathname))h.classList.add('pp-cursor')",
          }}
        />
        {/* First-visit loading screen: skip it before paint when it is not wanted. */}
        <script dangerouslySetInnerHTML={{ __html: splashHeadScript }} />
        <style dangerouslySetInnerHTML={{ __html: splashCss }} />
        <noscript>
          <style>{'#pp-splash{display:none}'}</style>
        </noscript>
      </Head>
      <body>
        <Splash
          tagline={
            eventEnded()
              ? `<span>That’s a wrap</span> <span>· <b>Thank you, Patna!</b></span>`
              : `<span>${EV.name.replace('Poppin ', '')}</span> <span><b>${EV.dateLabel.replace(' 2026', '')}</b> · ${EV.city}</span>`
          }
        />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
