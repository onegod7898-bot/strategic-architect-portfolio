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

  function trackConversion(eventName, eventId) {
    if (typeof window.oaiq !== 'function') return;
    const options = { custom_event_name: eventName };
    if (eventId) options.event_id = eventId;
    window.oaiq("measure", "custom", { type: "custom" }, options);
  }

  async function sendServerConversion(eventId) {
    try {
      const response = await fetch('/api/conversion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId })
      });
      if (!response.ok) throw new Error(`CAPI returned HTTP ${response.status}`);
    } catch (error) {
      console.error('Enquiry was sent, but server-side conversion tracking failed:', error);
    }
  }

  document.querySelectorAll('a[href*="cal.boardy.ai"]').forEach((link) => {
    link.addEventListener('click', () => trackConversion('call_booking_clicked'));
  });
  document.querySelectorAll('a[href*="wa.me"]').forEach((link) => {
    link.addEventListener('click', () => trackConversion('whatsapp_clicked'));
  });
  document.querySelectorAll('a[href*="t.me"]').forEach((link) => {
    link.addEventListener('click', () => trackConversion('telegram_clicked'));
  });

  const languageSelect = document.getElementById('languageSelect');
  if (languageSelect) {
    const match = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/);
    if (match && match[1]) languageSelect.value = match[1];
    languageSelect.addEventListener('change', () => {
      const language = languageSelect.value;
      document.cookie = 'googtrans=/en/' + language + ';path=/';
      document.cookie = 'googtrans=/en/' + language + ';domain=.vercel.app;path=/';
      window.location.reload();
    });
  }

  const currencySelect = document.getElementById('currencySelect');
  const currencyStatus = document.getElementById('currencyStatus');
  let rates = { GBP: 1 };
  const euroRegions = new Set(['AT','BE','CY','DE','EE','ES','FI','FR','GR','HR','IE','IT','LT','LU','LV','MT','NL','PT','SI','SK']);
  const regionCurrencies = {
    GB:'GBP', US:'USD', CA:'CAD', AU:'AUD', NZ:'NZD', NG:'NGN', IN:'INR', JP:'JPY',
    CN:'CNY', HK:'HKD', SG:'SGD', KR:'KRW', ZA:'ZAR', CH:'CHF', BR:'BRL', MX:'MXN',
    AE:'AED', SA:'SAR', QA:'QAR', KW:'KWD', BH:'BHD', OM:'OMR', PK:'PKR', BD:'BDT',
    LK:'LKR', NP:'NPR', ID:'IDR', MY:'MYR', TH:'THB', PH:'PHP', VN:'VND', KE:'KES',
    TZ:'TZS', UG:'UGX', GH:'GHS', EG:'EGP', MA:'MAD', IL:'ILS', TR:'TRY',
    RU:'RUB', UA:'UAH', PL:'PLN', CZ:'CZK', HU:'HUF', RO:'RON', BG:'BGN', DK:'DKK',
    SE:'SEK', NO:'NOK', IS:'ISK', CL:'CLP', CO:'COP', AR:'ARS', PE:'PEN', UY:'UYU',
    FJ:'FJD', PG:'PGK', JM:'JMD', TT:'TTD', DO:'DOP', CR:'CRC', PA:'PAB',
    AF:'AFN', AL:'ALL', DZ:'DZD', AO:'AOA', AG:'XCD', AM:'AMD', AZ:'AZN', BS:'BSD',
    BB:'BBD', BY:'BYN', BZ:'BZD', BJ:'XOF', BT:'BTN', BO:'BOB', BA:'BAM', BW:'BWP',
    BF:'XOF', BI:'BIF', KH:'KHR', CM:'XAF', CV:'CVE', CF:'XAF', TD:'XAF', KM:'KMF',
    CG:'XAF', CD:'CDF', CI:'XOF', DJ:'DJF', DM:'XCD', GQ:'XAF', ER:'ERN', ET:'ETB',
    SZ:'SZL', GA:'XAF', GM:'GMD', GN:'GNF', GW:'XOF', GY:'GYD', HT:'HTG', HN:'HNL',
    IR:'IRR', IQ:'IQD', JO:'JOD', KZ:'KZT', KI:'AUD', KP:'KPW', KG:'KGS', LA:'LAK',
    LB:'LBP', LS:'LSL', LR:'LRD', LY:'LYD', MO:'MOP', MG:'MGA', MW:'MWK', MV:'MVR',
    ML:'XOF', MR:'MRU', MU:'MUR', MD:'MDL', MN:'MNT', MZ:'MZN', MM:'MMK', NA:'NAD',
    NI:'NIO', NE:'XOF', PW:'USD', PY:'PYG', RW:'RWF', KN:'XCD', LC:'XCD', VC:'XCD',
    WS:'WST', ST:'STN', SN:'XOF', SC:'SCR', SL:'SLE', SB:'SBD', SO:'SOS', SS:'SSP',
    SD:'SDG', SR:'SRD', SY:'SYP', TW:'TWD', TJ:'TJS', TL:'USD', TG:'XOF', TO:'TOP',
    TN:'TND', TM:'TMT', TV:'AUD', VU:'VUV', VE:'VES', YE:'YER', ZM:'ZMW', ZW:'ZWG'
  };
  const savedCurrency = localStorage.getItem('portfolio-currency');

  function getVisitorCurrency() {
    const regionMatch = (navigator.language || 'en-GB').match(/-(?:[A-Za-z]{4}-)?([A-Z]{2}|[0-9]{3})$/);
    const region = regionMatch ? regionMatch[1] : '';
    if (regionCurrencies[region]) return regionCurrencies[region];
    if (euroRegions.has(region)) return 'EUR';
    return 'USD';
  }

  function populateCurrencies(currencyList, preferred) {
    if (!currencySelect) return;
    currencySelect.replaceChildren();
    currencyList.forEach((code) => {
      const option = document.createElement('option');
      option.value = code;
      const symbol = new Intl.NumberFormat('en', { style: 'currency', currency: code })
        .formatToParts(0)
        .find((part) => part.type === 'currency').value;
      option.textContent = code + ' (' + symbol + ')';
      currencySelect.appendChild(option);
    });
    currencySelect.value = currencyList.includes(preferred) ? preferred : 'GBP';
    updatePrices(currencySelect.value);
  }

  function formatPrice(gbp, currency) {
    const locale = currency === 'GBP' ? 'en-GB' : navigator.language || 'en-US';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    }).format(gbp * rates[currency]);
  }

  function updatePrices(currency) {
    document.querySelectorAll('[data-price-gbp]').forEach((element) => {
      const gbp = Number(element.dataset.priceGbp);
      if (!Number.isFinite(gbp)) return;
      const prefix = element.textContent.trim().startsWith('from ') ? 'from ' : '';
      const suffix = element.dataset.suffix || '';
      element.textContent = prefix + formatPrice(gbp, currency) + suffix;
    });
  }

  if (currencySelect) {
    currencySelect.disabled = true;
    currencySelect.addEventListener('change', () => {
      localStorage.setItem('portfolio-currency', currencySelect.value);
      updatePrices(currencySelect.value);
    });

    fetch('https://open.er-api.com/v6/latest/GBP')
      .then((response) => {
        if (!response.ok) throw new Error('Exchange-rate service returned ' + response.status);
        return response.json();
      })
      .then((data) => {
        if (data.result !== 'success' || !data.rates || !Number.isFinite(data.rates.USD)) {
          throw new Error('Exchange-rate response was invalid');
        }
        rates = data.rates;
        const currencies = Object.keys(rates).filter((code) => /^[A-Z]{3}$/.test(code)).sort();
        const preferred = savedCurrency && rates[savedCurrency] ? savedCurrency : getVisitorCurrency();
        populateCurrencies(currencies, preferred);
        currencySelect.disabled = false;
        if (currencyStatus) currencyStatus.textContent = 'Indicative GBP-based rates, updated daily.';
      })
      .catch((error) => {
        currencySelect.value = 'GBP';
        updatePrices('GBP');
        currencySelect.disabled = false;
        if (currencyStatus) currencyStatus.textContent = 'Live exchange rates are unavailable; prices are shown in GBP.';
        console.error('Unable to load currency conversion rates:', error);
      });
  }

  const chatToggle = document.getElementById('chatToggle');
  const chatPanel = document.getElementById('chatPanel');
  const chatClose = document.getElementById('chatClose');
  const chatMessages = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  function setChatOpen(open) {
    if (!chatPanel || !chatToggle) return;
    chatPanel.classList.toggle('is-open', open);
    chatPanel.setAttribute('aria-hidden', String(!open));
    chatToggle.setAttribute('aria-expanded', String(open));
  }

  if (chatToggle) chatToggle.addEventListener('click', () => setChatOpen(!(chatPanel && chatPanel.classList.contains('is-open'))));
  if (chatClose) chatClose.addEventListener('click', () => setChatOpen(false));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setChatOpen(false);
  });

  function getChatIntent(question) {
    const text = question.toLowerCase();
    if (/\b(price|prices|pricing|cost|costs|budget|quote|how much)\b/.test(text)) return 'pricing';
    if (/\b(book|booking|call|meeting|speak|consult|appointment)\b/.test(text)) return 'booking';
    if (/\b(how long|timeline|when|deadline|launch date)\b/.test(text)) return 'timeline';
    if (/\b(seo|marketing|audit|branding|social|automation|optimisation|optimization|cro|growth)\b/.test(text)) return 'growth';
    if (/\b(website|web site|site|shop|store|shopify|wordpress|wix|squarespace|godaddy|etsy|build|design|redesign|refresh|rebuild|develop)\b/.test(text)) return 'services';
    return 'other';
  }

  function respondToChat(question, chosenIntent) {
    if (!chatMessages) return;
    const userMessage = document.createElement('p');
    userMessage.className = 'chat-message chat-message--user';
    userMessage.textContent = question;
    chatMessages.appendChild(userMessage);

    const intent = chosenIntent || getChatIntent(question);
    const botMessage = document.createElement('p');
    botMessage.className = 'chat-message chat-message--bot';

    if (intent === 'services') {
      botMessage.append('We create custom business websites and online stores on Shopify, WordPress, Wix, Squarespace, GoDaddy and Etsy. ');
      const workLink = document.createElement('a');
      workLink.href = '#work';
      workLink.textContent = 'See our work';
      botMessage.append(workLink, ' or ');
      const servicesLink = document.createElement('a');
      servicesLink.href = '#services';
      servicesLink.textContent = 'explore services';
      botMessage.append(servicesLink, '.');
    } else if (intent === 'pricing') {
      const currency = currencySelect ? currencySelect.value : 'GBP';
      botMessage.textContent = 'Starting prices: custom websites ' + formatPrice(2500, currency) + ', Shopify builds ' + formatPrice(1800, currency) + ', SEO audits ' + formatPrice(450, currency) + ', and marketing support ' + formatPrice(600, currency) + '/month. Final pricing depends on scope.';
    } else if (intent === 'timeline') {
      botMessage.textContent = 'Timelines depend on the project scope, integrations and how soon content is ready. We agree a clear scope and launch timeline before work starts.';
    } else if (intent === 'growth') {
      botMessage.textContent = 'We can help with SEO audits, e-commerce marketing, branding, social media and automation. Tell us what you want to improve and we’ll recommend a focused next step.';
    } else if (intent === 'booking') {
      botMessage.append('Book directly or message me first: ');
      const bookingLink = document.createElement('a');
      bookingLink.href = 'https://cal.boardy.ai/6b8ae4cd165d';
      bookingLink.target = '_blank';
      bookingLink.rel = 'noopener noreferrer';
      bookingLink.textContent = 'book a 15-minute Intro or 30-minute Audit';
      bookingLink.addEventListener('click', () => trackConversion('call_booking_clicked'));
      botMessage.append(bookingLink, ', or ');
      const messageLink = document.createElement('a');
      messageLink.href = 'https://cal.boardy.ai/olawale-oriyomi-52ba90289';
      messageLink.target = '_blank';
      messageLink.rel = 'noopener noreferrer';
      messageLink.textContent = 'message me before booking';
      messageLink.addEventListener('click', () => trackConversion('call_booking_clicked'));
      botMessage.append(messageLink, '. You can also ');
      const emailLink = document.createElement('a');
      emailLink.href = 'mailto:architectthestrategic@gmail.com';
      emailLink.textContent = 'email us';
      botMessage.append(emailLink, '.');
    } else {
      botMessage.append('I can help with services, pricing, project timelines, SEO or booking a call. Or ');
      const contactLink = document.createElement('a');
      contactLink.href = '#contact';
      contactLink.textContent = 'send us your question';
      botMessage.append(contactLink, ' and we’ll get back to you.');
    }

    chatMessages.appendChild(botMessage);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  document.querySelectorAll('[data-chat-answer]').forEach((button) => {
    button.addEventListener('click', () => {
      respondToChat(button.textContent.trim(), button.dataset.chatAnswer);
    });
  });

  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const question = chatInput.value.trim();
      if (!question) return;
      respondToChat(question);
      chatInput.value = '';
      chatInput.focus();
    });
  }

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

  const reviewForm = document.getElementById('reviewForm');
  const reviewStatus = document.getElementById('reviewStatus');
  const reviewSubmitButton = reviewForm ? reviewForm.querySelector('button[type="submit"]') : null;

  if (reviewForm && reviewStatus) {
    reviewForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!reviewForm.reportValidity()) return;

      const originalLabel = reviewSubmitButton ? reviewSubmitButton.textContent : '';
      if (reviewSubmitButton) {
        reviewSubmitButton.disabled = true;
        reviewSubmitButton.textContent = 'Sending…';
      }
      reviewStatus.textContent = '';
      reviewStatus.className = 'form-status';

      try {
        const response = await fetch(reviewForm.action, {
          method: 'POST',
          body: new FormData(reviewForm),
          headers: { Accept: 'application/json' }
        });
        const result = await response.json();
        if (!response.ok || result.success !== true) {
          throw new Error(result.message || 'Review submission was not accepted');
        }

        reviewForm.reset();
        reviewStatus.textContent = 'Thank you! Your review has been sent privately for review before publication.';
        reviewStatus.className = 'form-status is-success';
        trackConversion('review_submitted');
      } catch (error) {
        console.error('Unable to submit customer review:', error);
        reviewStatus.textContent = 'We could not send your review just now. Please try again or email architectthestrategic@gmail.com.';
        reviewStatus.className = 'form-status is-error';
      } finally {
        if (reviewSubmitButton) {
          reviewSubmitButton.disabled = false;
          reviewSubmitButton.textContent = originalLabel || 'Submit review';
        }
      }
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
      const eventId = window.crypto && typeof window.crypto.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      if (formSubmitBtn) {
        formSubmitBtn.disabled = true;
        formSubmitBtn.textContent = 'Sending…';
      }
      formStatus.textContent = '';
      formStatus.className = 'form-status';

      try {
        try {
          const endpoint = form.action.includes('formsubmit.co/') ? form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/') : form.action;
          const res = await fetch(endpoint, {
            method: 'POST',
            body: data,
            headers: { Accept: 'application/json' },
          });
          if (!res.ok) throw new Error(`Enquiry service returned HTTP ${res.status}`);
        } catch (error) {
          console.error('Unable to submit the enquiry:', error);
          // Fallback when the form service is unreachable: open the visitor's email app with the enquiry pre-filled.
          const lines = [];
          data.forEach((value, key) => {
            if (!key.startsWith('_') && String(value).trim()) lines.push(`${key.charAt(0).toUpperCase() + key.slice(1)}: ${value}`);
          });
          const to = form.dataset.fallbackEmail || form.action.split('/').pop();
          const subject = form.querySelector('[name="_subject"]')?.value || 'New enquiry';
          formStatus.textContent = 'Our form service is busy, so we\'ve opened your email app with your enquiry filled in — just press send. You can also WhatsApp us.';
          formStatus.className = 'form-status is-error';
          window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
          return;
        }

        form.reset();
        formStatus.textContent = 'Enquiry sent. We\'ll be in touch within 24 hours.';
        formStatus.className = 'form-status is-success';
        try {
          trackConversion('enquiry_submitted', eventId);
        } catch (error) {
          console.error('Enquiry was sent, but browser conversion tracking failed:', error);
        }
        sendServerConversion(eventId);
      } finally {
        if (formSubmitBtn) {
          formSubmitBtn.disabled = false;
          formSubmitBtn.textContent = btnLabel || 'Send Enquiry';
        }
      }
    });
  }

  const voiceGuide = document.getElementById('voiceGuide');
  if (voiceGuide && 'speechSynthesis' in window) {
    let voiceEnabled = false;
    let currentSection = '';
    let hoverTimer = null;
    let lastNarratedKey = '';
    let hoverCooldown = false;

    function getEnglishFemaleVoice() {
      const voices = window.speechSynthesis.getVoices();
      const femaleNames = /Sonia|Susan|Zira|Hazel|Jenny|Aria|Samantha|Victoria|Serena|Karen|Martha|Female/i;
      return voices.find((voice) => voice.lang?.toLowerCase().startsWith('en-gb') && femaleNames.test(voice.name))
        || voices.find((voice) => voice.lang?.toLowerCase().startsWith('en') && femaleNames.test(voice.name))
        || voices.find((voice) => voice.lang?.toLowerCase().startsWith('en-gb'))
        || voices.find((voice) => voice.lang?.toLowerCase().startsWith('en'));
    }

    function narrate(text) {
      if (!voiceEnabled || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = getEnglishFemaleVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || 'en-GB';
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
      utterance.volume = 1;
      utterance.onstart = () => voiceGuide.classList.add('is-speaking');
      utterance.onend = () => voiceGuide.classList.remove('is-speaking');
      utterance.onerror = () => voiceGuide.classList.remove('is-speaking');
      window.speechSynthesis.speak(utterance);
    }

    function sectionText(section) {
      const heading = section.querySelector('h1, h2, h3')?.textContent?.trim();
      const lead = section.querySelector('.section__lead, .hero__sub, .case__desc')?.textContent?.trim();
      if (!heading) return '';
      return lead ? `${heading}. ${lead}` : heading;
    }

    function cleanVoiceText(text) {
      return String(text || '')
        .replace(/\u00a0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 260);
    }

    function describeElement(element) {
      if (!element || element === document.body || element === document.documentElement) return '';

      if (element.matches('input, textarea, select')) {
        const label = element.labels?.length
          ? Array.from(element.labels).map((item) => item.textContent).join(' ')
          : element.getAttribute('aria-label');
        return cleanVoiceText(`${label || element.placeholder || element.name || 'Form control'}${element.value ? '. Current value: ' + element.value : ''}`);
      }

      const label = element.getAttribute('aria-label')
        || element.dataset.proofCaption
        || element.dataset.voice
        || element.getAttribute('title');
      if (label) return cleanVoiceText(label);

      if (element.matches('img')) {
        return cleanVoiceText(element.alt || 'Image');
      }

      if (element.matches('summary')) {
        return cleanVoiceText(`Question: ${element.textContent}`);
      }

      if (element.matches('a, button')) {
        return cleanVoiceText(element.textContent || element.getAttribute('title') || 'Clickable control');
      }

      if (element.matches('article, .case, .store-card')) {
        const heading = element.querySelector('h1, h2, h3, h4')?.textContent;
        const description = element.querySelector('.case__desc, .store-card p, .founder__bio')?.textContent;
        return cleanVoiceText([heading, description].filter(Boolean).join('. '));
      }

      return cleanVoiceText(element.textContent);
    }

    function narratedEvent(prefix, element) {
      if (!voiceEnabled) return;
      if (element.closest('#voiceGuide')) return;
      const text = describeElement(element);
      if (!text) return;
      const key = prefix + ':' + text;
      if (key === lastNarratedKey) return;
      lastNarratedKey = key;
      narrate(prefix + ': ' + text);
    }

    function findVoiceTarget(target) {
      return target.closest(
        '[data-voice], [aria-label], [data-proof-caption], h1, h2, h3, h4, p, a, button, summary, input, textarea, select, img, article, li, details, .case__stat, .store-card__tag, .store-card__meta, .svc-item, .process__item, .faq__item'
      );
    }

    voiceGuide.addEventListener('click', () => {
      if (!voiceEnabled) {
        voiceEnabled = true;
        voiceGuide.setAttribute('aria-pressed', 'true');
        voiceGuide.setAttribute('aria-label', 'Stop English voice guide');
        voiceGuide.querySelector('.voice-guide__copy strong').textContent = 'Voice guide on';
        voiceGuide.querySelector('.voice-guide__copy span').textContent = 'Stop narration';
        narrate('Welcome to The Strategic Architect. I will guide you as you explore the page.');
      } else {
        voiceEnabled = false;
        window.speechSynthesis.cancel();
        voiceGuide.classList.remove('is-speaking');
        voiceGuide.setAttribute('aria-pressed', 'false');
        voiceGuide.setAttribute('aria-label', 'Start English voice guide');
        voiceGuide.querySelector('.voice-guide__copy strong').textContent = 'Voice guide';
        voiceGuide.querySelector('.voice-guide__copy span').textContent = 'Start English narration';
      }
    });

    if ('IntersectionObserver' in window) {
      const guidedSections = document.querySelectorAll('section, article[id]');
      const voiceObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || !voiceEnabled) return;
          const text = sectionText(entry.target);
          if (!text || text === currentSection) return;
          currentSection = text;
          narrate(text);
        });
      }, { threshold: 0.35 });
      guidedSections.forEach((section) => voiceObserver.observe(section));
    }

    document.addEventListener('pointerover', (event) => {
      if (!voiceEnabled) return;
      const target = findVoiceTarget(event.target);
      if (!target) return;
      window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => {
        if (!voiceEnabled || hoverCooldown) return;
        narratedEvent('You are now viewing', target);
        hoverCooldown = true;
        window.setTimeout(() => { hoverCooldown = false; }, 700);
      }, 380);
    });

    document.addEventListener('pointerout', (event) => {
      if (!event.relatedTarget) return;
      window.clearTimeout(hoverTimer);
    });

    document.addEventListener('focusin', (event) => {
      if (!voiceEnabled) return;
      const target = findVoiceTarget(event.target);
      if (target) narratedEvent('Focused', target);
    });

    document.addEventListener('click', (event) => {
      if (!voiceEnabled) return;
      const target = findVoiceTarget(event.target);
      if (target) narratedEvent('Selected', target);
    }, true);

    window.addEventListener('beforeunload', () => window.speechSynthesis.cancel());
  } else if (voiceGuide) {
    voiceGuide.hidden = true;
  }
})();
