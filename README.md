# Jaguar Shipping & Logistics Website

A modern rebuild of the website for Jaguar Shipping & Logistics Pvt. Ltd., a Mumbai-based shipping and logistics company. The old site relied on Flash, so its home page no longer loads in current browsers. This project replaces it with a fast, mobile-friendly website, connected to a staff dashboard that follows a shipment from first enquiry to final payment.

## Public website

- Service pages for sea freight, air freight, freight forwarding, customs clearance, warehousing, project cargo, hazardous cargo and value added services
- Quote request and contact forms
- Shipment tracking by reference number
- Cargo calculator for volume, chargeable weight and container fit
- Responsive design for desktop and mobile

## Staff dashboard

Staff sign in through a single login to manage enquiries, shipments and 18 connected modules, including CRM, quotations, bookings, accounts, warehouse, agents, SEO and a director dashboard.

A quote request sent from the website appears in the dashboard and CRM. Staff can then take it through approval, booking, delivery, invoicing, payment and a repeat order. When a booking is updated, the customer sees the change on the tracking page. Quotes and customer messages need human approval.

## Tech stack

- **Backend:** Node.js 22 and SQLite
- **Frontend:** HTML, CSS and JavaScript, with no framework
- **Email:** Nodemailer
- **Testing:** Node's built-in test runner

Public pages are generated from a central content file, so text, services and office details can be updated in one place.

## Getting started

Requires Node.js 22.13 or newer.

```bash
npm install
npm run demo
```

Open the address shown in the terminal and use the Login button. The staff password is printed there too. Demo data is temporary and clears when the server stops.

Run the tests with:

```bash
npm test
```

## Project status

This is a working demo and is not yet live. The demo uses sample customers and shipments only. Carrier rates, bank entries, warehouse stock, document reading, message drafts, and advertising and search figures are simulated. The terms, privacy policy and office details are awaiting client review before launch.

## Running it for real

1. Copy `.env.example` to `.env`. Set `ADMIN_PASSWORD` and the SMTP settings. Never commit `.env`.
2. Run `npm install`, `npm run build` and `npm start`.
3. Host it anywhere that runs Node and keeps files on disk. Enquiries, shipments and pipeline progress are stored in `data/jaguar.db`, so back that file up.
4. Serve it over HTTPS. With `NODE_ENV=production`, login works only over HTTPS. Behind Nginx or a hosting platform, set `TRUST_PROXY=1`.

## Changing the content

| What | Where |
|---|---|
| Text, services and offices | `src/content.js` |
| Terms and privacy | `src/legal.js` |
| Drawings | `src/art.js` |
| Sample rates and customers | `private/data.js` |
| Logo | `public/assets/logo.svg` or `logo.png` |

Run `npm run build` after a change to the content, drawings or logo.

## Credits

Developed by the AASIOM team for Jaguar Shipping & Logistics.
