/* =========================================================
   RE-ARCH Symposium — scripts
   Animations ported from the old Lektor theme (fullarchcourse.ru):
   preloader strips, char/line text reveal, section-title corners,
   counters, efficiency cards, days cards, price timeline, speakers,
   FAQ stagger, hiding header, ticker, smooth anchors, popups.
   ========================================================= */
(function () {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined';
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (hasGSAP && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('js');

  /* ================== Smooth scroll (Lenis) ================== */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;
  if (typeof window.Lenis !== 'undefined' && !reduceMotion) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true, anchors: false });
    if (hasGSAP) {
      if (ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: 'smooth' }));

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ================== Preloader ================== */
  const preloaderDone = new Promise((resolve) => {
    const PRELOADER_KEY = 'rearch_preloader_v1';
    const preloader = document.getElementById('preloader');
    if (!preloader || !hasGSAP) { preloader && preloader.remove(); resolve(); return; }
    let shown = false;
    try { shown = !!sessionStorage.getItem(PRELOADER_KEY); } catch (e) { /* storage blocked */ }
    if (shown) { preloader.remove(); resolve(); return; }

    document.documentElement.classList.add('is-loading');
    lenis && lenis.stop();
    const inner = $('.preloader__inner', preloader);
    const percentEl = $('.preloader__progress-percent', preloader);
    const barEl = $('.preloader__progress-bar', preloader);
    const strips = $$('.preloader__strip', preloader);
    const images = Array.from(document.images);
    const total = Math.max(images.length, 1);
    let loaded = 0, realProgress = 0;
    const minDuration = 1.2;
    const start = performance.now();

    const onAsset = () => { loaded++; realProgress = Math.min(1, loaded / total); };
    images.forEach((img) => {
      if (img.complete) onAsset();
      else { img.addEventListener('load', onAsset, { once: true }); img.addEventListener('error', onAsset, { once: true }); }
    });
    window.addEventListener('load', () => { realProgress = 1; });
    setTimeout(() => { realProgress = 1; }, 6000); // safety

    function finish() {
      try { sessionStorage.setItem(PRELOADER_KEY, '1'); } catch (e) { /* ignore */ }
      gsap.timeline({
        onComplete: () => {
          preloader.remove();
          document.documentElement.classList.remove('is-loading');
          lenis && lenis.start();
          requestAnimationFrame(() => ScrollTrigger && ScrollTrigger.refresh(true));
          resolve();
        }
      })
        .to(inner, { opacity: 0, duration: 0.4, ease: 'power1.out' })
        .to(strips, { yPercent: -120, duration: 0.9, ease: 'power4.inOut', stagger: { each: 0.08 } }, '-=0.1');
    }

    const tick = () => {
      const elapsed = (performance.now() - start) / 1000;
      const fake = Math.min(1, elapsed / minDuration);
      const pct = Math.round(Math.min(realProgress, fake) * 100);
      gsap.set(barEl, { width: pct + '%' });
      percentEl.textContent = pct + '%';
      if (realProgress >= 1 && fake >= 1) {
        gsap.ticker.remove(tick);
        gsap.delayedCall(0.25, finish);
      }
    };
    gsap.ticker.add(tick);
  });

  /* ================== Split helpers (from old theme) ================== */
  function splitTextPreserveHTML(element) {
    const chars = [];
    (function walk(node) {
      if (node.nodeType === 1 && (node.tagName === 'svg' || node.classList.contains('corner'))) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text.trim()) return;
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'word';
          [...part].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'char';
            c.textContent = ch;
            w.appendChild(c);
            chars.push(c);
          });
          frag.appendChild(w);
        });
        node.replaceWith(frag);
        return;
      }
      [...node.childNodes].forEach(walk);
    })(element);
    return chars;
  }

  function onView(el, cb, threshold = 0.1, rootMargin = '0px') {
    if (!el) return;
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { cb(); obs.unobserve(e.target); } });
    }, { threshold, rootMargin });
    io.observe(el);
  }

  /* chars "pop" in (old: animateTextByChars) */
  function animateChars(el, o = {}) {
    const chars = splitTextPreserveHTML(el);
    gsap.fromTo(chars, { scale: o.scaleFrom ?? 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: o.duration ?? 1, ease: 'power3.out', stagger: o.stagger ?? 0.04 });
  }

  /* lines from bottom (old: animateTextByLines) */
  function animateLines(el, o = {}) {
    const lines = el.innerHTML.split(/<br\s*\/?>/i).filter((l) => l.trim());
    el.innerHTML = lines.map((l) => `<span class="line">${l.trim()}</span>`).join('<br>');
    gsap.fromTo($$('.line', el), { y: o.yFrom ?? 30, opacity: 0 },
      { y: 0, opacity: 1, duration: o.duration ?? 1, ease: 'power3.out', stagger: o.stagger ?? 0.1 });
  }

  /* section-title: chars + corners fly in (old: animateItemWithCorners) */
  function animateTitleWithCorners(el, o = {}) {
    const off = o.cornersOffset ?? -50;
    const parent = el.closest('section') || el.parentElement;
    gsap.set(el, { opacity: 0 });
    onView(parent, () => {
      const chars = splitTextPreserveHTML(el);
      gsap.set(el, { opacity: 1 });
      gsap.fromTo(chars, { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1, ease: 'power3.out', stagger: o.stagger ?? 0.05 });
      const c = $$('.corner', el);
      const d = { duration: o.durationCorners ?? 1.3, ease: 'power3.out' };
      if (c[0]) gsap.fromTo(c[0], { top: off, left: off }, { top: 0, left: 0, ...d });
      if (c[1]) gsap.fromTo(c[1], { top: off, right: off }, { top: 0, right: 0, ...d });
      if (c[2]) gsap.fromTo(c[2], { bottom: off, left: off }, { bottom: 0, left: 0, ...d });
      if (c[3]) gsap.fromTo(c[3], { bottom: off, right: off }, { bottom: 0, right: 0, ...d });
    });
  }

  /* counters (old: animateNumberFast) */
  function animateNumber(el, duration = 2000) {
    const text = el.textContent.trim();
    const m = text.match(/[\d,.]+/);
    if (!m) return;
    const target = parseFloat(m[0].replace(/,/g, ''));
    const prefix = text.slice(0, m.index);
    const suffix = text.slice(m.index + m[0].length);
    const t0 = performance.now();
    (function upd(now) {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.floor(eased * target).toLocaleString('en-US') + suffix;
      if (p < 1) requestAnimationFrame(upd);
      else el.textContent = prefix + target.toLocaleString('en-US') + suffix;
    })(t0);
  }

  /* ================== Animations ================== */
  function initAnimations() {
    if (!hasGSAP) { $$('.section-title').forEach((t) => (t.style.opacity = 1)); return; }

    // ---- Hero: title chars, vector logo letters, symposium, fees lines
    animateChars($('.main-title'), { duration: 1, stagger: 0.03 });

    const letters = $$('.hero__logo-letter');
    gsap.fromTo(letters, { scale: 0, opacity: 0, y: 40 },
      { scale: 1, opacity: 1, y: 0, duration: 1, ease: 'back.out(1.6)', stagger: 0.08, delay: 0.35 });
    gsap.fromTo('.hero__symposium', { opacity: 0, letterSpacing: 0, clipPath: 'inset(0 50% 0 50%)' },
      { opacity: 1, clipPath: 'inset(0 0% 0 0%)', duration: 1.1, ease: 'power3.out', delay: 0.9 });
    gsap.fromTo('.hero__btn', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 1.1 });
    animateChars($('.main-section__col-name'), { duration: 1, stagger: 0.04 });
    animateLines($('.main-section__col-info'), { duration: 1, stagger: 0.12, yFrom: 30 });

    // ---- Section titles with corners
    $$('.section-title').forEach((t) => {
      const fast = t.textContent.trim().length > 40;
      animateTitleWithCorners(t, { stagger: fast ? 0.008 : 0.05 });
    });

    // ---- Results: counters + vertical lines
    $$('.results__item-num').forEach((el) => onView(el, () => animateNumber(el, 2000), 0.2));
    $$('.results__item').forEach((item, i) => {
      gsap.fromTo(item, { '--line': 0 }, {
        '--line': 1, duration: 1, ease: 'power2.out', delay: (i % 3) * 0.12,
        scrollTrigger: { trigger: item, start: 'top 90%', once: true }
      });
      gsap.fromTo(item.children, { opacity: 0, y: 20 }, {
        opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.2 + (i % 3) * 0.12,
        scrollTrigger: { trigger: item, start: 'top 90%', once: true }
      });
    });

    // ---- Efficiency cards (old: y 500, scale 0 -> 1)
    gsap.fromTo('.efficiency__item', { y: 500, scale: 0, opacity: 0 }, {
      y: 0, scale: 1, opacity: 1, duration: 1.3, ease: 'power3.out', stagger: 0.3,
      scrollTrigger: { trigger: '.efficiency__content', start: 'top 80%', toggleActions: 'play none none none' }
    });
    gsap.fromTo('.efficiency__ribbon', { clipPath: 'polygon(0 20%, 0 0, 0 80%, 0 100%)' }, {
      clipPath: 'polygon(0 20%, 100% 0, 100% 80%, 0 100%)', duration: 0.9, ease: 'power2.inOut', stagger: 0.3, delay: 0.8,
      scrollTrigger: { trigger: '.efficiency__content', start: 'top 80%', once: true }
    });

    // ---- Days: buttons + first visible cards
    initDaysAnim();

    // ---- Price timeline (old: gray blocks -> stock -> descr -> text -> btn)
    const price = $('.price');
    if (price) {
      const gray = $$('.price__content-gray', price);
      const stock = $('.price__content-stock', price);
      const descr = $('.price__content-descr', price);
      const text = $('.price__content-text', price);
      const btn = $('.btn', price);
      gsap.set(gray, { opacity: 0 });
      gsap.set(descr, { scaleY: 0, transformOrigin: 'top center' });
      gsap.set(text, { opacity: 0, y: 40 });
      gsap.set(btn, { opacity: 0 });
      gsap.set(stock, { opacity: 0, scale: 0.4, rotate: -25 });
      gsap.timeline({ scrollTrigger: { trigger: price, start: 'top 75%', once: true } })
        .to(gray, { opacity: 1, duration: 0.6, ease: 'power2.out', stagger: 0.55 })
        .to(stock, { opacity: 1, scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2)' })
        .to(descr, { scaleY: 1, duration: 0.5, ease: 'power2.out' }, '-=0.2')
        .to(text, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '-=0.1')
        .to(btn, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, '-=0.1');
    }

    // ---- Speakers cards (old: team items y 120, scale .85)
    gsap.fromTo('.speakers__item', { y: 120, scale: 0.85, opacity: 0 }, {
      y: 0, scale: 1, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.25,
      scrollTrigger: { trigger: '.speakers__swiper', start: 'top 80%', once: true }
    });
    gsap.fromTo('.speakers__intro', { opacity: 0, y: 30 }, {
      opacity: 1, y: 0, duration: 0.8, ease: 'power2.out',
      scrollTrigger: { trigger: '.speakers__intro', start: 'top 85%', once: true }
    });

    // ---- Meet in Belgrade: big title chars + parallax bg
    const meet = $('.meet');
    if (meet) {
      const title = $('.meet__title', meet);
      gsap.set(title, { opacity: 0 });
      onView(meet, () => {
        gsap.set(title, { opacity: 1 });
        gsap.fromTo(splitTextPreserveHTML(title), { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.05 });
        animateLines($('.meet__date', meet), { stagger: 0.12, yFrom: 30 });
      }, 0.25);
      gsap.fromTo('.meet__bg', { yPercent: -6 }, {
        yPercent: 6, ease: 'none', scrollTrigger: { trigger: meet, start: 'top bottom', end: 'bottom top', scrub: true }
      });
      gsap.fromTo('.meet__spire', { yPercent: -6 }, {
        yPercent: 6, ease: 'none', scrollTrigger: { trigger: meet, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    // ---- FAQ items stagger
    const faqItems = $$('.faq__acc-item');
    gsap.set(faqItems, { opacity: 0, y: 40 });
    gsap.to(faqItems, {
      opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.15,
      scrollTrigger: { trigger: '.faq', start: 'top 75%', once: true }
    });

    // ---- Protocols pills
    gsap.fromTo('.protocols__item', { opacity: 0, y: 40, scale: 0.9 }, {
      opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: '.protocols__list', start: 'top 85%', once: true }
    });

    // ---- Footer (old theme, commented there — enabled here)
    const footer = $('.footer');
    gsap.fromTo([$('.footer__logo'), ...$$('.footer__nav li')], { opacity: 0, y: 30 }, {
      opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.08,
      scrollTrigger: { trigger: footer, start: 'top 85%', once: true }
    });
    gsap.fromTo('.footer__partner', { opacity: 0, y: 40 }, {
      opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.1,
      scrollTrigger: { trigger: '.footer__partners', start: 'top 95%', once: true }
    });
  }

  /* ================== Days: tabs + swiper + cards ================== */
  const daysSwipers = [];
  function initDaysSwipers() {
    if (typeof Swiper === 'undefined') return;
    $$('.days__content').forEach((content) => {
      const el = $('.days__swiper', content);
      const sw = new Swiper(el, {
        slidesPerView: 1.1,
        spaceBetween: 10,
        watchOverflow: true,
        observer: true,
        observeParents: true,
        navigation: content.classList.contains('days__content--active')
          ? { nextEl: '.days__swiper-wrapper-next', prevEl: '.days__swiper-wrapper-prev' } : false,
        breakpoints: { 768: { slidesPerView: 1.6, spaceBetween: 20 }, 1200: { slidesPerView: 2.1, spaceBetween: 25 } }
      });
      daysSwipers.push(sw);
    });
  }

  function bindDaysNav(index) {
    const next = $('.days__swiper-wrapper-next');
    const prev = $('.days__swiper-wrapper-prev');
    daysSwipers.forEach((sw, i) => {
      if (sw.navigation && sw.params.navigation) { sw.navigation.destroy(); sw.params.navigation = false; }
      if (i === index) {
        sw.params.navigation = { nextEl: next, prevEl: prev };
        sw.navigation.init(); sw.navigation.update();
        sw.update(); sw.slideTo(0, 0);
      }
    });
  }

  function initDaysAnim() {
    const section = $('.days');
    if (!section || !hasGSAP) return;
    const buttons = $$('.days__btns-btn, .days__tab', section);
    gsap.set(buttons, { opacity: 0, y: 15 });
    gsap.to(buttons, { opacity: 1, y: 0, stagger: 0.1, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: section, start: 'top 85%', once: true } });
    const items = $$('.days__content--active .days__content-item', section).slice(0, 3);
    gsap.set(items, { opacity: 0, y: 30 });
    gsap.to(items, { opacity: 1, y: 0, stagger: 0.15, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: section, start: 'top 80%', once: true } });
    gsap.fromTo('.days .slider-nav', { opacity: 0 }, { opacity: 1, duration: 0.6, scrollTrigger: { trigger: section, start: 'top 70%', once: true } });
  }

  function initDaysTabs() {
    const topButtons = $$('.days__btns-btn');
    const sideButtons = $$('.days__content-btns .days__content-btn');
    const contents = $$('.days__content');
    function setActive(index) {
      [...topButtons, ...sideButtons].forEach((b) => b.classList.remove('days__content-btn--active'));
      contents.forEach((c) => c.classList.remove('days__content--active'));
      topButtons[index] && topButtons[index].classList.add('days__content-btn--active');
      sideButtons[index] && sideButtons[index].classList.add('days__content-btn--active');
      contents[index] && contents[index].classList.add('days__content--active');
      bindDaysNav(index);
      if (hasGSAP) {
        const cards = $$('.days__content-item', contents[index]).slice(0, 3);
        gsap.fromTo(cards, { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.12, duration: 0.5, ease: 'power2.out' });
        ScrollTrigger && ScrollTrigger.refresh();
      }
      lenis && lenis.resize();
    }
    [topButtons, sideButtons].forEach((group) => group.forEach((btn, i) => btn.addEventListener('click', () => {
      if (!btn.classList.contains('days__content-btn--active')) setActive(i);
    })));
  }

  /* ================== Speakers swiper + popups ================== */
  function initSpeakers() {
    if (typeof Swiper !== 'undefined') {
      new Swiper('.speakers__swiper', {
        slidesPerView: 1.05, spaceBetween: 10, watchOverflow: true,
        navigation: { nextEl: '.speakers__swiper-wrapper-next', prevEl: '.speakers__swiper-wrapper-prev' },
        breakpoints: { 768: { slidesPerView: 1.15 }, 1200: { slidesPerView: 1.5 } }
      });
    }
    const popups = $$('.speakers-popup');
    const closeAll = () => { popups.forEach((p) => p.classList.remove('speakers-popup--active')); unlock(); };
    $$('.speakers__item-btn').forEach((btn) => btn.addEventListener('click', () => {
      closeAll();
      const p = $(`.speakers-popup[data-popup="${btn.dataset.popupOpen}"]`);
      if (p) { p.classList.add('speakers-popup--active'); lock(); $('.speakers-popup__close', p).focus({ preventScroll: true }); }
    }));
    $$('.speakers-popup__close').forEach((b) => b.addEventListener('click', closeAll));
    popups.forEach((p) => p.addEventListener('click', (e) => { if (e.target === p) closeAll(); }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  }

  /* ================== Scroll lock ================== */
  let locks = 0;
  function lock() { locks++; document.body.style.overflow = 'hidden'; lenis && lenis.stop(); }
  function unlock() { locks = Math.max(0, locks - 1); if (!locks) { document.body.style.overflow = ''; lenis && lenis.start(); } }

  /* ================== Registration popup (overlay) ================== */
  function initOverlay() {
    const overlay = $('.overlay');
    if (!overlay) return;
    const content = $('.overlay__content', overlay);
    const form = $('.form', overlay);
    const open = () => { overlay.classList.remove('overlay--hidden'); lock(); };
    const close = () => { if (!overlay.classList.contains('overlay--hidden')) { overlay.classList.add('overlay--hidden'); unlock(); } };
    $$('.js-overlay__btn-open').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); open(); }));
    $('.js-overlay__btn-close', overlay).addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (!content.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      $$('.form__input', form).forEach((inp) => {
        const bad = !inp.value.trim() || (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(inp.value)) || (inp.name === 'your-phone' && inp.value.replace(/\D/g, '').length < 7);
        inp.classList.toggle('is-invalid', bad); if (bad) ok = false;
      });
      const check = $('.form__check', form);
      const agreed = $('input[type="checkbox"]', form).checked;
      check.classList.toggle('is-invalid', !agreed); if (!agreed) ok = false;
      if (!ok) return;
      // TODO: when moving to WordPress, replace with Contact Form 7 submission.
      const btn = $('.form__submit', form);
      btn.textContent = 'Sent ✓';
      setTimeout(() => { close(); form.reset(); btn.textContent = 'Submit'; }, 1000);
    });
    $$('.form__input', form).forEach((i) => i.addEventListener('input', () => i.classList.remove('is-invalid')));

    // name: letters only; phone: digits, +, spaces, brackets, dashes (international)
    $$('input[name="your-name"]').forEach((f) => f.addEventListener('input', function () { this.value = this.value.replace(/[^a-zA-Zа-яА-ЯёЁ\s'-]/g, ''); }));
    $$('input[name="your-phone"]').forEach((f) => {
      f.addEventListener('focus', function () { if (!this.value) this.value = '+'; });
      f.addEventListener('input', function () { this.value = '+' + this.value.replace(/[^\d\s()-]/g, '').replace(/^\s+/, '').slice(0, 20); });
    });
  }

  /* ================== Burger ================== */
  function initBurger() {
    const burger = $('.burger');
    if (!burger) return;
    const open = () => { burger.classList.add('burger--active'); burger.setAttribute('aria-hidden', 'false'); lock(); };
    const close = () => { if (burger.classList.contains('burger--active')) { burger.classList.remove('burger--active'); burger.setAttribute('aria-hidden', 'true'); unlock(); } };
    $('.js-burger__btn-open').addEventListener('click', open);
    $('.js-burger__btn-close').addEventListener('click', close);
    $$('.burger a').forEach((a) => a.addEventListener('click', close));
    burger.addEventListener('click', (e) => { if (e.target === burger) close(); });
  }

  /* ================== FAQ accordion ================== */
  function initFaq() {
    $$('.faq__acc-item').forEach((item) => {
      const head = $('.faq__acc-head', item);
      head.setAttribute('aria-expanded', 'false');
      head.addEventListener('click', () => {
        const active = item.classList.toggle('faq__acc-item--active');
        head.setAttribute('aria-expanded', String(active));
      });
    });
  }

  /* ================== Header: hide on scroll down ================== */
  function initHeader() {
    const header = $('.header');
    if (!header) return;
    let last = 0, hidden = false;
    window.addEventListener('scroll', () => {
      const y = window.pageYOffset || document.documentElement.scrollTop;
      if (y > last && y > header.offsetHeight) { if (!hidden) { header.classList.add('header--hidden'); hidden = true; } }
      else if (hidden) { header.classList.remove('header--hidden'); hidden = false; }
      last = Math.max(0, y);
    }, { passive: true });
    document.addEventListener('mousemove', (e) => { if (e.clientY <= 80 && hidden) { header.classList.remove('header--hidden'); hidden = false; } });
  }

  /* ================== Language buttons ================== */
  function initLang() {
    const en = window.location.pathname.startsWith('/en') || document.documentElement.lang === 'en';
    $$(en ? '#lang-en' : '#lang-ru').forEach((b) => b.classList.add('header__lang-btn--active'));
  }

  /* ================== Smooth anchors ================== */
  function initAnchors() {
    $$('a[href^="#"]').forEach((link) => link.addEventListener('click', function (e) {
      const id = this.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      const offset = id === '#top' ? 0 : 100;
      scrollToY(Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset));
    }));
  }

  /* ================== Appear on scroll (old .animate-on-scroll) ================== */
  function initAppear() {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.05 });
    $$('.animate-on-scroll').forEach((el) => io.observe(el));
  }

  /* ================== Init ================== */
  document.addEventListener('DOMContentLoaded', () => {
    initLang();
    initHeader();
    initBurger();
    initOverlay();
    initFaq();
    initAnchors();
    initDaysSwipers();
    initDaysTabs();
    initSpeakers();
    initAppear();
    if (hasGSAP) {
      // hide hero pieces until the preloader leaves, then play
      gsap.set(['.main-title', '.hero__logo-letter', '.hero__symposium', '.hero__btn', '.main-section__col-name', '.main-section__col-info'], { opacity: 0 });
    }
    preloaderDone.then(() => {
      if (hasGSAP) gsap.set(['.main-title', '.main-section__col-name', '.main-section__col-info'], { opacity: 1 });
      initAnimations();
    });
  });
})();
