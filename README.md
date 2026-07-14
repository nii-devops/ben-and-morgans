# Ben & Morgan — Website

A responsive marketing website for **Ben & Morgan**, covering home & office
networking, CCTV installation, software development, and Starlink
installation & subscription. Built as a dependency-free static site (plain
HTML/CSS/JS — no build step required) with WhatsApp click-to-chat integrated
throughout, plus an optional hardened backend for the contact form.

## Structure

```
index.html          Main page (all sections)
css/style.css        Styles
js/script.js          Behaviour: nav, scroll reveal, lightbox, form
favicon.svg           Site icon
images/                Photos used across the site
robots.txt

_headers, netlify.toml, vercel.json, .htaccess
                       Security headers for common static hosts (pick the
                       one matching where you deploy)

server/                Optional Node/Express backend for the contact form
  server.js
  db.js
  package.json
  .env.example
```

## Running locally

The site is static, so any local web server works:

```bash
# from the project root
python3 -m http.server 8080
# then open http://localhost:8080
```

## Before you go live — replace the placeholders

- **Email**: `info@benandmorgan.com` is a placeholder used throughout
  (`index.html`). Replace it with your real business inbox everywhere it
  appears.
- **WhatsApp / phone number**: `+233554279975` is wired into every
  WhatsApp button, the floating chat bubble, and the footer. Update it in
  `index.html` (search for `233554279975`) if it ever changes.
- **Stats & testimonials**: the hero stats (10+ years, 500+ installs) and
  the testimonial quotes are placeholder content — swap in your real
  numbers and (with permission) real client feedback.
- **Service area / hours**: currently "Serving homes & businesses across
  Ghana" and "Mon–Sat 8am–6pm" — adjust to match reality.

## Images

The photos in `images/` are sourced from Unsplash and Pexels (free-to-use
licenses). Filenames retain the original photographer credit:

- Bernd Dittrich, Evgeny Opanasenko, Miłosz Klinowski, Olena Bohovyk — Unsplash
- Brett Sayles — Pexels

## Deploying the static site

Any static host works. Security headers are pre-configured for the most
common ones — deploy the whole repo root and the matching config file is
picked up automatically:

- **Netlify**: uses `netlify.toml` (and `_headers` as a fallback).
- **Vercel**: uses `vercel.json`.
- **Apache / shared hosting**: uses `.htaccess` (requires `mod_headers`
  and `mod_rewrite` enabled).
- **GitHub Pages**: doesn't support custom response headers. The CSP
  `<meta>` tag in `index.html` still applies, but for full header-based
  hardening (HSTS, X-Frame-Options, etc.) prefer Netlify/Vercel or a host
  that lets you set headers.

## The contact form and WhatsApp

The contact form works without any backend: on submit it validates the
fields client-side, then opens WhatsApp (`wa.me`) with the message
pre-filled so the visitor sends it themselves — nothing is stored unless
they hit send. If you deploy the optional backend below, the form also
best-effort logs the lead to your own database; this never blocks or
delays the WhatsApp hand-off.

## Optional backend (`server/`)

A small Express API that stores contact-form leads in SQLite. This is
where the SQL-injection hardening actually lives — see **Security**
below.

```bash
cd server
npm install
cp .env.example .env   # then edit ALLOWED_ORIGINS to match your site's domain
npm start
```

Deploy it anywhere that runs Node (Render, Railway, Fly.io, a VPS with
Caddy/nginx in front for TLS). Point your static host's `/api/*` requests
at it (see the commented example in `netlify.toml`), or set
`SERVE_STATIC=true` in `.env` to have the same Node process serve the
whole site.

## Security hardening

**Frontend**

- Strict Content-Security-Policy (script-src/style-src/font-src all
  `'self'`, no inline scripts, no third-party requests at all — every
  asset is self-hosted).
- No inline event handlers; all JS is in one external, CSP-friendly file.
- Real security headers (not just the CSP meta tag) via `_headers` /
  `netlify.toml` / `vercel.json` / `.htaccess`: HSTS, X-Frame-Options,
  X-Content-Type-Options, Referrer-Policy, Permissions-Policy,
  Cross-Origin-Opener-Policy.
- Client-side form validation plus a honeypot field to cut down on bot
  spam (defense in depth, not a security boundary on its own).

**Backend (`server/`)**

- **SQL injection**: all database access goes through `better-sqlite3`
  prepared statements with bound `?` parameters (see `server/db.js`).
  User input is never concatenated into SQL text, so it can't be
  interpreted as SQL regardless of what's submitted.
- Every field is validated and whitelisted with `express-validator`
  before it touches the database (length limits, format checks, an enum
  whitelist for the service field).
- `helmet` sets the same security headers on API responses.
- CORS is locked to an explicit allow-list (`ALLOWED_ORIGINS`), not `*`.
- Rate limiting on `/api/contact` (5 requests / 15 min / IP).
- Generic error responses — no stack traces, SQL, or file paths are ever
  sent to the client.
- Secrets/config live in `.env` (gitignored); `.env.example` documents
  what's needed.

## Light / dark mode

The toggle button in the header (moon/sun icon, also present in the
mobile menu bar) switches between light and dark themes.

- New visitors get the theme matching their OS preference automatically,
  via CSS `prefers-color-scheme` — no JavaScript involved, no flash.
- Clicking the toggle sets an explicit override (`data-theme` on
  `<html>`) that beats the OS preference and is remembered via
  `localStorage`, so it persists across visits.
- The hero, the lightbox, and a couple of "chip on a photo" elements
  (the about-section stat badge, the hero's outline button) intentionally
  stay on a fixed dark treatment in both themes, since they sit directly
  on top of photography rather than the page background.

## Browser support

Modern evergreen browsers (Chrome, Edge, Firefox, Safari). Progressive
enhancement throughout: if JavaScript fails to load, all content is still
visible (scroll-reveal animation defaults to "visible", not hidden), and
core links (WhatsApp, `tel:`/`mailto:`, anchors) work with plain HTML.
