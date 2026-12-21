# Habitus pitch site

One page, plain HTML, CSS and JavaScript. No build step and no dependencies: the folder is the static site.

## Run locally

    python3 -m http.server 8080      # then open http://localhost:8080

## Deploy

Upload the folder to any static host (Cloudflare Pages "Direct upload", Netlify, GitHub Pages). `_headers` (Cloudflare Pages / Netlify) sets a strict content security policy and other security headers. Try it on a preview deploy first. If you change the form endpoint host, update `connect-src` in `_headers` (currently formspree.io).

## Tailor it per prospect

Defaults live in `config.js`; override with URL parameters (values are validated before display):

    ?company=Acme%20Logistics&segment=automotive&sites=4&pain=asn

| Parameter | Accepts | Falls back to |
|---|---|---|
| company | letters, digits, spaces, basic punctuation, 60 characters | your warehouse |
| segment | automotive, retail, general | 3PL |
| sites | whole number 1 to 99 | 3 |
| pain | exceptions, asn, status, carrier, returns, billing | order and shipment exceptions |

Personalised URLs get a `noindex` meta tag.

## Contact form

The form POSTs JSON to `formEndpoint` in `config.js`. Keep the destination email address out of the repository; use a form service that gives you an opaque endpoint URL, and restrict it to your domain in that service. Until `formEndpoint` is set the form says nothing was sent.

`bookingUrl` (optional): when set, every primary button opens it instead of scrolling to the form.

## Files

- `index.html`: all copy and markup. Complete without scripts.
- `styles.css`: layout and components.
- `glass.css`: dark theme, the fixed `.bg` layer and the frosted `.glass` panels.
- `app.js`: tailoring, nav, split-flap headline, before/after desk, spotlight, tabs, demo player, calculator, form.
- `explode.js`: the exploded view, loaded lazily.
- `config.js`: defaults and supplied details.
- `_headers`: security headers.

## Notes

- No analytics, so no query strings to strip. If you add analytics, strip the query string before it is logged.
- Honours `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast`.
- Source for the survey figures: Inbound Logistics 3PL Perspectives 2026, linked in the page.
