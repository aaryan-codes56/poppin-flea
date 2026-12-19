<div align="center">

<img src="public/brand/poppin-logo.png" alt="Poppin' Fun & Flea" width="260" />

# Poppin: Patna's Flea Market & Festive Events Platform

**The website and organiser dashboard for Poppin' Fun & Flea.**
Built for **Poppin Winter Carnival 2026**, 23–25 December at Cafe The Cartel, Vidyapati Marg, Patna.

🌐 [www.poppinflea.in](https://www.poppinflea.in) · 📸 [@poppinflea](https://www.instagram.com/poppinflea/)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-149eca?logo=react) ![Google Sheets](https://img.shields.io/badge/Data-Google%20Sheets-34a853?logo=googlesheets&logoColor=white) ![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000?logo=vercel)

</div>

<p align="center"><img src="docs/screenshots/home.jpg" alt="Poppin homepage" width="900" /></p>

Poppin is a community-driven flea market and lifestyle event brand from Patna, Bihar, presented with its official partner **Garda Patna**. The site does four jobs:

1. **Promote the event.** A countdown, event details, the brand line-up, past editions and Instagram reels.
2. **Take sign-ups.** Stall enquiries from businesses, free table bookings, and paid workshop registrations, each with an instant reference number and email.
3. **Run the operation.** A private dashboard to manage vendors, brand kits, bookings, workshops, announcements and subscribers. Everything is stored in Google Sheets.
4. **Run campaigns.** A hidden Christmas tree game for influencers, with one QR code and its own analytics.

## Contents

- [Pages](#pages)
- [Features](#features)
- [Everyday tasks](#everyday-tasks)
- [Where data lives](#where-data-lives)
- [Running it locally](#running-it-locally)
- [Testing](#testing)
- [Deployment and environment variables](#deployment-and-environment-variables)
- [Updating content](#updating-content)
- [Project structure](#project-structure)
- [Security](#security)
- [Roadmap and docs](#roadmap-and-docs)

## Pages

| Address | What it is |
|---|---|
| `/` | Homepage: countdown, carnival details, line-up, workshops, brands, gallery, announcements |
| `/winter-carnival` | Winter Carnival 2026 event page |
| `/book-a-stall` | Stall enquiry form for businesses |
| `/book` | Free customer table booking |
| `/lineup`, `/lineup/<brand>` | Confirmed 2026 brands, one page each |
| `/workshops`, `/workshops/<slug>` | Poppin × Brew & Brush workshops and their registration pages |
| `/brands` | Brands seen at past Poppin events |
| `/past-events` | Archive of previous editions |
| `/about`, `/contact`, `/privacy`, `/terms` | Information pages |
| `/unsubscribe` | One-click unsubscribe from email updates |
| `/brand-kit/<ref>` | **Private.** A confirmed vendor's brand kit upload link, sent by email |
| `/christmas-game` | **Hidden.** Influencer game, reached by QR code only |
| `/admin` | **Private.** Organiser dashboard (log in at `/admin/login`) |

## Features

### For visitors

<p align="center"><img src="docs/screenshots/mobile.jpg" alt="Mobile homepage, menu, stall form and success screen" width="900" /></p>

- **Festive design:** Poppin's logo in a winter palette of burgundy, red, cream, forest green and gold, with string lights, snowfall and other gentle motion. Motion switches off for visitors who prefer reduced motion.
- **Live countdown** in Indian Standard Time. It shows "happening now" during the event and a thank-you afterwards.
- **One source of truth for event facts.** Dates, venue and timings are set once in `lib/config/event.js` and appear everywhere.
- **Brand directory and past partners,** listed separately. Only brands actually seen at Poppin are included.
- **Event archive** of Christmas, Valentine's, Holi and Navratri editions.
- **Instagram reels and posts** through Instagram's official embeds, loaded only when scrolled into view.
- **Photo and video gallery** with a full-screen viewer.
- **One-tap Call and WhatsApp** everywhere, with ready-made messages.
- **Announcements,** published from the dashboard.
- **Email update sign-ups,** with consent and one-click unsubscribe.
- **Phone-first.** Tested from 320 px wide, with a sticky booking bar and large tap targets.

### Stall enquiries (`/book-a-stall`)
- A validated form asks for brand, contact details, Instagram, category, products, stall type and requirements.
- The business gets an instant reference number (e.g. `PWC26-2SXKN5`), a confirmation email and confetti. The organiser gets an email alert.
- The page makes clear that an enquiry is **not** a booking until the team confirms it.
- It is protected against double submissions, spam bots and repeated requests.

### Table bookings (`/book`)
- Free and confirmed instantly, for 23–25 December. Slots are 45 minutes long, start every hour from 4 PM, and the last one is at 9 PM.
- Each slot has two areas: **Indoor** (16 adults) and **Library (smoking)** (4 adults).
- Settings are in `lib/config/tableBooking.js`. Paid bookings (UPI QR plus a payment screenshot) can be switched back on there.

### Brand kits and the line-up
- One tap in the dashboard emails every confirmed vendor a **private link**. Vendors need no login and no Google Form.
- From their phone, the vendor adds:
  - brand name, tagline and description
  - logo
  - **3–5 brand photos** and an **owner photo**

  Photos are resized in the browser before upload.
- The team reviews each kit. They can **ask for changes** with a note, or **approve and publish** it to `/lineup` in one click.
- Emails go out at every step. Every image can be downloaded as one ZIP for Instagram posts.

### Workshops: Poppin × Brew & Brush (`/workshops`)
- **Two workshops at Cafe The Cartel:**
  - **Polaroid Clay Frame:** 24 December, 1 PM
  - **Vision Board:** 25 December, 1 PM
- Each workshop has a registration page with Brew & Brush's poster and the same questions as their Google Forms.
- **Price:** the Clay Frame is ₹299 a seat or ₹499 a pair; the Vision Board is ₹199 a seat or ₹349 a pair. Every 2 seats are charged at the pair price.
- **Payment** goes by UPI straight to Brew & Brush:
  - **Android:** one button opens the phone's own list of UPI apps.
  - **iPhone:** separate Google Pay, PhonePe and Paytm buttons.
  - **Computer:** a QR code to scan.

  The UPI transaction ID (UTR) is required, and each UTR can be used only once.
- Vision Board registrants upload **1–10 pictures** for their board.
- Progress is saved on the phone, so switching to the UPI app and back loses nothing.
- Registration **closes automatically at 1 PM on the workshop day.**
- The 10 upcoming Bailey Square Mall workshops are listed without registration.

### Christmas tree game (`/christmas-game`, hidden)
- Players decorate a tree in 60 seconds and get a score (out of 995) and a title.
- They save or share a 1080×1920 Instagram Story image.
- An Instagram handle is required before playing.
- One QR code serves every influencer, and the dashboard shows scans, plays, shares and top handles.
- Full details are in **[docs/CHRISTMAS_GAME.md](docs/CHRISTMAS_GAME.md)**.

### Organiser dashboard (`/admin`)

<p align="center"><img src="docs/screenshots/admin-overview.jpg" alt="Dashboard overview" width="440" /> <img src="docs/screenshots/admin-enquiry.jpg" alt="Vendor enquiry details" width="440" /></p>

| Tab | What you can do |
|---|---|
| **Overview** | Enquiry totals by status, follow-ups due, charts of categories and where vendors came from |
| **Enquiries** (vendor CRM) | Search and filter vendors; one-tap Call / WhatsApp / Email; move each vendor through New → Contacted → Interested → Approved → Payment Pending → Confirmed (or Rejected / Cancelled); add private notes and follow-up dates; see a log of who changed what; export CSV |
| **Brand kits** | Request kits from all confirmed vendors, review photos, approve and publish, request changes, unpublish, send reminders, copy or WhatsApp the vendor link, download all images |
| **Table bookings** | Filter by day, search, see guest totals, mark guests as arrived, cancel |
| **Workshops** | Check each payment and move the registration from Pending verification to Confirmed, Payment not found or Cancelled (the person gets an email); add notes; send WhatsApp messages; export CSV; download pictures as a ZIP |
| **Christmas game** | QR code downloads, game analytics, top handles, CSV |
| **Announcements** | Create, publish, pin, edit and delete site announcements |
| **Subscribers** | List and export email sign-ups |

There are two logins:
- **Admin** can do everything.
- **Staff** (optional, set with `STAFF_EMAIL`) can do everything except announcements, subscribers and the vendor CSV export.

### More screens

| Winter Carnival page | Brands |
|---|---|
| <img src="docs/screenshots/winter-carnival.jpg" width="430" /> | <img src="docs/screenshots/brands.jpg" width="430" /> |
| **Instagram reels** | **Announcements editor** |
| <img src="docs/screenshots/instagram.jpg" width="430" /> | <img src="docs/screenshots/admin-announcements.jpg" width="430" /> |

## Everyday tasks

| I want to… | Do this |
|---|---|
| Confirm a workshop payment | Dashboard → **Workshops** → open the registration → check the UTR against Brew & Brush's UPI app → **Payment received: confirm**. The attendee gets a "You're in!" email. |
| Tell someone their payment wasn't found | Same place → **Payment not found**. They get an email asking them to WhatsApp a payment screenshot. |
| Close workshop registration early | Set `WORKSHOP_REGISTRATION_OPEN = false` in `lib/config/workshops.js` and push. (It closes by itself at 1 PM on the day.) |
| Ask confirmed vendors for brand kits | Dashboard → **Brand kits** → **Request from N confirmed** |
| Put a brand on the line-up | Dashboard → **Brand kits** → review → **Approve & publish to line-up** |
| Get the Christmas game QR | Dashboard → **Christmas game** → **Download PNG** or **SVG** |
| Post an announcement | Dashboard → **Announcements** → write → **Publish** (pin it to keep it on top) |
| Turn table bookings off | Set `NEXT_PUBLIC_TABLE_BOOKING_ENABLED=false` in Vercel and redeploy |
| Get a spreadsheet of anything | Use the **CSV** button on that dashboard tab, or open the Google Sheet |
| Change venue, timings or prices | Edit `lib/config/event.js` (see [Updating content](#updating-content)) |

## Where data lives

Everything is stored in **Google Sheets** through a service account. Tabs are created automatically on first use.

| Data | Spreadsheet | Tab |
|---|---|---|
| Customer table bookings | Main (`GOOGLE_SHEET_ID`) | `Sheet1` |
| Vendor enquiries | Main | `Vendor Enquiries` |
| Brand kits | Main | `Brand Kits` |
| Announcements | Main | `Announcements` |
| Email subscribers | Main | `Subscribers` |
| Workshop registrations | `WORKSHOPS_SHEET_ID` if set, otherwise main | `Workshop Registrations` |
| Christmas game events | `CHRISTMAS_GAME_SHEET_ID` if set, otherwise main | `Christmas Game Events` |

- **A separate spreadsheet** (workshops or game) must be shared with the service account as **Editor**. The workshops sheet is separate so it can be shared with Brew & Brush without giving them the vendor data.
- **Images** (brand kits, workshop pictures, table-booking payment screenshots) are on **Cloudinary**. Brand kit images are in `poppin_brand_kits/<ref>/` and workshop pictures in `poppin_workshops/<upload id>/`. Picture links in the sheet are clickable, one link per picture.
- **Emails** are sent from Gmail. They include confirmations to the person who signed up, alerts to `ORGANISER_EMAIL`, and alerts to `WORKSHOP_NOTIFY_EMAIL` for workshops.

## Running it locally

You need **Node.js 20.9 or newer**.

> ⚠️ **`.env.local` holds the live credentials.** Anything that loads it, including `npm run build` and `npm start`, reads and writes the **real** Google Sheet and sends **real** emails. For testing, use `npm run dev` or `npm run build:local` / `start:local`, which use local files and print emails instead of sending them.

1. Install:
   ```bash
   npm install
   ```
2. Create `.env.development.local` (gitignored) so development never touches live data:
   ```bash
   DATA_DRIVER=local          # save to .data/*.json instead of Google Sheets
   EMAIL_DRIVER=log           # print emails in the terminal instead of sending them
   ADMIN_EMAIL=admin          # dashboard username
   ADMIN_PASSWORD_HASH=...    # from: npm run hash-password -- "your-password"
   SESSION_SECRET=...         # printed by the same command
   ```
3. Run:
   ```bash
   npm run dev                # http://localhost:3000
   npm run dev -- -p 3002     # use another port if 3000 is busy
   ```
4. To try the production build with local data:
   ```bash
   npm run build:local && npm run start:local    # http://localhost:3001
   ```

Local data is saved in `.data/` (gitignored). Delete that folder to start fresh.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build:local` / `npm run start:local` | Production build and server, local data only (port 3001) |
| `npm run hash-password -- "<password>"` | Makes an admin password hash and a session secret |
| `npm run check-env` | Shows which environment variables are set (never their values) |

## Testing

| Command | What it checks |
|---|---|
| `npm run test:unit` | Unit tests: Christmas game scoring and validation, tokens, cookies, stats, and the clickable picture links in the sheet |
| `npm run test:api -- <password>` | 60+ API checks: security, enquiries, CRM, table bookings |
| `node scripts/brandkit-smoke-test.mjs <password>` | 60+ checks of the brand kit flow |
| `npm run test:game -- <password>` | 48 end-to-end checks of the Christmas game |

The last three need a local server running with local data. Use `BASE_URL` to point them at it; it defaults to `http://localhost:3000`, or `:3001` for the game test. They refuse to run against anything that isn't localhost, so they can't touch the live site.

## Deployment and environment variables

The site is hosted on **Vercel**. Every push to `main` deploys automatically in about a minute. Set the variables below in Vercel → Settings → Environment Variables; [`.env.example`](.env.example) lists them all.

| Variable | Needed? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | `https://www.poppinflea.in` (used for links, sitemap and previews) |
| `GOOGLE_SHEETS_CLIENT_EMAIL`, `GOOGLE_SHEETS_PRIVATE_KEY`, `GOOGLE_SHEET_ID` | Yes | Google service account and main spreadsheet |
| `EMAIL_USER`, `EMAIL_PASS` | Yes | Gmail address and its **App Password** |
| `ORGANISER_EMAIL` | Optional | Where new enquiry alerts go (defaults to `EMAIL_USER`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` | Yes | Dashboard login. `SESSION_SECRET` must be at least 32 characters; the game uses it too |
| `STAFF_EMAIL`, `STAFF_PASSWORD_HASH` | Optional | Second login with fewer rights |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Yes | Image uploads |
| `WORKSHOPS_SHEET_ID` | Optional | Separate spreadsheet for workshop registrations |
| `WORKSHOP_NOTIFY_EMAIL` | Optional | Extra addresses (comma-separated) alerted about each workshop registration |
| `CHRISTMAS_GAME_SHEET_ID` | Optional | Separate spreadsheet for Christmas game analytics |
| `NEXT_PUBLIC_TABLE_BOOKING_ENABLED` | Optional | Table bookings are on unless this is `false` |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Optional | Turns on cookieless visitor analytics ([Plausible](https://plausible.io)) |
| `DATA_DRIVER`, `EMAIL_DRIVER` | Leave empty in production | `local` / `log` for testing only |

After changing a variable in Vercel, **redeploy** for it to take effect.

## Updating content

| What | Where |
|---|---|
| Venue, dates, timings, stall prices | `lib/config/event.js` |
| Contact number and WhatsApp messages | `lib/config/site.js` |
| Table booking slots and capacity | `lib/config/tableBooking.js` |
| Workshops: dates, prices, UPI details, open/closed | `lib/config/workshops.js` (posters in `public/workshops/`) |
| Brand kit deadline and photo limits | `lib/config/brandKit.js` |
| Vendor pipeline statuses | `lib/config/crm.js` |
| Brands, partners, past events | `lib/data/brands.js`, `partners.js`, `events.js` |
| Gallery photos and videos | `lib/data/gallery.js` and `public/gallery/` |
| Instagram posts on the site | `lib/data/instagram.js` (paste the post link) |
| FAQs | `lib/data/faqs.js` |
| Announcements, line-up brands | Dashboard (no code needed) |

## Project structure

```
components/
  admin/       dashboard tabs (enquiries, brand kits, bookings, workshops, game, content)
  christmas/   Christmas tree game, tree drawing, Story image
  forms/       stall enquiry, brand kit, workshop registration, newsletter
  layout/      navbar, footer, SEO tags, splash screen
  sections/    homepage and event sections (hero, line-up, workshops…)
  ui/          countdown, gallery, Instagram carousel, motion helpers, icons
lib/
  config/      event facts, site contacts, table booking, workshops, brand kits, CRM
  data/        brands, partners, past events, gallery, FAQs, Instagram posts
  server/      login, storage (Sheets / local), email, uploads, validation, rate limits
  christmasGame.js   game rules shared by browser and server
pages/         every page; pages/api holds the server endpoints
public/        images, logos, posters, social preview image
scripts/       password hasher, env checker, smoke tests
tests/         unit tests (Node's built-in test runner)
docs/          screenshots and feature docs
```

**Tech stack:**

| Area | Tools |
|---|---|
| Framework | Next.js 16 (Pages Router) and React 19 |
| Styling | CSS Modules with design tokens (`styles/globals.css`) and `next/font` (Fraunces and Manrope) |
| Data | Google Sheets API |
| Email | Nodemailer through Gmail |
| Images | Cloudinary |
| QR codes | `qrcode` |
| Animation | Plain CSS and small React hooks, with no animation library |

## Security

- **Dashboard login** is checked on the server.
  - Passwords are hashed with scrypt.
  - The session cookie is signed and HttpOnly, and lasts 8 hours.
  - Every admin API returns `401` without a valid session.
- **Attacks and abuse:**
  - Logins and public forms are rate-limited.
  - Cross-site requests are blocked.
  - Every input is validated and HTML-escaped.
  - Spreadsheet and CSV cells are protected against formula injection.
- **Search engines:** security headers are set, and admin, API and hidden pages are kept out of search results.
- **Secrets:** none are in the code, which matters because **this repository is public**. All secrets live in Vercel and local `.env` files, including spreadsheet IDs for shared sheets.

## Roadmap and docs

**Done:**
- [x] Winter Carnival 2026 site, stall enquiries and vendor CRM
- [x] Venue (Cafe The Cartel) and timings (4 PM onwards, daily)
- [x] Free table bookings
- [x] Brand kits and the 2026 line-up
- [x] Poppin × Brew & Brush workshops with UPI payment
- [x] Hidden Christmas tree game for influencers

**Not done yet:**
- [ ] Stall pricing (waiting on confirmation)
- [ ] Online stall payments after approval
- [ ] Emailing subscribers from the dashboard

More ideas and their effort are in the [Feature roadmap](docs/FEATURE_ROADMAP.md).

**Docs:** [Christmas game](docs/CHRISTMAS_GAME.md) · [Development log](docs/DEVELOPMENT_LOG.md) · [Testing report](docs/TESTING_REPORT.md) · [Brand research](docs/BRAND_RESEARCH.md)

<sub>Dashboard screenshots use sample test data.</sub>
