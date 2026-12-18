<div align="center">

<img src="public/brand/poppin-logo.png" alt="Poppin' Fun & Flea" width="260" />

# Poppin - Patna's Flea Market & Festive Events Platform

**The official website and organiser dashboard for Poppin' Fun & Flea, built for Poppin Winter Carnival 2026 (23–25 December, Cafe The Cartel, Patna).**

🌐 **Live:** [www.poppinflea.in](https://www.poppinflea.in) · 📸 [@poppinflea](https://www.instagram.com/poppinflea/)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-149eca?logo=react) ![Google Sheets](https://img.shields.io/badge/Data-Google%20Sheets-34a853?logo=googlesheets&logoColor=white) ![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000?logo=vercel)

</div>

<p align="center"><img src="docs/screenshots/home.jpg" alt="Poppin homepage" width="900" /></p>

## About the project

Poppin is a community-driven flea market and lifestyle event brand from Patna, Bihar, presented with its official partner **Garda Patna**. The website does three jobs:

1. **Promote the event.** Poppin Winter Carnival 2026 is front and centre, with a live countdown, event details and shareable pages.
2. **Collect stall bookings.** Businesses send a stall enquiry in under two minutes and get an instant reference number.
3. **Run the vendor pipeline.** Organisers manage every enquiry from a private dashboard backed by Google Sheets.

## ✨ Features

### For visitors
- 🎄 **Festive, editorial design**: Poppin's original logo with a winter palette of burgundy, festive red, cream, forest green and gold
- ⏳ **Live countdown** to 23 December in Indian Standard Time; switches to "happening now" during the event and to a thank-you message after it
- 📍 **Single source of truth for event facts**: dates, "Patna, Bihar" and "Venue to be announced" are set once and updated everywhere
- 🏷️ **Verified brand directory** with category filters: only brands seen at Poppin stalls or in Poppin's own reels
- 🤝 **Past partners**, kept separate from brands: Garda Patna, Satvika Celebration, Dream Maker, venue partners and sponsors
- 🗓️ **Event archive** of every previous edition: Christmas, Valentine's, Holi and Navratri
- 📸 **Instagram reels and posts** played on the site through Instagram's official embeds, loaded only when scrolled into view
- 🖼️ **Photo and video gallery** with a keyboard-friendly full-screen viewer
- 💬 **One-tap Call and WhatsApp** everywhere, with a ready-made stall enquiry message
- 📰 **Announcements** (venue reveal, partners, updates) published from the dashboard
- 📧 **Email update sign-ups** with consent and one-click unsubscribe
- 🛍️ **The 2026 line-up** (`/lineup`): a page for every confirmed brand, with logo, tagline, story, photo gallery, owner spotlight and Instagram link. It also appears on the homepage and the carnival page once the first brand is approved
- 📱 **Built for phones first**: tested from 320px wide, sticky booking bar, no sideways scrolling, large tap targets

### Stall booking

<p align="center"><img src="docs/screenshots/mobile.jpg" alt="Mobile homepage, menu, stall form and success screen" width="900" /></p>

- Validated form: brand, contact, phone, email, Instagram, category, products, stall type, requirements, consent
- Instant reference number (e.g. `PWC26-2SXKN5`), confetti and a confirmation email
- Organiser email alert with every detail
- Saved to Google Sheets and shown in the dashboard straight away
- Protected against double submissions, spam bots and repeated requests
- Clear messaging that an enquiry is **not** a confirmed booking until the team confirms it

### Brand kits (confirmed vendors)
- One tap in the dashboard emails every confirmed vendor a **private link** (no Google Form, no login)
- The vendor adds their brand name, tagline or quote, brand description, logo, **3–5 brand photos** and an **owner photo** from their phone; photos are resized in the browser before upload
- They can edit until it's approved; the team reviews it, **asks for changes** with a note, or **approves and publishes** it to the website line-up in one click
- Emails at each step (request, reminder, changes needed, live), WhatsApp share of the link, and a ZIP download of every image for Instagram posts
- Images are stored on Cloudinary; the details are kept in the `Brand Kits` sheet tab

### Workshops: Poppin × Brew & Brush (`/workshops`)
- A workshops page (hero, both Cafe The Cartel workshops as ticket cards, how it works, the 10 upcoming Bailey Square Mall workshops, a gallery of past Brew & Brush workshops) plus a teaser section on the homepage and carnival page
- A registration page per workshop (`/workshops/clay-polaroid-frame`, `/workshops/vision-board`) with the Brew & Brush poster, the same questions as their Google Forms, a live price (every 2 seats at the couple rate), UPI payment by QR, copyable UPI ID or a one-tap UPI app link on phones, then the UPI transaction ID (UTR)
- Vision Board registrations upload 1–10 pictures for the board
- Progress is saved on the device, so switching to the UPI app and back loses nothing; a UTR can only be used once
- Dashboard **Workshops** tab: verify each payment, confirm or mark "payment not found" (emails the person), cancel, notes, WhatsApp message, CSV, picture ZIP
- Registrations can go to a **separate Google Sheet** to share with Brew & Brush (see `WORKSHOPS_SHEET_ID`)

### Christmas tree game (hidden campaign page, `/christmas-game`)
- An exclusive, mobile-first game for the influencer campaign: decorate a Christmas tree in **60 seconds** with stars, baubles in four colours, fairy lights, ribbon, candy canes, bells, bows, snowflakes and gifts. Tap a decoration then tap the tree, or drag it on; drag to move, drag off the picture to remove, Undo. Three tree styles (Classic, Frosted, Poppin teal). Keyboard players press Enter on a decoration to add one.
- **Score** (max 995) rewards variety (9 kinds), bauble colour mix, spreading decorations over the whole tree, a star on the tip and gifts underneath; quantity counts only up to 25, so spamming one ornament can't win. **Titles:** Christmas Rookie (0–349), Festive Artist (350–599), Ornament Master (600–849), Poppin Superstar (850+). Rules live in `lib/christmasGame.js`; the server re-scores every tree, so a score sent by a browser is ignored.
- **Instagram handle required** before playing ("Enter your Instagram handle to unlock your Poppin experience!"). It appears on the result card and every event is recorded against it. Handles are self-reported, not verified.
- **Result:** title, score, breakdown and tips, plus a 1080×1920 (9:16) Story image made in the browser (Poppin logo, the tree, handle, score sticker, title, "Can you make one better?"). **Save to phone** (iPhone: the share sheet's "Save Image" puts it in Photos; elsewhere it downloads) and **Share to Instagram Story** (the Web Share API with the image file, which offers Instagram in the share sheet on iPhone and Android; if a browser can't share files, the image downloads and the page explains how to post it to a Story). The picture can also be pressed and held to save. **Play again** starts a new round.
- **Hidden:** not in the menu, footer, homepage, sitemap or any link; `noindex, nofollow` meta tag and `X-Robots-Tag` header; no site navbar, footer or splash screen. It isn't in `robots.txt` on purpose (that would publish the address). Hidden is not private: anyone with the address can play. Like every Next.js page, the route name is in the site's internal JavaScript route list.
- **One universal QR code** for every influencer, in the dashboard (**Christmas game** tab) as PNG (1200 px) and SVG downloads. It always encodes `https://www.poppinflea.in/christmas-game` (`CHRISTMAS_GAME_URL`), whichever server makes it, so it can never point at localhost. No per-influencer codes, links or tokens.
- **Dashboard tab:** QR preview and downloads, copy/open link, scans / visits, unique visitors, games started and completed, Story shares, saves, replays, average and top score, top-performing handles, titles earned, a searchable per-handle table, and CSV exports (by handle, or every event).

### Organiser dashboard (`/admin`)

<p align="center"><img src="docs/screenshots/admin-overview.jpg" alt="Dashboard overview" width="440" /> <img src="docs/screenshots/admin-enquiry.jpg" alt="Vendor enquiry details" width="440" /></p>

- **Overview:** total, new, contacted, approved and confirmed enquiries, follow-ups due, and charts of categories and where vendors came from
- **Vendor CRM:** search, filter by status or category, full details, one-tap Call / WhatsApp / Email
- **Pipeline:** New → Contacted → Interested → Approved → Payment Pending → Confirmed (or Rejected / Cancelled), with one-tap status buttons
- **Notes and follow-ups:** private notes, follow-up dates and an activity log of who changed what
- **CSV export** of all enquiries
- **Brand kits:** request from all confirmed vendors at once, filter by status, review photos, approve & publish, request changes, unpublish, send reminders, copy or WhatsApp the vendor link, download all images
- **Table bookings:** day filters, search, guest totals, mark guests arrived, cancel bookings
- **Announcements editor:** create, publish, pin, edit and delete site announcements
- **Subscribers:** list and export email sign-ups
- Not linked anywhere on the public site; every admin action is checked on the server

### Motion and interaction
String lights · gentle snowfall · word-by-word headline reveal · mouse-follow parallax · slow-zoom hero photo · tilting cards with glare · count-up stats · ticking countdown · scroll progress bar · partner marquee · button shine · confetti on success. Everything switches off automatically for visitors who prefer reduced motion.

### Search, sharing and accessibility
- Unique titles and descriptions, canonical URLs, sitemap and robots.txt
- Event, Organization and FAQ structured data, including the correct dates and venue-TBA information
- Branded 1200×630 preview image for WhatsApp, Instagram and other link previews
- Semantic HTML, skip link, labelled forms, keyboard support, WCAG AA colour contrast
- Optional cookieless analytics (Plausible): CTA clicks, contact clicks, enquiry starts and submissions

### Security
- Server-side admin login: scrypt-hashed password, signed HttpOnly session cookie, 8-hour sessions
- Every admin API requires a valid session; anonymous requests get `401`
- Login rate limiting, cross-site request checks, input validation and HTML escaping
- Spreadsheet and CSV formula-injection protection
- Security headers; admin and API routes kept out of search engines
- No secrets in the code; everything comes from environment variables

## 🖼️ More screens

| Winter Carnival page | Brands |
|---|---|
| <img src="docs/screenshots/winter-carnival.jpg" width="430" /> | <img src="docs/screenshots/brands.jpg" width="430" /> |
| **Instagram reels** | **Announcements editor** |
| <img src="docs/screenshots/instagram.jpg" width="430" /> | <img src="docs/screenshots/admin-announcements.jpg" width="430" /> |

<sub>Dashboard screenshots use sample test data.</sub>

## 🧱 Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (Pages Router), React 19 |
| Styling | CSS Modules + design tokens, `next/font` (Fraunces & Manrope) |
| Data | Google Sheets API (one spreadsheet, a tab per collection) |
| Email | Nodemailer via Gmail |
| Media | `next/image` optimisation; Cloudinary for payment proofs (table bookings) |
| Motion | Plain CSS + small React hooks, no animation library |
| Hosting | Vercel |

## 🗂️ Project structure

```
components/
  admin/      dashboard: enquiries CRM, announcements, subscribers, table bookings
  forms/      stall enquiry form, newsletter sign-up
  layout/     navbar, footer, SEO, page header
  sections/   homepage & event sections
  ui/         countdown, gallery, Instagram carousel, motion helpers, icons
lib/
  config/     site contacts, Winter Carnival facts, CRM statuses, table-booking settings
  data/       brands, partners, past events, gallery, FAQ, Instagram posts  ← edit content here
  server/     auth, storage (Google Sheets / local), validation, email, rate limiting
pages/        routes and API endpoints (pages/api)
public/       images, logo, social preview image
scripts/      password hasher, env checker, API smoke test
```

## 🚀 Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Create `.env.development.local` (it's gitignored) so local testing never touches live data:

```bash
DATA_DRIVER=local          # store data in .data/*.json instead of Google Sheets
EMAIL_DRIVER=log           # print emails in the terminal instead of sending them
ADMIN_EMAIL=admin          # admin username
ADMIN_PASSWORD_HASH=...    # npm run hash-password -- "your-password"
SESSION_SECRET=...         # printed by the same command
```

Useful scripts:

| Command | What it does |
|---|---|
| `npm run dev` | Local development server |
| `npm run build:local` / `npm run start:local` | Production build and server using local data only |
| `npm run hash-password -- "<password>"` | Generates an admin password hash and a session secret |
| `npm run check-env` | Shows which environment variables are set (never their values) |
| `npm run test:api -- <password>` | 60+ API checks against localhost (security, enquiries, CRM, table bookings) |
| `node scripts/brandkit-smoke-test.mjs <password>` | 60+ checks of the brand kit flow against localhost |
| `npm run test:unit` | Unit tests (Node's built-in runner): game scoring and validation, session tokens and cookies, analytics counting |
| `npm run test:game -- <password>` | 48 end-to-end checks of the Christmas game against localhost (env `BASE_URL`, default `http://localhost:3001`): hidden page, visitor cookie, handle, scoring, shares, replays, rate limits, admin stats, CSV and QR |

See [`.env.example`](.env.example) for every variable.

### Christmas game: QR code and analytics

- **Get the QR code:** Dashboard → **Christmas game** → *Download PNG* (print, WhatsApp) or *Download SVG* (designers, any size). Every influencer gets this same file. It is made by `pages/api/admin/christmas-game/qr.js` with the `qrcode` package and encodes `CHRISTMAS_GAME_URL` from `lib/christmasGame.js`.
- **How a play is counted:** opening the page sets a signed, HttpOnly visitor cookie (a random id, nothing personal; 60 days). A page open counts as a **scan / visit** unless the same visitor opened it in the last 30 minutes, so refreshes don't count; **unique visitors** are distinct cookies. The QR code and the plain address open the same page, so scans and direct visits are counted together. *Start* needs a valid handle and returns a signed game token; *finish* needs that token, must come at least 3 seconds after the start and within the round plus 90 seconds, and is scored on the server; it returns a signed result token that *save* and *share* need. *Play again* after a finished game is a **replay**.
- **Storage:** every event is one appended row (`visit`, `start`, `complete`, `replay`, `share`, `save`) with time, handle, visitor id, game id, score and title (no IP addresses or device details). The dashboard counts each game once per event type, so duplicates never inflate the numbers. Visits before a handle is entered are credited to the handle that visitor goes on to use. If the spreadsheet can't be reached, the game still works and only that event is missing.
- **Limits:** per network 120 visits, 60 starts, 60 finishes and 60 shares a minute, plus 15 starts and 15 finishes a minute per visitor; same-site POST only. Like the rest of the site, limits are per server instance.

## ☁️ Deployment

Deployed on **Vercel** from `main`. Required environment variables:

| Variable | Purpose |
|---|---|
| `GOOGLE_SHEETS_CLIENT_EMAIL`, `GOOGLE_SHEETS_PRIVATE_KEY`, `GOOGLE_SHEET_ID` | Google service account and spreadsheet |
| `EMAIL_USER`, `EMAIL_PASS` (Gmail App Password), `ORGANISER_EMAIL` (optional) | Confirmation emails and organiser alerts |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` | Dashboard login |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Brand kit image uploads |
| `WORKSHOPS_SHEET_ID` (optional) | Separate spreadsheet for workshop registrations (share it with the service account as Editor). Without it they go to a `Workshop Registrations` tab in the main sheet |
| `WORKSHOP_NOTIFY_EMAIL` (optional) | Extra addresses (comma-separated) alerted about each workshop registration, e.g. Brew & Brush |
| `CHRISTMAS_GAME_SHEET_ID` (optional) | Separate spreadsheet for Christmas game analytics (share it with the service account as Editor). Without it they go to a `Christmas Game Events` tab in the main sheet. The game also needs `SESSION_SECRET` (already set for the dashboard) |
| `NEXT_PUBLIC_TABLE_BOOKING_ENABLED` (optional) | `true` re-opens customer table bookings |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` (optional) | Cookieless analytics |

The spreadsheet tabs `Vendor Enquiries`, `Brand Kits`, `Announcements`, `Subscribers`, `Workshop Registrations` and `Christmas Game Events` are created automatically on first use. `Sheet1` holds customer table bookings.

## ✏️ Updating content

| What | Where |
|---|---|
| Venue, timings, stall prices (once confirmed) | `lib/config/event.js` |
| Contact number and WhatsApp messages | `lib/config/site.js` |
| Brands, partners, past events | `lib/data/brands.js`, `partners.js`, `events.js` |
| Gallery photos and videos | `lib/data/gallery.js` + `public/gallery/` |
| Instagram posts on the site | `lib/data/instagram.js` (paste the post link) |
| Site announcements | Dashboard → Announcements (no code needed) |
| Brand kit deadline, photo limits | `lib/config/brandKit.js` |
| Brands on the line-up | Dashboard → Brand kits (no code needed) |

## 🛣️ Roadmap
- [x] Winter Carnival 2026 site, stall booking and vendor CRM
- [x] Announcements, subscribers, Instagram embeds, animations
- [x] Venue confirmed: Cafe The Cartel, Vidyapati Marg, Patna
- [x] Timings confirmed: 4 PM onwards, daily (no fixed closing time)
- [ ] Stall pricing (waiting on confirmation)
- [x] Free customer table bookings for Winter Carnival 2026 (23–25 Dec, hourly slots from 4 PM, last slot 9 PM)
- [x] Brand kits from confirmed vendors + public 2026 line-up
- [ ] Online stall payments after approval
- [ ] Emailing subscribers directly from the dashboard

## 📄 Project docs
[Project audit](PROJECT_AUDIT.md) · [Brand research](BRAND_RESEARCH.md) · [Revamp plan](REVAMP_PLAN.md) · [Feature roadmap](FEATURE_ROADMAP.md) · [Development log](DEVELOPMENT_LOG.md) · [Testing report](TESTING_REPORT.md)

---
