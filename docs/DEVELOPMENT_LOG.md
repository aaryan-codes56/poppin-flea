# Development Log

All work was done locally on 10 November 2026. Nothing was committed, pushed or deployed.

## 1. Audit & research
- Read the whole repo, live site and available public sources. Findings went into a project audit (removed in December 2026; see Git history).
- Instagram was only partly visible without login (12 recent posts, no captions). Login was not attempted.
- The owner then shared two official 2025 partner posters, confirming **Satvika Celebration** (Official Celebration Partner), **Dream Maker** (Official Décor Partner) and **Garda Patna** as the co-presenting official partner. Research trail → `BRAND_RESEARCH.md`.

## 2. Dependencies
- `next` 16.0.7 → **16.4.6** (same major) — fixes critical advisories (unauthenticated RCE, middleware bypass, SSRF).
- `react` / `react-dom` → 19.3.1, `nodemailer` 7 → **10.5** (address-parser/header-injection advisories).
- `npm audit fix` for transitive packages. Result: **0 vulnerabilities**. No new runtime dependencies were added.

## 3. Security fixes
- Server-side admin auth (scrypt hashes, HMAC-signed HttpOnly SameSite=Strict cookie, 8 h), roles (admin/staff), Origin check on writes, rate limits on login, public forms and admin APIs.
- All admin APIs wrapped in `withAdmin`; `/admin` checks the session on the server.
- Removed the hard-coded Cloudinary secret from `scripts/test_cloudinary.js` (**the secret remains in Git history and must be rotated**). `check_env.js` no longer prints secrets.
- On-spot bookings require a session; `confirmPayment` reads booking data from the sheet, not the request; status values whitelisted; uploads limited to images ≤ 5 MB; emails HTML-escaped; formula-injection protection for Sheets and CSV; PII logging removed; security headers; admin/API `noindex`.

## 4. Data layer
- `lib/server/store.js`: one tab per collection in the existing spreadsheet (`Vendor Enquiries`, `Announcements`, `Subscribers`), or `.data/*.json` locally.
- `lib/server/bookings.js`: table bookings, same Sheet1 layout (A–N), with a local driver.
- Development defaults: `DATA_DRIVER=local`, `EMAIL_DRIVER=log`; Cloudinary uploads skipped in local mode.

## 5. UI
- New design system, layout, 9 public pages, 404, sitemap, robots, OG image (`public/og/winter-carnival-2026.jpg`) and a trimmed logo (`public/brand/poppin-logo.png`) generated from the existing logo.
- Removed old CSS modules, old Navbar/Footer, the duplicate `Home.module 2.css` and the unused Next starter SVGs.

## 6. Incidents & fixes during testing
- **Production spreadsheet touched once (unintended).** The first `npm run build` ran in production mode with `.env.local`, so the homepage's build-time read created an empty **"Announcements" tab with a header row** in the live spreadsheet. A read-only check confirmed nothing else changed (`Sheet1` untouched). Fixes: reads can no longer create tabs (only writes do), tab creation is safe under concurrent requests, and `npm run build:local` / `start:local` force local drivers. The empty tab was left in place; production would create the same tab on first use, and you can delete it.
- Hydration mismatch from floating-point differences in the string-lights SVG → coordinates rounded.
- Horizontal overflow at 360 px on three pages → grids changed to `minmax(0, 1fr)`, decorative stamp kept inside the card.
- Double-click on the enquiry form created two records → client in-flight guard + server per-key lock (verified: 3 parallel requests → 1 record).
- Stall-booking steps list rendered one word per line → markup fixed.
- Low-contrast gold eyebrows, muted text on red and the WhatsApp button → colours adjusted to meet WCAG AA.
- Next 16.4 dev auto-generated an `AGENTS.md` → removed and disabled with `agentRules: false`.
- Replaced the deprecated `priority` image prop with `preload` + `loading="eager"` on above-the-fold images.

## 7. Round 2 (owner feedback, same day)
- **Simple local login:** username `admin`, password set in `.env.development.local` (local only; production uses its own hash in Vercel). Login field now accepts a plain username.
- **Stall booking only:** `NEXT_PUBLIC_TABLE_BOOKING_ENABLED=false`. `/book` redirects to `/book-a-stall` (server-side), the dashboard hides the table-booking tab and stats, the table-reservation terms are hidden, and the booking API refuses public table bookings. All table-booking code is kept for later.
- **Dashboard:** one-tap status buttons (Contacted, Interested, Approved, Payment Pending, Confirmed, Rejected) in the enquiry details panel.
- **Instagram:** 12 public posts and reels from the @poppinflea grid shown through Instagram's official embeds (`lib/data/instagram.js`, `components/ui/InstagramCarousel.js`) on the homepage and `/past-events`. Nothing is downloaded or re-hosted; embeds load only when scrolled into view. Privacy policy updated.
- **Brand corrections from Instagram:** the stall sign reads **Haut de Scents** (perfume), not "Hout de Scents". Added six brands listed in Poppin's own reel "Stalls to Must Visit at Poppin": Nirva Nook, Femora Candles, Lady With Jewellers, Saanjh, Lumetia Candles, Words & Pages. 10 brands → category filters switched on.
- **Motion:** `components/ui/motion.js` (no new dependencies): CSS snowfall, word-by-word headline reveal, pointer parallax on the hero collage, Ken Burns hero photo, 3D tilt + glare on cards, count-up stats strip, countdown digit tick, scroll progress bar, auto-hiding navbar, button shine, partner-name marquee, confetti on a successful enquiry. All respect `prefers-reduced-motion`.
- **Gallery:** supports short videos (`video:` field) with hover preview and a lightbox player.
- Fixed: Turbopack cache corruption after a parallel build (cleared `.next`); `getStaticProps` redirect not allowed at build time → moved `/book` to `getServerSideProps`; React key warning in the headline splitter.

## 8. Mobile fixes (11 Nov 2026)
- **Navbar cut off on small phones:** three elements were wider than a 320 px screen (stats-strip button, "Venue to be announced" badge on the carnival page, a partner card), which made the whole page wider than the phone. Fixed each one and added a page-wide guard (`overflow-x: clip`). The navbar no longer auto-hides on phones/tablets, and the open mobile menu drops the blur so it can't get trapped on iOS.
- **Footer links not responding:** the sticky bottom "Book a stall / WhatsApp / Call" bar sat on top of the footer links. It now hides whenever the footer is on screen and while a form field is focused. Footer links are 44 px tall tap targets. The dev-only Next.js badge is disabled (it covered "Privacy policy" locally).
- **Form tapping issues:** error messages no longer pop in when leaving a field (they moved the next field mid-tap); errors show on submit. Removed the tap delay (`touch-action: manipulation`), added scroll margins so focused fields aren't hidden under the navbar, and made the consent row a larger target.
- **Local dev crashes:** iCloud Desktop sync was creating duplicate files ("LOG 2") inside the Next.js cache. The cache now lives in `.next.nosync` (ignored by iCloud), with `.next` as a symlink, local only.
- README rewritten as a project showcase with screenshots; local test password removed from public docs.

## 9. Venue confirmed (13 Dec 2026)
- Venue set to **Cafe The Cartel**, Vidyapati Marg, beside Vidyapati Bhawan, Lodipur, Patna 800001 (near Income Tax Golamber), the same venue as Poppin Christmas 2025, in `lib/config/event.js`.
- New `VenueChip` component replaces every "Venue to be announced" badge; it shows the venue name and opens Google Maps.
- Updated: event page "At a glance" (address + directions), stall info table, stall spotlight list, FAQs, homepage and event page search descriptions, Event structured data (street address + postcode), vendor confirmation email, About copy, newsletter and Instagram copy.
- Social preview image regenerated with "Cafe The Cartel · Patna" under a new file name so WhatsApp and Instagram fetch the new version.
- Daily timings are still "to be announced".

## 10. Table booking live + latest Instagram (14 Dec 2026)
- **Table booking switched on** for Poppin Winter Carnival 2026 at Cafe The Cartel: 23, 24, 25 Dec; hourly 45-minute slots 4–9 PM; Indoor 16 + Library (Smoking) 4 adults per slot (same as 2025). **Free this year**: no price, QR, transaction ID or screenshot. Bookings are confirmed instantly with a confirmation email; queries number 8409455524.
- New `/book` page: day, area and slot pickers with live seats left, validation, instant confirmation screen with directions. Paid flow kept behind `payment.required`.
- Booking API: a lock around "check capacity → assign reference → save" prevents overbooking and duplicate references when people book at the same moment (tested: 3 simultaneous bookings for a 4-seat slot → 2 confirmed, 1 refused).
- Google Sheets: reference, date and time are saved as plain text, and values read back are normalised (e.g. `24/12/2026`, `4:00 PM`), so capacity checks don't depend on the sheet's cell formatting.
- Emails rewritten for free bookings (no payment/voucher text); cancellation email updated.
- Dashboard: Table bookings tab back (day filter, search, guest totals; payment columns hidden while free); overview shows table bookings, guests booked and guests arrived.
- Site: "Book a Table" in the navigation and footer, a "Save your table" section on the homepage and Winter Carnival page, a table FAQ, free-booking terms, `/book` in the sitemap.
- Instagram: added the Winter Carnival 2026 reels and posters from the @poppinflea grid (26 Nov – 7 Dec 2026), newest first on the homepage; Past Events keeps the 2025 posts.
- Not done: a live test booking against the real Google Sheet (blocked by the local permission system, which treats writing test data to production as risky). Please do one real test booking after deploy (see the hand-over notes).

## 11. Timings confirmed (14 Dec 2026)
- Event timings set to **4 PM – 9 PM daily**, same as 2025 (`lib/config/event.js`).
- Shown in the hero facts, the "three days" section, the event page (description and "At a glance"), FAQs and the vendor confirmation email.
- Countdown now runs to 4 PM IST on 23 December; the "happening now" message ends at 9 PM on 25 December.
- Event structured data now has exact start/end times (2026-12-23T16:00+05:30 to 2026-12-25T21:00+05:30).

## 12. Book a table everywhere + full small-screen pass (14 Dec 2026)
- "Book a table" sits next to "Book a stall" in the navbar (short "Table" / "Stall" labels under 520 px), the homepage and Winter Carnival heroes, the phone bottom bar, the mobile menu and the footer.
- Hero badges: "Stall pre-bookings open" and "Table bookings open · Free", both tappable.
- Admin portal on phones: tables become labelled cards; the menu tabs no longer stretch the page; stats in two columns; toolbars stack.
- Checked with a stricter test that measures every element against the screen edge (the page-wide overflow guard can hide overflow from a simple width check): 10 public pages at 320/390/1024 px and all 5 admin tabs at 320/390/768 px, no overflow and no console errors.

## 13. Brand kits + 2026 line-up (16 Dec 2026)
- **Why a built-in form instead of Google Forms:** photos stay with the right vendor automatically, nobody needs a Google login, and an approved kit goes straight onto the website without copying anything by hand.
- **Flow:** Dashboard → Brand kits → "Request from N confirmed" (or "Request brand kit" in a vendor's details) → the vendor gets an email with a private link (`/brand-kit/<ref>?t=<signed token>`) → fills in name, tagline/quote, description (60–700 characters), Instagram, logo (optional), 3–5 photos and an owner photo → organiser email alert → review in the dashboard → **Approve & publish** or **Request changes** (the note is shown to the vendor and emailed) → live on `/lineup/<slug>` and in the line-up section on the homepage and carnival page.
- Only vendors marked **Confirmed** can be sent a request. Links are HMAC-signed per reference; a vendor can edit until the kit goes live, then it's locked (they call to reopen; the team can unpublish).
- **Images:** resized in the browser (photos max 1800 px, logos 1200 px, under 3 MB) so each upload stays under Vercel's request limit; one file per request; JPG/PNG/WebP up to 4 MB checked again on the server. Stored on Cloudinary under `poppin_brand_kits/<ref>/` (full path in the public ID, so it works in either Cloudinary folder mode). A submission can only reference images uploaded for that same kit. Locally, images go to `.data/uploads`. If Cloudinary isn't configured on the live site, uploads fail with a clear error instead of writing to the server disk.
- **Admin:** new Brand kits tab (filters by status, review drawer with photos, approve/publish, request changes, unpublish, email reminder, copy link, WhatsApp link, ZIP of all images via Cloudinary), four overview stats, and a brand-kit box in each confirmed vendor's details.
- **Public:** `/lineup`, `/lineup/[slug]` (story, owner spotlight, gallery with full-screen viewer, Instagram, more brands), on-demand refresh when a kit is published or unpublished, sitemap entries, brand photo used as the share image.
- **Data:** new `Brand Kits` sheet tab, created on first write.
- Fix found while testing: the "Please check the highlighted parts" message stayed visible after every field was fixed; it now hides itself.

## 14. Timings corrected: 4 PM onwards (16 Dec 2026)
- The carnival has no fixed closing time, so "4 PM – 9 PM daily" is now **"4 PM onwards, daily"** everywhere (hero, carnival page, FAQs, emails).
- Event structured data keeps the 4 PM start; the end is now the date only (2026-12-25), with no closing time.
- The countdown shows "happening now" until the end of 25 December.
- Table booking slots are unchanged (first at 4 PM, last at 9 PM); the wording now says "last slot 9 PM" so it doesn't read as a closing time.
- New share image `public/og/winter-carnival-2026-from-4pm.jpg` ("23–25 December · From 4 PM"), replacing the 4–9 PM one. The new file name also makes WhatsApp and Facebook fetch the new preview.

## 15. Opening loading screen (16 Dec 2026)
- A Poppin splash plays when someone first opens the site: the logo pops in on the burgundy background with rings, two confetti bursts, falling snow, bouncing dots and "Winter Carnival · 23–25 December · Patna", then fades into the page. It lasts about 2.5–3 seconds.
- `components/layout/Splash.js`, rendered from `pages/_document.js` with inline CSS and a tiny inline script, so it paints with the first HTML, before fonts or JS bundles load. It animates only transform and opacity, and the splash box is isolated (`contain: strict`) so it doesn't make the page underneath redo work.
- It leaves when the page has loaded, but not before 2.5 s, and never later than 3.5 s; tapping it skips it. It shows once per browser tab (sessionStorage), never on `/admin` or `/brand-kit`, and never without JavaScript. Reduced-motion users get a plain fade. `?nosplash` turns it off for testing.
- Logo for it: `public/brand/poppin-logo-pieces.webp`, the logo cut into 10 pieces in one sprite (560×256 per frame, 34 KB) so each letter can pop in on its own. The splash adds about 6 KB to each page's HTML (less when compressed).
- Tested on the production build at 320, 360, 375, 390, 414, 768 and 1280 px and in landscape (568×320, 844×390): fits every screen, no sideways scroll, page scrolls normally after, no console errors. On a phone CPU slowed 6×, frame rate, load time and background work matched the site with the splash turned off.

## 16. Poppin cursor (18 Dec 2026)
- On laptops and desktops the pointer is a Poppin-yellow comic arrow (black outline, offset shadow, like the logo); over links and buttons it turns teal with a yellow sparkle. A click makes a small confetti pop (yellow, teal, red dots and a ring).
- The cursors are real cursor images (`public/cursors/`, 32 px plus 64 px for Retina, SVG sources alongside), drawn by the operating system, so they can't lag. Set in `styles/globals.css` with zero-specificity selectors and a `--cursor-pointer` variable, so existing special cursors still win: text fields keep the text cursor, gallery photos keep zoom, full slots and disabled buttons keep not-allowed.
- `pp-cursor` class on `<html>` (head script in `_document`, kept in sync by `components/layout/CursorFx.js`) turns it on everywhere except `/admin`. Mouse/trackpad only (`hover: hover` and `pointer: fine`); phones are unchanged.
- The click pop (`CursorFx`) is mouse-only, skipped with reduced motion, uses only transform/opacity, removes itself after 0.65 s and allows at most 4 at once.

## 17. Workshops: Poppin × Brew & Brush (19 Dec 2026)
- **What:** Brew & Brush runs two workshops at Cafe The Cartel during the carnival: Polaroid Clay Frame (Thu 24 Dec, 1 PM onwards, ₹299 single / ₹499 couple) and Vision Board (Fri 25 Dec, 1 PM onwards, ₹199 / ₹349). People register and pay on the Poppin site instead of the Google Forms. Ten Bailey Square Mall workshops are listed with "dates & registration opening soon" (no registration yet).
- **Pages:** `/workshops` (Poppin × Brew & Brush lock-up, ticket cards with the posters, how it works, Bailey Square list, gallery of 16 past Brew & Brush photos) and `/workshops/[slug]` (poster, details, registration form). A "Don't just shop. Make something." section on the homepage and carnival page, "Workshops" in the menu and footer, sitemap entries. All workshop details live in `lib/config/workshops.js`.
- **Form:** the Google Forms' questions (name, attendee names, age groups, phone, seats 1–6, Instagram) plus an email (required, for the confirmation). Seats are priced in pairs at the couple rate and a leftover seat at the single rate; the server recalculates the amount. More than 6 seats goes to WhatsApp. Step 2 shows the amount, the Brew & Brush UPI QR, copy buttons, a `upi://` "Pay in UPI app" button on phones, then the UPI transaction ID and an "I've paid" tick. Progress is kept in localStorage for 6 hours so leaving for the UPI app is safe. Registration closes at 1 PM on the workshop day (`WORKSHOP_REGISTRATION_OPEN` switches all of it off).
- **Vision Board pictures:** 1–10 per registration, resized in the browser, uploaded one at a time to `/api/workshops/upload` under a signed upload ID (Cloudinary `poppin_workshops/<uploadId>/`, `.data/uploads` locally). A registration can only reference pictures from its own upload ID.
- **Checks:** a UTR can be used once (unless that registration was cancelled); submitting the same UTR, phone and workshop again returns the same reference instead of a duplicate. Honeypot, rate limits (8 registrations and 40 uploads per 10 minutes per IP).
- **Admin:** Workshops tab with to-verify / seats / ₹ confirmed stats, workshop and status filters, search, a "UTR used twice" warning, and a drawer to confirm the payment, mark "payment not found", cancel or reopen, add notes, WhatsApp the person, open the pictures or download them as a ZIP. CSV export. Overview shows four workshop stats; the tab shows a count of payments to verify.
- **Emails:** "registration received", "confirmed" and "payment not found" to the person; an alert to the organiser and to `WORKSHOP_NOTIFY_EMAIL`.
- **Separate sheet:** set `WORKSHOPS_SHEET_ID` to a spreadsheet shared (Editor) with the service account, and registrations go there (tab `Workshop Registrations`, created on first write), so it can be shared with Brew & Brush without exposing vendor or booking data. Without it, the tab is created in the main sheet. `lib/server/store.js` now supports a per-collection spreadsheet.
- Tested on the production build: 28 API checks (validation, pricing, duplicate and reused UTRs, upload tokens, file types, admin auth and actions, CSV), a full browser run of the Vision Board form at 320, 390 and 1280 px (errors, live price, uploads, UPI link, reload mid-payment, submit), and all pages at 320–1280 px with no sideways scroll or console errors.

## 18. Christmas tree game for the influencer campaign (19 Dec 2026)
- **What:** a hidden page, `/christmas-game`, reached only by its address or one universal QR code given to every influencer. Players enter their Instagram handle (required, self-reported), decorate a tree in 60 seconds, get a score and a title (Christmas Rookie, Festive Artist, Ornament Master, Poppin Superstar), and save or share a 1080×1920 Story image. Analytics per handle in a new dashboard tab.
- **Files:** `lib/christmasGame.js` (decorations, tree shape, scoring, titles, `CHRISTMAS_GAME_URL`), `components/christmas/` (game, SVG tree scene, Story image, styles), `pages/christmas-game.js`, `pages/api/christmas-game/{visit,start,complete,share}.js`, `lib/server/christmasGame.js` (request checks, event log), `lib/server/christmasGameSession.js` (signed visitor cookie and game/result tokens), `lib/server/christmasGameStats.js` (counting), `pages/api/admin/christmas-game/{index,qr}.js`, `components/admin/ChristmasGamePanel.js`, a `christmasGameEvents` collection in `lib/server/store.js` (optional `CHRISTMAS_GAME_SHEET_ID`).
- **Changed elsewhere:** admin tab list; `X-Robots-Tag` for `/christmas-game` in `next.config.mjs`; the splash screen skips the page, matched by a hash of its path so the address isn't written into every page's HTML.
- **Dependency:** `qrcode` (server-side, makes the PNG and SVG). Test scripts use Node's built-in test runner, no new dev dependencies.
- **The tree is drawn as SVG** with plain colour attributes, so the Story image is made by copying that SVG into a canvas with the logo and text: no screenshot library.
- **Tested** on the production build: 15 unit tests; 48 end-to-end checks; full browser plays at 320, 390 and 1280 px (handle required, tap and drag placement, drag-off removal, timer, scoring, Story image 1080×1920, save, share fallback, replay) with no sideways scroll or console errors; the downloaded QR PNG and SVG both decode to `https://www.poppinflea.in/christmas-game`. Not yet tested on a real iPhone or Android phone (Instagram's share sheet can only be checked on a device).

