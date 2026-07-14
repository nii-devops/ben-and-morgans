'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');

const { insertLead } = require('./db');

const app = express();

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:8080')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const SERVE_STATIC = process.env.SERVE_STATIC === 'true';

// Trust exactly one reverse-proxy hop (nginx/Caddy/Render/etc.) so
// express-rate-limit sees the real client IP instead of the proxy IP.
// Do not set this to `true` (trust all hops) in production.
app.set('trust proxy', 1);

/* ---------------------------------------------------------------
 * Security headers
 * ------------------------------------------------------------- */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginResourcePolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

app.disable('x-powered-by');

/* ---------------------------------------------------------------
 * CORS — only allow the configured origin(s) to call the API.
 * ------------------------------------------------------------- */
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow same-origin / non-browser requests (no Origin header) through.
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['POST', 'GET'],
  })
);

// Small body limit — this endpoint only ever needs a short JSON payload.
app.use(express.json({ limit: '10kb' }));

/* ---------------------------------------------------------------
 * Rate limiting for the public contact endpoint.
 * ------------------------------------------------------------- */
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please try again later.' },
});

/* ---------------------------------------------------------------
 * Contact endpoint
 *
 * Defense in depth against SQL injection / abuse:
 *   1. express-validator whitelists shape, length and format of every
 *      field before it is ever touched.
 *   2. db.js uses better-sqlite3 *prepared statements* with bound
 *      parameters ("?") — user input is always passed as data, never
 *      concatenated into SQL text, so injection is not possible
 *      regardless of what a client submits.
 *   3. A honeypot field silently rejects simple bots.
 *   4. Rate limiting caps abuse from a single IP.
 * ------------------------------------------------------------- */
const contactValidators = [
  body('name').trim().isLength({ min: 2, max: 80 }).escape(),
  body('phone')
    .trim()
    .matches(/^[0-9+()\-\s]{7,20}$/)
    .withMessage('Invalid phone number'),
  body('email').trim().isEmail().isLength({ max: 120 }).normalizeEmail(),
  body('service')
    .trim()
    .isIn(['Networking', 'CCTV', 'Software', 'Starlink', 'Other'])
    .withMessage('Invalid service selection'),
  body('message').trim().isLength({ min: 5, max: 1000 }).escape(),
  // Honeypot — real users never see or fill this field.
  body('website').optional({ checkFalsy: true }).isEmpty(),
];

app.post('/api/contact', contactLimiter, contactValidators, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ ok: false, error: 'Invalid submission.' });
  }

  const { name, phone, email, service, message } = req.body;

  try {
    insertLead({ name, phone, email, service, message });
    return res.status(201).json({ ok: true });
  } catch (err) {
    // Never leak internals (stack traces, SQL, file paths) to the client.
    console.error('Failed to store lead:', err.message);
    return res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'ben-and-morgan-api' });
});

/* ---------------------------------------------------------------
 * Optional: serve the static frontend from the same process.
 * Disabled by default — most deployments will host the static site
 * on Netlify/Vercel/GitHub Pages and this API separately.
 * ------------------------------------------------------------- */
if (SERVE_STATIC) {
  const siteRoot = path.join(__dirname, '..');
  app.use(express.static(siteRoot, { index: 'index.html', dotfiles: 'deny' }));
}

/* ---------------------------------------------------------------
 * Generic error handler — no stack traces or internals sent to clients.
 * ------------------------------------------------------------- */
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err && err.message === 'Not allowed by CORS') {
    return res.status(403).json({ ok: false, error: 'Forbidden' });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ ok: false, error: 'Internal server error' });
});

app.listen(PORT, HOST, () => {
  console.log(`Ben & Morgan API listening on http://${HOST}:${PORT}`);
});
