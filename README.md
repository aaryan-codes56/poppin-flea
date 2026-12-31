<div align="center">

<img src="public/brand/poppin-logo.png" alt="Poppin' Fun & Flea" width="220" />

# Poppin

**Website and organiser dashboard for a flea market and events brand in Patna, India.**

[Live site](https://www.poppinflea.in) · [Case study](https://aaryankrishna.vercel.app/projects/poppinflea) · [Full guide](docs/GUIDE.md)

</div>

<p align="center"><img src="docs/screenshots/home.jpg" alt="Poppin homepage" width="900" /></p>

Poppin's organisers needed one place to promote their events, take bookings and manage vendors, while keeping their data in Google Sheets. I designed and built the whole site alone as a freelance project. This version ran their Winter Carnival on 23–25 December 2026.

## What it does

- **Visitors** see the event and line-up, book tables, register for workshops and pay by UPI.
- **Businesses** apply for a stall. Once confirmed, they send their logo and photos through a private link, with no login needed.
- **Organisers** run everything from a private dashboard: vendors, payments, bookings, brand pages and announcements.
- **Influencers** get a hidden Christmas tree game with a shareable Story image and its own analytics.

<p align="center"><img src="docs/screenshots/admin-overview.jpg" alt="Dashboard overview" width="440" /> <img src="docs/screenshots/admin-enquiry.jpg" alt="Vendor enquiry details" width="440" /></p>

<sub>Dashboard screenshots use sample test data.</sub>

## The hard parts

- **UPI payments without a gateway.** Money goes straight to the organiser or workshop partner, so staff check each payment by hand. A transaction ID is required and works only once, and the guest gets an email at every step.
- **Bookings in a spreadsheet.** Google Sheets has no transactions, so the capacity check and the save are queued together. Two requests on the same server cannot overfill a slot.
- **Protecting guest details.** Login is checked on the server, with scrypt password hashes, signed HttpOnly cookies and a session check on every admin API. Public forms are rate-limited and validated.

## Built with

| Area | Tools |
|---|---|
| Site | Next.js 16, React 19, CSS Modules |
| Data | Google Sheets API |
| Images | Cloudinary |
| Email | Nodemailer through Gmail |
| Hosting | Vercel |

## Run it locally

You need Node.js 20.9 or newer.

```bash
npm install
```

Create `.env.development.local` so nothing touches live data:

```bash
DATA_DRIVER=local          # save to .data/*.json instead of Google Sheets
EMAIL_DRIVER=log           # print emails instead of sending them
ADMIN_EMAIL=admin
ADMIN_PASSWORD_HASH=...    # from: npm run hash-password -- "your-password"
SESSION_SECRET=...         # printed by the same command
```

```bash
npm run dev                # http://localhost:3000
```

> **Careful:** `npm run build` and `npm start` load `.env.local`, which holds live credentials. Use `npm run build:local` and `npm run start:local` for testing.

## More

- [Guide](docs/GUIDE.md): every page and feature, everyday tasks, tests, deployment and settings
- [Christmas game](docs/CHRISTMAS_GAME.md) · [Testing report](docs/TESTING_REPORT.md) · [Development log](docs/DEVELOPMENT_LOG.md) · [Feature roadmap](docs/FEATURE_ROADMAP.md)
