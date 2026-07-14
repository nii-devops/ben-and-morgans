'use strict';

/**
 * Ben & Morgan — site behaviour.
 * No third-party libraries, no inline scripts/handlers (CSP-friendly),
 * no use of eval/innerHTML with unsanitised input.
 */
(function () {
  var WHATSAPP_NUMBER = '233554279975';

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- Theme toggle ----------------
     Dark is the default; light is applied automatically via a
     `prefers-color-scheme` media query in CSS with zero JS/flash for
     new visitors. This block only takes over once a visitor makes an
     explicit choice, persisting it to localStorage and setting
     [data-theme] on <html> so CSS can override the OS preference. */
  var THEME_KEY = 'bm-theme';
  var themeToggle = document.getElementById('themeToggle');
  var storedTheme = null;
  try {
    storedTheme = localStorage.getItem(THEME_KEY);
  } catch (e) {
    /* localStorage can be unavailable in private browsing — ignore. */
  }
  if (storedTheme === 'light' || storedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', storedTheme);
  }

  function currentTheme() {
    var explicit = document.documentElement.getAttribute('data-theme');
    if (explicit) return explicit;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function updateThemeToggleLabel() {
    if (!themeToggle) return;
    var isLight = currentTheme() === 'light';
    themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  }
  updateThemeToggleLabel();

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = currentTheme() === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* localStorage can be unavailable in private browsing — ignore. */
      }
      updateThemeToggleLabel();
    });
  }

  /* ---------------- Back to top ---------------- */
  var backToTop = document.getElementById('backToTop');
  function toggleBackToTop() {
    backToTop.classList.toggle('visible', window.scrollY > 600);
  }
  backToTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------------- Header scroll state ---------------- */
  var header = document.getElementById('siteHeader');
  var onScroll = function () {
    if (window.scrollY > 12) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    toggleBackToTop();
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- Mobile nav toggle ---------------- */
  var navToggle = document.getElementById('navToggle');
  var mainNav = document.getElementById('mainNav');
  navToggle.addEventListener('click', function () {
    var isOpen = mainNav.classList.toggle('open');
    navToggle.classList.toggle('open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  var navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      mainNav.classList.remove('open');
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });

  /* ---------------- Active nav link on scroll ---------------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var setActiveLink = function () {
    var scrollPos = window.scrollY + 140;
    var current = sections[0];
    sections.forEach(function (sec) {
      if (sec.offsetTop <= scrollPos) current = sec;
    });
    navLinks.forEach(function (link) {
      var match = link.getAttribute('href') === '#' + current.id;
      link.classList.toggle('active', match);
    });
  };
  document.addEventListener('scroll', throttle(setActiveLink, 120), { passive: true });
  setActiveLink();

  function throttle(fn, wait) {
    var last = 0;
    return function () {
      var now = Date.now();
      if (now - last >= wait) {
        last = now;
        fn();
      }
    };
  }

  /* ---------------- Scroll reveal ----------------
     Elements are visible by default (see CSS). Only arm them with
     .pre-reveal right before we start observing, so there is never a
     window where content is invisible without JS actively managing it. */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach(function (el) {
      el.classList.add('pre-reveal');
      io.observe(el);
    });
  }

  /* ---------------- Lightbox gallery ---------------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxCaption = document.getElementById('lightboxCaption');
  var lightboxClose = document.getElementById('lightboxClose');
  var lastFocused = null;

  document.querySelectorAll('.gallery-item').forEach(function (item) {
    item.addEventListener('click', function () {
      var full = item.getAttribute('data-full');
      var caption = item.getAttribute('data-caption') || '';
      lastFocused = item;
      lightboxImg.src = full;
      lightboxImg.alt = caption;
      lightboxCaption.textContent = caption;
      lightbox.hidden = false;
      lightboxClose.focus();
      document.body.style.overflow = 'hidden';
    });
  });

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.src = '';
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }
  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
  });

  /* ---------------- Contact form ---------------- */
  var form = document.getElementById('contactForm');
  var formNote = document.getElementById('formNote');
  var submitBtn = document.getElementById('submitBtn');

  var validators = {
    name: function (v) { return v.trim().length >= 2 && v.trim().length <= 80; },
    phone: function (v) { return /^[0-9+()\-\s]{7,20}$/.test(v.trim()); },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) && v.trim().length <= 120; },
    service: function (v) { return v.trim().length > 0; },
    message: function (v) { return v.trim().length >= 5 && v.trim().length <= 1000; }
  };
  var errorMessages = {
    name: 'Please enter your full name (2-80 characters).',
    phone: 'Please enter a valid phone number.',
    email: 'Please enter a valid email address.',
    service: 'Please select a service.',
    message: 'Message should be between 5 and 1000 characters.'
  };

  function showFieldError(field, message) {
    var errEl = document.getElementById('err-' + field);
    if (errEl) errEl.textContent = message || '';
  }

  function validateField(field) {
    var el = form.elements[field];
    var valid = validators[field](el.value);
    showFieldError(field, valid ? '' : errorMessages[field]);
    return valid;
  }

  ['name', 'phone', 'email', 'service', 'message'].forEach(function (field) {
    var el = form.elements[field];
    el.addEventListener('blur', function () { validateField(field); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    formNote.textContent = '';
    formNote.className = 'form-note';

    // Honeypot: if this hidden field has a value, silently drop (likely a bot).
    if (form.elements.website && form.elements.website.value) {
      formNote.textContent = 'Something went wrong. Please try again.';
      formNote.classList.add('error');
      return;
    }

    var fields = ['name', 'phone', 'email', 'service', 'message'];
    var allValid = fields.map(validateField).every(Boolean);
    if (!allValid) {
      formNote.textContent = 'Please fix the highlighted fields.';
      formNote.classList.add('error');
      return;
    }

    var data = {
      name: form.elements.name.value.trim(),
      phone: form.elements.phone.value.trim(),
      email: form.elements.email.value.trim(),
      service: form.elements.service.value,
      message: form.elements.message.value.trim()
    };

    submitBtn.disabled = true;

    // Best-effort: log the lead to our own backend if one is deployed.
    // Never blocks the WhatsApp hand-off below, and fails silently if
    // no backend is present (this site also works as a static site).
    postLeadToServer(data);

    var text =
      'New enquiry from the website:%0A' +
      'Name: ' + encodeURIComponent(data.name) + '%0A' +
      'Phone: ' + encodeURIComponent(data.phone) + '%0A' +
      'Email: ' + encodeURIComponent(data.email) + '%0A' +
      'Service: ' + encodeURIComponent(data.service) + '%0A' +
      'Message: ' + encodeURIComponent(data.message);

    var waUrl = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + text;
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    formNote.textContent = 'Opening WhatsApp with your details ready to send...';
    formNote.classList.add('success');
    form.reset();
    submitBtn.disabled = false;
  });

  function postLeadToServer(data) {
    if (!window.fetch) return;
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).catch(function () {
      /* No backend deployed, or offline — safe to ignore. */
    });
  }
})();
