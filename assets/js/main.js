(function () {
  const header = document.getElementById('siteHeader');
  const nav = document.getElementById('mainNav');
  const burger = document.getElementById('navToggle');
  const navLinks = nav ? nav.querySelectorAll('a[href^="#"]') : [];
  const form = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  const formSubmitBtn = document.getElementById('formSubmitBtn');
  const yearEl = document.getElementById('year');
  const browserSlides = document.getElementById('browserSlides');
  const browserUrl = document.getElementById('browserUrl');
  const browserTabs = document.getElementById('browserTabs');

  if (yearEl) yearEl.textContent = new Date().getFullYear();

  function setActiveNav() {
    const scrollY = window.scrollY + 140;
    let current = 'home';
    document.querySelectorAll('section[id]').forEach((section) => {
      if (section.offsetTop <= scrollY) current = section.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === '#' + current);
    });
  }

  function closeNav() {
    if (!nav || !burger) return;
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
  }

  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }

  navLinks.forEach((link) => link.addEventListener('click', closeNav));

  window.addEventListener('scroll', () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    setActiveNav();
  }, { passive: true });
  setActiveNav();

  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -48px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  function setBrowserSlide(index) {
    if (!browserSlides) return;
    browserSlides.style.transform = 'translateX(-' + index * 100 + '%)';
    if (browserTabs) {
      browserTabs.querySelectorAll('button').forEach((btn, i) => {
        btn.classList.toggle('is-active', i === index);
        if (i === index && browserUrl) browserUrl.textContent = btn.dataset.url || '';
      });
    }
  }

  if (browserTabs) {
    browserTabs.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => setBrowserSlide(Number(btn.dataset.slide)));
    });
    let auto = 0;
    setInterval(() => {
      auto = (auto + 1) % 3;
      setBrowserSlide(auto);
    }, 5000);
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The final value is already in the HTML; this only animates it up from 0 once visible.
  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && counters.length && !reduceMotion) {
    const animateCount = (el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix ?? '+';
      if (!Number.isFinite(target)) return;
      const duration = 1400;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (t < 1) requestAnimationFrame(tick);
        else el.textContent = target + suffix;
      };
      requestAnimationFrame(tick);
    };
    const countIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        countIo.unobserve(entry.target);
      });
    }, { threshold: 0 });
    counters.forEach((c) => countIo.observe(c));
  }

  const storesFilter = document.getElementById('storesFilter');
  const storesGrid = document.getElementById('storesGrid');
  const storesEmpty = document.getElementById('storesEmpty');
  if (storesFilter && storesGrid) {
    const cards = storesGrid.querySelectorAll('.store-card');
    const buttons = storesFilter.querySelectorAll('button[data-filter]');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        let shown = 0;
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        cards.forEach((card) => {
          const match = filter === 'all' || card.dataset.category === filter;
          card.hidden = !match;
          if (match) shown += 1;
        });
        if (storesEmpty) storesEmpty.hidden = shown > 0;
      });
    });
  }

  const proofLightbox = document.getElementById('proofLightbox');
  const proofLightboxImg = document.getElementById('proofLightboxImg');
  const proofLightboxCaption = document.getElementById('proofLightboxCaption');
  let proofTrigger = null;

  function openProofLightbox(src, caption, trigger) {
    if (!proofLightbox || !proofLightboxImg || !proofLightboxCaption) return;
    proofTrigger = trigger || null;
    proofLightboxImg.src = src;
    proofLightboxImg.alt = caption;
    proofLightboxCaption.textContent = caption;
    proofLightbox.hidden = false;
    proofLightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-lightbox-open');
    proofLightbox.querySelector('.proof-lightbox__close')?.focus();
  }

  function closeProofLightbox() {
    if (!proofLightbox || !proofLightboxImg) return;
    proofLightbox.hidden = true;
    proofLightbox.setAttribute('aria-hidden', 'true');
    proofLightboxImg.src = '';
    document.body.classList.remove('is-lightbox-open');
    if (proofTrigger) {
      proofTrigger.focus();
      proofTrigger = null;
    }
  }

  document.querySelectorAll('.proof-thumb').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProofLightbox(btn.dataset.proofSrc, btn.dataset.proofCaption, btn);
    });
  });

  if (proofLightbox) {
    proofLightbox.querySelectorAll('[data-proof-close]').forEach((el) => {
      el.addEventListener('click', closeProofLightbox);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !proofLightbox.hidden) closeProofLightbox();
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!formStatus) return;

      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const message = String(data.get('message') || '').trim();

      if (!name || !email || !message) {
        formStatus.textContent = 'Please complete all required fields.';
        formStatus.className = 'form-status is-error';
        return;
      }

      const btnLabel = formSubmitBtn ? formSubmitBtn.textContent : '';
      if (formSubmitBtn) {
        formSubmitBtn.disabled = true;
        formSubmitBtn.textContent = 'Sending…';
      }
      formStatus.textContent = '';
      formStatus.className = 'form-status';

      try {
        const endpoint = form.action.includes('formsubmit.co/') ? form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/') : form.action;
        const res = await fetch(endpoint, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          form.reset();
          formStatus.textContent = 'Enquiry sent. We\'ll be in touch within 24 hours.';
          formStatus.className = 'form-status is-success';
        } else {
          throw new Error('failed');
        }
      } catch {
        // Fallback when the form service is unreachable: open the visitor's email app with the enquiry pre-filled.
        const lines = [];
        data.forEach((value, key) => {
          if (!key.startsWith('_') && !['access_key', 'subject', 'from_name', 'botcheck'].includes(key) && String(value).trim()) lines.push(`${key.charAt(0).toUpperCase() + key.slice(1)}: ${value}`);
        });
        const to = form.dataset.fallbackEmail || form.action.split('/').pop();
        const subject = form.querySelector('[name="subject"]')?.value || 'New enquiry';
        formStatus.textContent = 'Our form service is busy, so we\'ve opened your email app with your enquiry filled in — just press send. You can also WhatsApp us.';
        formStatus.className = 'form-status is-error';
        window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      } finally {
        if (formSubmitBtn) {
          formSubmitBtn.disabled = false;
          formSubmitBtn.textContent = btnLabel || 'Send Enquiry';
        }
      }
    });
  }
})();
