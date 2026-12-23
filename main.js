(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 860px)');
  /* Page language: index.html is English, ru.html is Russian. tx(en, ru) picks the text for this page. */
  const RU = document.documentElement.lang === 'ru';
  const tx = (en, ru) => (RU ? ru : en);

  /* Photos: each .jpg has small AVIF copies beside it (made by tools/make-avif.sh). Browsers without AVIF use the .jpg. */
  const avifSet = src => (src.includes('masterplan/') ? [800, 1600, 2400] : [800, 1600]).map(w => `${src.replace(/\.jpg$/, '')}-${w}.avif ${w}w`).join(', ');
  const setImg = (img, src) => { const s = img.previousElementSibling; if (s) s.srcset = avifSet(src); img.src = src; };
  const picture = (src, sizes) => `<picture><source type="image/avif" srcset="${avifSet(src)}" sizes="${sizes}"><img loading="lazy" src="${src}" alt=""></picture>`;
  /* If an AVIF copy is missing, fall back to the .jpg */
  document.addEventListener('error', e => { const s = e.target.previousElementSibling; if (e.target.tagName === 'IMG' && s && s.tagName === 'SOURCE') s.remove(); }, true);

  /* Header: switch pill style once past the hero */
  const header = $('#header');
  const hero = $('.hero');
  const darkSections = $$('.units, .footer');

  /* Menu */
  const menu = $('#menu'), openBtn = $('[data-menu-open]');
  $$('.menu__nav li').forEach((li, i) => li.style.setProperty('--i', i));
  const setMenu = open => {
    menu.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('[data-menu-close]').focus();
  };
  openBtn.addEventListener('click', () => setMenu(true));
  $('[data-menu-close]').addEventListener('click', () => setMenu(false));
  $$('.menu a[href^="#"]').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* Menu showcase: hovered link swaps the image and line */
  const mLinks = $$('.menu__nav a'), mImg = $('[data-menu-img]'), mBlurb = $('[data-menu-blurb]'), mCount = $('[data-menu-count]');
  let mActive = 0, mTimer;
  const showItem = i => {
    if (i === mActive) return;
    mActive = i;
    mLinks.forEach((a, j) => a.classList.toggle('is-active', j === i));
    mCount.textContent = `${String(i + 1).padStart(2, '0')} / ${String(mLinks.length).padStart(2, '0')}`;
    mImg.classList.add('is-swap'); mBlurb.classList.add('is-swap');
    clearTimeout(mTimer);
    mTimer = setTimeout(() => {
      setImg(mImg, mLinks[i].dataset.img); mBlurb.textContent = mLinks[i].dataset.blurb;
      mImg.classList.remove('is-swap'); mBlurb.classList.remove('is-swap');
    }, 200);
  };
  mLinks[0].classList.add('is-active');
  mLinks.forEach((a, i) => { a.addEventListener('mouseenter', () => showItem(i)); a.addEventListener('focus', () => showItem(i)); });

  /* Reveal */
  const revealer = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); revealer.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => revealer.observe(el));

  /* Sticky cards: caption follows the image in view */
  const cards = $$('[data-cards] .card');
  const num = $('[data-card-num]'), text = $('[data-card-text]');
  let current = 0;
  const cardObs = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const i = cards.indexOf(e.target);
    if (i === current) return;
    current = i;
    text.classList.add('is-swap');
    setTimeout(() => { num.textContent = i + 1; text.textContent = e.target.dataset.text; text.classList.remove('is-swap'); }, 250);
  }), { rootMargin: '-45% 0px -45% 0px' });
  cards.forEach(c => cardObs.observe(c));

  /* Hero slider: cross-fades the renders, autoplays while the hero is on screen.
     Paused by the button, while the controls are hovered or focused, in a hidden tab, and for reduced motion. */
  const heroSlides = $$('[data-hero-slide]'), heroBars = $$('[data-hero-go]'), heroPlay = $('[data-hero-play]');
  const HERO_MS = 6000;
  /* Slides 2 to 5 load after the page itself is ready */
  const loadSlides = () => $$('[data-src]', hero).forEach(img => { const s = img.previousElementSibling; s.srcset = s.dataset.srcset; img.src = img.dataset.src; img.removeAttribute('data-src'); });
  if (document.readyState === 'complete') loadSlides(); else addEventListener('load', loadSlides, { once: true });
  let heroAt = 0, heroT = null, heroPlaying = !reduced, heroHold = false;
  hero.style.setProperty('--hero-ms', HERO_MS + 'ms');
  const heroShow = i => {
    heroAt = (i + heroSlides.length) % heroSlides.length;
    heroSlides.forEach((img, k) => { img.classList.toggle('is-active', k === heroAt); img.toggleAttribute('aria-hidden', k !== heroAt); });
    heroBars.forEach((b, k) => { b.setAttribute('aria-selected', String(k === heroAt)); b.classList.toggle('is-done', k < heroAt); });
    $('[data-hero-num]').textContent = String(heroAt + 1).padStart(2, '0');
    $('[data-hero-cap]').textContent = heroSlides[heroAt].dataset.title;
    $('[data-hero-note]').textContent = heroSlides[heroAt].dataset.note;
    const heroLines = $$('.hero__title .line > span'), heads = (heroSlides[heroAt].dataset.head || '').split('|');
    if (heads.length === heroLines.length && heads.some((h, k) => heroLines[k].textContent !== h)) {
      heroLines.forEach((el, k) => { el.textContent = heads[k]; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    }
    heroTick();
  };
  function heroTick() {
    clearTimeout(heroT);
    const r = hero.getBoundingClientRect();
    const run = heroPlaying && !heroHold && !document.hidden && r.bottom > 120;
    const sel = heroBars[heroAt] && $('b', heroBars[heroAt]);
    if (sel) { sel.style.animation = 'none'; void sel.offsetWidth; sel.style.animation = ''; }
    hero.classList.toggle('is-playing', run);
    if (run) heroT = setTimeout(() => heroShow(heroAt + 1), HERO_MS);
  }
  heroBars.forEach((b, k) => b.addEventListener('click', () => heroShow(k)));
  $('[data-hero-prev]').addEventListener('click', () => heroShow(heroAt - 1));
  $('[data-hero-next]').addEventListener('click', () => heroShow(heroAt + 1));
  const heroCtl = $('.hero__slider');
  heroCtl.addEventListener('mouseenter', () => { heroHold = true; heroTick(); });
  heroCtl.addEventListener('mouseleave', () => { heroHold = false; heroTick(); });
  heroCtl.addEventListener('focusin', () => { heroHold = true; heroTick(); });
  heroCtl.addEventListener('focusout', () => { heroHold = false; heroTick(); });
  const setHeroPlay = () => { heroPlay.setAttribute('aria-pressed', String(heroPlaying)); heroPlay.setAttribute('aria-label', heroPlaying ? tx('Pause slideshow', 'Остановить слайд-шоу') : tx('Play slideshow', 'Запустить слайд-шоу')); heroPlay.classList.toggle('is-paused', !heroPlaying); };
  heroPlay.addEventListener('click', () => { heroPlaying = !heroPlaying; setHeroPlay(); heroTick(); });
  let heroVisible = true;
  setInterval(() => { const v = hero.getBoundingClientRect().bottom > 120; if (v !== heroVisible) { heroVisible = v; heroTick(); } }, 1000);
  document.addEventListener('visibilitychange', heroTick);
  let heroSwipe = null;
  hero.addEventListener('touchstart', e => { heroSwipe = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', e => { if (heroSwipe === null) return; const dx = e.changedTouches[0].clientX - heroSwipe; heroSwipe = null; if (Math.abs(dx) > 50) heroShow(heroAt + (dx < 0 ? 1 : -1)); }, { passive: true });
  setHeroPlay();
  heroTick();

  /* Scroll-driven effects: parallax, horizontal track, timeline */
  const parallax = $$('[data-parallax]');
  const hs = $('[data-hscroll]'), hsTrack = $('[data-hscroll-track]');
  const tl = $('[data-timeline]'), tlFill = $('[data-timeline-fill]'), tlItems = $$('.timeline__list li');

  const frame = () => {
    const vh = innerHeight;
    const overDark = darkSections.some(s => { const r = s.getBoundingClientRect(); return r.top < 70 && r.bottom > 70; });
    const pastHero = hero.getBoundingClientRect().bottom < 80;
    header.classList.toggle('is-scrolled', pastHero);
    header.classList.toggle('is-light', pastHero && !overDark);

    if (!reduced) parallax.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0, ${p * -8}%, 0)`;
    });

    if (!mobile.matches) {
      const r = hs.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
      const max = hsTrack.scrollWidth - innerWidth;
      hsTrack.style.transform = `translate3d(${-p * max}px, 0, 0)`;
    }

    if (tl) {
      const tr = tl.getBoundingClientRect();
      const tp = Math.min(1, Math.max(0, (vh * 0.75 - tr.top) / (tr.height * 0.7)));
      tlFill.style.width = `${tp * 100}%`;
      tlItems.forEach((li, i) => li.classList.toggle('is-on', tp >= i / tlItems.length));
    }
  };
  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { frame(); ticking = false; }); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();

  /* Lightbox */
  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let list = [], idx = 0;
  const show = () => { const it = list[idx]; setImg(lbImg, it.src); lbImg.alt = it.alt; lbCap.textContent = it.cap; };
  const openLb = (items, i) => { list = items; idx = i; show(); lb.hidden = false; document.body.style.overflow = 'hidden'; $('[data-close]', lb).focus(); };
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; };
  const step = d => { idx = (idx + d + list.length) % list.length; show(); };
  $('[data-close]', lb).addEventListener('click', closeLb);
  $('[data-lb-prev]', lb).addEventListener('click', () => step(-1));
  $('[data-lb-next]', lb).addEventListener('click', () => step(1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  const item = (img, cap) => ({ src: img.src, alt: img.alt, cap: cap || img.alt });

  /* Show unit filmstrip: the current photo opens wide, the rest wait as narrow frames to its right.
     Arrows, swipe or a click on a narrow frame move along; a click on the wide one opens the album. */
  const strip = $('[data-su-track]'), rail = $('[data-su-rail]');
  const figs = $$('figure', strip);
  const suCount = $('[data-su-count]');
  let suAt = 0;
  const suGo = i => {
    suAt = Math.max(0, Math.min(figs.length - 1, i));
    rail.style.setProperty('--su-at', suAt);
    figs.forEach((f, k) => { f.classList.toggle('is-active', k === suAt); f.classList.toggle('is-past', k < suAt); });
    suCount.textContent = `${String(suAt + 1).padStart(2, '0')} / ${String(figs.length).padStart(2, '0')}`;
    $('[data-su-prev]').disabled = suAt === 0;
    autoplay();
  };
  $('[data-su-prev]').addEventListener('click', () => suGo(suAt - 1));
  $('[data-su-next]').addEventListener('click', () => suGo(suAt === figs.length - 1 ? 0 : suAt + 1));

  /* Autoplay: one photo every few seconds, back to the first after the last.
     Pauses while hovered, focused, touched, off screen, in a hidden tab or with the album open; off for reduced motion. */
  const AUTO_MS = 4500, playBtn = $('[data-su-play]'), bar = $('[data-su-progress]');
  let playing = !reduced, autoT = null, suInView = false, suHold = false, suTour = false;
  const setPlayBtn = () => { playBtn.setAttribute('aria-pressed', String(playing)); playBtn.setAttribute('aria-label', playing ? tx('Pause slideshow', 'Остановить слайд-шоу') : tx('Play slideshow', 'Запустить слайд-шоу')); playBtn.classList.toggle('is-paused', !playing); };
  const stripInView = () => { const r = strip.getBoundingClientRect(); return r.bottom > innerHeight * .25 && r.top < innerHeight * .75; };
  function autoplay() {
    clearTimeout(autoT);
    const albumEl = document.getElementById('album');
    suInView = stripInView();
    const run = playing && !suTour && suInView && !suHold && !document.hidden && (!albumEl || albumEl.hidden);
    bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    bar.parentElement.classList.toggle('is-running', run);
    if (run) autoT = setTimeout(() => suGo(suAt === figs.length - 1 ? 0 : suAt + 1), AUTO_MS);
  }
  const hold = on => { suHold = on; autoplay(); };
  strip.addEventListener('mouseenter', () => hold(true));
  strip.addEventListener('mouseleave', () => hold(false));
  strip.addEventListener('focusin', () => hold(true));
  strip.addEventListener('focusout', () => hold(false));
  playBtn.addEventListener('click', () => { playing = !playing; setPlayBtn(); autoplay(); });
  document.addEventListener('visibilitychange', autoplay);
  addEventListener('scroll', () => { const v = stripInView(); if (v !== suInView) { suInView = v; autoplay(); } }, { passive: true });
  setInterval(() => { const v = stripInView(); if (v !== suInView) { suInView = v; autoplay(); } }, 1000);
  setPlayBtn();

  /* Swipe (touch) or drag (mouse) to move one photo; a real drag does not count as a click */
  let swipe = null;
  strip.addEventListener('pointerdown', e => { swipe = { x: e.clientX, y: e.clientY, moved: false }; if (e.pointerType !== 'mouse') hold(true); });
  addEventListener('pointermove', e => { if (swipe && Math.abs(e.clientX - swipe.x) > 8) swipe.moved = true; });
  addEventListener('pointerup', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y, moved = swipe.moved, touch = e.pointerType !== 'mouse';
    swipe = null;
    if (moved && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { suGo(suAt + (dx < 0 ? 1 : -1)); strip.addEventListener('click', ev => ev.stopPropagation(), { capture: true, once: true }); }
    if (touch) setTimeout(() => hold(false), 1500);
  });
  suGo(0);

  /* Photos / 360° tour tabs. The tour iframe loads only when its tab is first opened. */
  const suSec = $('#showunit'), suTabs = $$('[data-su-tab]'), tourPanel = $('#su-tour'), tourFrame = $('iframe', tourPanel);
  const suProgress = $('.strip-progress');
  const showSuTab = (name, focus) => {
    suTour = name === 'tour';
    suTabs.forEach(t => { const on = t.dataset.suTab === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    strip.hidden = suTour; suProgress.hidden = suTour; tourPanel.hidden = !suTour;
    suSec.classList.toggle('is-tour', suTour);
    if (suTour && !tourFrame.getAttribute('src')) tourFrame.src = tourFrame.dataset.src;
    autoplay();
  };
  suTabs.forEach((t, i) => {
    t.addEventListener('click', () => showSuTab(t.dataset.suTab));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      showSuTab(suTabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + suTabs.length) % suTabs.length].dataset.suTab, true);
    });
  });

  /* Header button: opens the 360° tour tab and scrolls to it */
  $('[data-tour-open]').addEventListener('click', e => {
    e.preventDefault();
    showSuTab('tour');
    $('.su-tabs').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    $('[data-su-tab="tour"]').focus({ preventScroll: true });
  });

  /* Album pop-up: show units and sales gallery, grouped by the caption text before " · " */
  const album = $('#album'), aImg = $('[data-album-img]', album), aCap = $('[data-album-cap]', album), aCount = $('[data-album-count]', album);
  const shots = figs.map(f => { const img = $('img', f), [group, room] = $('figcaption', f).textContent.split(' · '); return { src: img.src, alt: img.alt, group, room }; });
  const albumGroups = [...new Set(shots.map(s => s.group))];
  const pad2 = n => String(n).padStart(2, '0');
  let at = 0, lastFocus = null, albumSwapT;
  $('[data-album-tabs]', album).innerHTML = albumGroups.map(g => `<button type="button" role="tab" data-album-group="${g}">${g} <span>${shots.filter(s => s.group === g).length}</span></button>`).join('');
  $('[data-album-thumbs]', album).innerHTML = shots.map((s, i) => `<button type="button" data-album-thumb="${i}" aria-label="${s.group}, ${s.room}">${picture(s.src, '112px')}</button>`).join('');
  const albumTabs = $$('[data-album-group]', album), thumbs = $$('[data-album-thumb]', album);
  const render = () => {
    const s = shots[at];
    album.classList.add('is-swap');
    clearTimeout(albumSwapT);
    albumSwapT = setTimeout(() => { setImg(aImg, s.src); aImg.alt = s.alt; album.classList.remove('is-swap'); }, 120);
    aCap.innerHTML = `<b>${s.group}</b> · ${s.room}`;
    aCount.textContent = `${pad2(at + 1)} / ${pad2(shots.length)}`;
    albumTabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.albumGroup === s.group)));
    thumbs.forEach((t, i) => t.setAttribute('aria-current', String(i === at)));
    const strip2 = thumbs[at].parentElement;
    strip2.scrollTo({ left: thumbs[at].offsetLeft - (strip2.clientWidth - thumbs[at].offsetWidth) / 2 });
  };
  const go = i => { at = (i + shots.length) % shots.length; render(); };
  const openAlbum = i => { lastFocus = document.activeElement; at = i; album.hidden = false; document.body.style.overflow = 'hidden'; render(); $('[data-album-close]', album).focus(); autoplay(); };
  const closeAlbum = () => { album.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); autoplay(); };
  figs.forEach((f, i) => {
    f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', `${shots[i].group}, ${shots[i].room}`);
    const act = () => (i === suAt ? openAlbum(i) : suGo(i));
    f.addEventListener('click', act);
    f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });
  $('[data-album-open]').addEventListener('click', () => openAlbum(0));
  $('[data-album-close]', album).addEventListener('click', closeAlbum);
  $('[data-album-prev]', album).addEventListener('click', () => go(at - 1));
  $('[data-album-next]', album).addEventListener('click', () => go(at + 1));
  albumTabs.forEach(t => t.addEventListener('click', () => go(shots.findIndex(s => s.group === t.dataset.albumGroup))));
  thumbs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  album.addEventListener('click', e => { if (e.target === album || e.target.matches('[data-album-stage]')) closeAlbum(); });
  addEventListener('keydown', e => {
    if (album.hidden) return;
    if (e.key === 'Escape') closeAlbum();
    if (e.key === 'ArrowLeft') go(at - 1);
    if (e.key === 'ArrowRight') go(at + 1);
  });
  let swipeX = null;
  const stage = $('[data-album-stage]', album);
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') swipeX = e.clientX; });
  stage.addEventListener('pointerup', e => { if (swipeX === null) return; const dx = e.clientX - swipeX; swipeX = null; if (Math.abs(dx) > 40) go(at + (dx < 0 ? 1 : -1)); });

  /* Unit tabs */
  const tabs = $$('[data-unit]');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', String(x === t)));
    $$('[data-panel]').forEach(p => { const on = p.dataset.panel === t.dataset.unit; p.hidden = !on; p.classList.toggle('is-active', on); });
  }));
  $$('.unit figure').forEach(f => f.addEventListener('click', () => openLb([item($('img', f))], 0)));

  const WHATSAPP = '66846907688'; // sales WhatsApp number (country code, no +)

  /* Masterplan: floors, clickable residences and detail card */
  const plan = $('[data-floor-plan]'), planImg = $('[data-plan-img]'), spots = $('[data-spots]');
  const floors = $$('[data-floor]');
  const floorName = b => b.dataset.floor === 'g' ? tx('ground floor', 'этаж G') : tx(`floor ${b.dataset.floor}`, `этаж ${b.dataset.floor}`);
  const TYPES = {
    studio: { name: 'Studio', size: '≈ 36 m²', swatch: '#e3cf55', plan: 'studio',
      intro: 'Open living and sleeping area with a kitchenette, a bathroom and a balcony.',
      rooms: [['Living + bedroom', '26.16 m²'], ['Bathroom', '4.00 m²'], ['Balcony', '5.60 m²']] },
    '1bed': { name: '1 Bedroom', size: '≈ 54 m²', swatch: '#5fc4c8', plan: '1-bedroom',
      intro: 'Kitchen, living and dining area, and a separate bedroom with access to the balcony.',
      rooms: [['Living area', '29.70 m²'], ['Bedroom', '13.86 m²'], ['Bathroom', '4.81 m²'], ['Balcony', '5.40 m²']] },
    '2bed': { name: '2 Bedrooms', size: '≈ 90 m²', swatch: '#9b86c9', plan: '2-bedroom',
      intro: 'A spacious family layout with an open living and kitchen area and two balconies.',
      rooms: [['Living + kitchen', '33.22 m²'], ['Master bedroom', '22.32 m²'], ['Bedroom', '13.02 m²'], ['Bathrooms', '5.94 + 4.90 m²'], ['Balconies', '5.46 + 5.58 m²']] },
    '3bed': { name: '3 Bedrooms', size: '≈ 94 m²', swatch: '#4f7fd0', plan: '3-bedroom',
      intro: 'Corner residence with three bedrooms, two bathrooms and a large balcony.',
      rooms: [['Living + kitchen', '33.13 m²'], ['Master bedroom', '13.02 m²'], ['Bedrooms', '12.60 + 10.50 m²'], ['Bathrooms', '5.58 + 5.60 m²'], ['Balcony', '12.71 m²']] }
  };
  if (RU) {
    Object.assign(TYPES.studio, { name: 'Студия', size: '≈ 36 м²',
      intro: 'Открытая гостиная-спальня с мини-кухней, ванной комнатой и балконом.',
      rooms: [['Гостиная + спальня', '26,16 м²'], ['Ванная', '4,00 м²'], ['Балкон', '5,60 м²']] });
    Object.assign(TYPES['1bed'], { name: '1 спальня', size: '≈ 54 м²',
      intro: 'Кухня, гостиная и столовая зона, а также отдельная спальня с выходом на балкон.',
      rooms: [['Гостиная', '29,70 м²'], ['Спальня', '13,86 м²'], ['Ванная', '4,81 м²'], ['Балкон', '5,40 м²']] });
    Object.assign(TYPES['2bed'], { name: '2 спальни', size: '≈ 90 м²',
      intro: 'Просторная семейная планировка с открытой гостиной-кухней и двумя балконами.',
      rooms: [['Гостиная + кухня', '33,22 м²'], ['Главная спальня', '22,32 м²'], ['Спальня', '13,02 м²'], ['Ванные', '5,94 + 4,90 м²'], ['Балконы', '5,46 + 5,58 м²']] });
    Object.assign(TYPES['3bed'], { name: '3 спальни', size: '≈ 94 м²',
      intro: 'Угловая резиденция с тремя спальнями, двумя ванными и большим балконом.',
      rooms: [['Гостиная + кухня', '33,13 м²'], ['Главная спальня', '13,02 м²'], ['Спальни', '12,60 + 10,50 м²'], ['Ванные', '5,58 + 5,60 м²'], ['Балкон', '12,71 м²']] });
  }
  // Sales status from the Wallaya price list (WRNH-Pricelist-21.12.26); every other residence is available.
  // TODO: update with each new price list (also the "Updated" date in index.html and ru.html).
  const STATUS_DATE = '2026-12-21';
  const STATUS_UPDATED = new Date(STATUS_DATE + 'T12:00').toLocaleDateString(tx('en-GB', 'ru-RU'), { day: 'numeric', month: 'long', year: 'numeric' });
  const RESERVED = 'A312 A506 A509 A608 B214 B618 C205 C506'.split(' ');
  const SOLD = ('A204 A302 A303 A304 A306 A309 A402 A403 A406 A409 A410 A502 A503 A606 A607 A609 A610 A706 A707 A708 A709 B102 B104 B105 B108 '
    + 'B109 B110 B111 B112 B113 B114 B116 B117 B118 B119 B121 B201 B203 B204 B208 B210 B211 B212 B213 B216 B219 B221 B301 B302 B303 B304 '
    + 'B305 B306 B308 B310 B311 B312 B314 B316 B318 B319 B320 B321 B401 B403 B404 B405 B408 B410 B411 B412 B414 B416 B418 B419 B420 '
    + 'B421 B501 B502 B503 B504 B505 B506 B508 B510 B512 B514 B516 B520 B521 B619 B707 C101 C102 C103 C104 C105 C106 C107 C110 C201 '
    + 'C203 C204 C206 C207 C208 C303 C305 C306 C307 C308 C310 C403 C405 C406 C407 C408 C410 C505 C507 C510 C606 C607 C706').split(' ');
  const STATUS = tx({ available: 'Available', reserved: 'Reserved', sold: 'Sold' }, { available: 'Свободно', reserved: 'Бронь', sold: 'Продано' });
  const statusOf = id => SOLD.includes(id) ? 'sold' : RESERVED.includes(id) ? 'reserved' : 'available';

  // Residences on each floor plan, measured on a 1400 × 989 copy of the plan images.
  // Each entry: [unit number suffix, left, right, top, bottom, type]. The full number is building + floor + suffix.
  // Unit types from the Wallaya Residence website (wallayavillas.com/wallaya-residence, price list 27 Nov 2026).
  const B_TOP = [['06', 388, 478, '2bed'], ['05', 478, 517, 'studio'], ['04', 517, 572, '1bed'], ['03', 572, 607, 'studio'], ['02', 607, 662, '1bed'], ['01', 662, 700, 'studio'], ['21', 755, 793, 'studio'], ['20', 793, 848, '1bed'], ['19', 848, 885, 'studio'], ['18', 885, 938, '1bed']];
  const B_BOT = [['07', 388, 478, '2bed'], ['08', 478, 517, 'studio'], ['09', 517, 572, '1bed'], ['10', 572, 607, 'studio'], ['11', 607, 662, '1bed'], ['12', 662, 700, 'studio'], ['13', 700, 755, '1bed'], ['14', 755, 793, 'studio'], ['15', 793, 848, '1bed'], ['16', 848, 885, 'studio'], ['17', 885, 938, '1bed']];
  const bldgB = top => {
    const t = top ? B_TOP : B_TOP.filter(u => u[0] !== '01');
    const out = [...t.map(([n, x1, x2, ty]) => [n, x1, x2, 427, 500, ty]), ...B_BOT.map(([n, x1, x2, ty]) => [n, x1, x2, 512, 586, ty])];
    // Floor 7 has a service room in place of x01, so every number after it moves down by one
    return top ? out : out.map(u => [String(+u[0] - (+u[0] > 1 ? 1 : 0)).padStart(2, '0'), ...u.slice(1)]);
  };
  const C_SPOTS = { L1: [128, 215, 445, 515, '3bed'], L2: [135, 222, 520, 593, '2bed'], L3: [145, 228, 597, 640, '1bed'], L4: [150, 232, 644, 668, 'studio'], L5: [155, 238, 672, 716, '1bed'],
    R1: [238, 320, 432, 508, '3bed'], R2: [248, 322, 555, 582, 'studio'], R3: [250, 328, 586, 627, '1bed'], R4: [255, 332, 631, 659, 'studio'], R5: [258, 335, 662, 706, '1bed'], R6: [262, 338, 709, 740, 'studio'] };
  const bldgC = top => (top
    ? [['10', 'L1'], ['09', 'L2'], ['08', 'L3'], ['07', 'L4'], ['06', 'L5'], ['11', 'R1'], ['01', 'R2'], ['02', 'R3'], ['03', 'R4'], ['04', 'R5'], ['05', 'R6']]
    : [['09', 'L1'], ['08', 'L2'], ['07', 'L3'], ['06', 'L4'], ['05', 'L5'], ['10', 'R1'], ['01', 'R3'], ['02', 'R4'], ['03', 'R5'], ['04', 'R6']]
  ).map(([n, k]) => [n, ...C_SPOTS[k]]);
  const A_SPOTS = { L1: [1000, 1088, 428, 500, '3bed'], R1: [1092, 1185, 428, 500, '3bed'], L2: [1000, 1080, 505, 528, 'studio'], R2: [1100, 1185, 505, 530, 'studio'],
    R3: [1100, 1185, 535, 578, '1bed'], R4: [1100, 1185, 582, 624, '1bed'], R5: [1100, 1185, 630, 656, 'studio'], R6: [1100, 1185, 660, 733, '2bed'],
    L3: [1000, 1080, 582, 624, '1bed'], L4: [1000, 1080, 630, 655, 'studio'], L5: [1000, 1080, 659, 685, 'studio'], L6: [1000, 1080, 689, 733, '1bed'] };
  const bldgA = f => ({
    2: [['03', 'L1'], ['02', 'R1'], ['04', 'L2'], ['01', 'R2']],
    std: [['11', 'L1'], ['10', 'R1'], ['12', 'L2'], ['09', 'R2'], ['08', 'R3'], ['07', 'R4'], ['06', 'R5'], ['05', 'R6'], ['01', 'L3'], ['02', 'L4'], ['03', 'L5'], ['04', 'L6']],
    7: [['11', 'L1'], ['10', 'R1'], ['09', 'R2'], ['08', 'R3'], ['07', 'R4'], ['06', 'R5'], ['05', 'R6'], ['01', 'L3'], ['02', 'L4'], ['03', 'L5'], ['04', 'L6']]
  }[f === 2 || f === 7 ? f : 'std']).map(([n, k]) => [n, ...A_SPOTS[k]]);
  const tag = (b, f, list) => list.map(([n, ...rest]) => [`${b}${f}${n}`, ...rest]);
  const UNITS = { g: [] };
  for (let f = 1; f <= 7; f++) {
    UNITS[f] = [
      ...(f >= 2 ? tag('A', f, bldgA(f)) : []),
      ...tag('B', f, bldgB(f < 7)),
      ...tag('C', f, bldgC(f < 7))
    ];
  }
  const card = $('[data-unitcard]'), typesBox = $('[data-types]'), unitList = $('[data-unitlist]'), planStatus = $('[data-plan-status]'), floorTitle = $('[data-floor-title]');
  const uc = k => $(`[data-uc-${k}]`, card);
  let floor = '1', filter = null, swapT;
  // Open on the first available residence of the floor
  let picked = (UNITS[floor].find(u => statusOf(u[0]) === 'available') || UNITS[floor][0])[0];

  const showUnit = (id, fl) => {
    const u = (UNITS[fl] || []).find(x => x[0] === id); if (!u) return;
    const t = TYPES[u[5]];
    picked = id;
    $$('.spot, .unit-pill', plan.parentElement).forEach(s => s.setAttribute('aria-pressed', String(s.dataset.id === id)));
    const pill = $(`.unit-pill[data-id="${id}"]`, unitList);
    if (pill && unitList.offsetParent) unitList.scrollTo({ left: pill.offsetLeft - (unitList.clientWidth - pill.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    card.classList.add('is-swap');
    clearTimeout(swapT);
    swapT = setTimeout(() => {
      uc('id').textContent = tx(`Residence ${id}`, `Резиденция ${id}`);
      uc('name').textContent = t.name;
      uc('size').textContent = t.size;
      uc('loc').textContent = tx(`Building ${id[0]}, Floor ${fl}`, `Корпус ${id[0]}, этаж ${fl}`);
      const st = statusOf(id), n = +id.slice(2);
      uc('status').textContent = STATUS[st];
      uc('status').dataset.status = st;
      uc('pool').hidden = !(fl === '1' && ((id[0] === 'B' && n >= 7 && n <= 17) || (id[0] === 'C' && n <= 5)));
      uc('plan').closest('figure').hidden = !t.plan;
      if (t.plan) { setImg(uc('plan'), `assets/plans/2026-11/${t.plan}.jpg`); uc('plan').alt = tx(`${t.name}, ${t.size}: 3D floor plan with room sizes and interior renders`, `${t.name}, ${t.size}: 3D-планировка с площадями комнат и интерьерами`); }
      uc('intro').textContent = t.intro;
      uc('rooms').innerHTML = t.rooms.map(([n, a]) => `<li><span>${n}</span><span>${a}</span></li>`).join('');
      uc('ask').textContent = tx(`Ask about ${id}`, `Узнать о ${id}`);
      uc('ask').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(tx(`Hello, I'd like to know more about residence ${id} (${t.name}) at Wallaya Residence Nai Harn.`, `Здравствуйте! Хочу узнать больше о резиденции ${id} (${t.name}) в Wallaya Residence Nai Harn.`))}`;
      card.classList.remove('is-swap');
    }, 180);
  };

  const applyFilter = () => {
    $$('.spot', spots).forEach(s => s.classList.toggle('is-dim', !!filter && s.dataset.type !== filter));
    $$('.unit-pill', unitList).forEach(p => { p.hidden = !!filter && p.dataset.type !== filter; });
    unitList.scrollLeft = 0;
    $$('.type-chip', typesBox).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.type === filter)));
  };

  const drawSpots = fl => {
    const list = UNITS[fl] || [];
    spots.innerHTML = list.map(([id, x1, x2, y1, y2, t]) =>
      `<button type="button" class="spot is-${statusOf(id)}" data-id="${id}" data-type="${t}" aria-pressed="${id === picked}" aria-label="${tx('Residence', 'Резиденция')} ${id}, ${TYPES[t].name}, ${TYPES[t].size}, ${STATUS[statusOf(id)]}" style="left:${(x1 / 14).toFixed(2)}%;top:${(y1 / 9.89).toFixed(2)}%;width:${((x2 - x1) / 14).toFixed(2)}%;height:${((y2 - y1) / 9.89).toFixed(2)}%"><b aria-hidden="true">${id.slice(2)}</b></button>`).join('');
    unitList.innerHTML = [...list].sort((a, b) => a[0].localeCompare(b[0])).map(([id, , , , , t]) =>
      `<button type="button" class="unit-pill is-${statusOf(id)}" data-id="${id}" data-type="${t}" aria-pressed="${id === picked}"><b>${id}</b><span>${TYPES[t].name} · ${STATUS[statusOf(id)]}</span></button>`).join('');
    typesBox.innerHTML = Object.entries(TYPES).map(([k, t]) => {
      const n = list.filter(u => u[5] === k).length;
      return n ? `<button type="button" class="type-chip" data-type="${k}" aria-pressed="false"><i style="background:${t.swatch}"></i>${t.name} <small>· ${n}</small></button>` : '';
    }).join('');
    floorTitle.textContent = fl === 'g' ? tx('Ground floor · parking', 'Этаж G · парковка') : tx(`Floor ${fl}`, `Этаж ${fl}`);
    card.classList.toggle('is-empty', !list.length);
    const count = k => list.filter(u => statusOf(u[0]) === k).length;
    const pct = k => (count(k) / list.length * 100).toFixed(1);
    planStatus.innerHTML = list.length
      ? `<span class="plan-status__bar" aria-hidden="true">${Object.keys(STATUS).map(k => `<span class="is-${k}" style="width:${pct(k)}%"></span>`).join('')}</span>`
        + `<span class="plan-status__text"><span class="plan-status__keys">${Object.keys(STATUS).map(k => `<span class="is-${k}"><i></i><b>${count(k)}</b> ${STATUS[k].toLowerCase()}</span>`).join('')}</span><span>${Math.round(count('sold') / list.length * 100)}${tx(`% sold · updated ${STATUS_UPDATED}`, `% продано · обновлено ${STATUS_UPDATED}`)}</span></span>`
      : '';
    if (!list.length) {
      uc('id').textContent = tx('Ground floor', 'Этаж G');
      uc('name').textContent = tx('Parking and services', 'Парковка и сервисные помещения');
      uc('note').textContent = tx('There are no residences on this floor. Choose floors 1 to 7 to explore the residences.', 'На этом этаже нет резиденций. Выберите этаж с 1 по 7.');
    } else uc('note').textContent = tx('Tap any residence on the plan to see its details.', 'Нажмите на любую резиденцию на плане, чтобы увидеть подробности.');
    applyFilter();
  };

  spots.addEventListener('click', e => { const b = e.target.closest('.spot'); if (b) showUnit(b.dataset.id, floor); });
  // Small screens: a tap that just misses a residence picks the nearest one within reach
  plan.addEventListener('click', e => {
    if (e.target.closest('button, a')) return;
    let best = null, bestD = 28;
    $$('.spot', spots).forEach(s => {
      const r = s.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d < bestD) { bestD = d; best = s; }
    });
    if (best) showUnit(best.dataset.id, floor);
  });
  unitList.addEventListener('click', e => { const b = e.target.closest('.unit-pill'); if (b) showUnit(b.dataset.id, floor); });
  typesBox.addEventListener('click', e => { const c = e.target.closest('.type-chip'); if (!c) return; filter = filter === c.dataset.type ? null : c.dataset.type; applyFilter(); });

  floors.forEach(b => b.addEventListener('click', () => {
    floors.forEach(x => x.setAttribute('aria-selected', String(x === b)));
    const rail = b.parentElement;
    if (rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2 });
    floor = b.dataset.floor;
    setImg(planImg, `assets/masterplan/floor-${floor}.jpg`);
    planImg.alt = `${tx('Masterplan', 'Генплан')}, ${floorName(b)}`;
    filter = null;
    // Keep the same spot when changing floors (B104 → B204), else the first residence on the floor
    const list = UNITS[floor] || [];
    const same = list.find(u => u[0] === picked[0] + floor + picked.slice(2));
    if (list.length) picked = (same || list.find(u => u[0][0] === picked[0]) || list[0])[0];
    drawSpots(floor);
    if (list.length) showUnit(picked, floor);
    plan.style.animation = 'none'; plan.offsetHeight; plan.style.animation = '';
  }));
  // Masterplan viewer (pop-up): floor rail, zoom, unit dots and a detail card
  const dlg = $('[data-plan-dialog]');
  if (dlg && dlg.showModal) {
    const FLOORS = ['g', '1', '2', '3', '4', '5', '6', '7'];
    const RATIO = 1400 / 989;
    const stage = $('[data-mp-stage]', dlg), canvas = $('[data-mp-canvas]', dlg), mImg = $('[data-mp-img]', dlg);
    const mCard = $('[data-mp-card]', dlg), legend = $('[data-mp-legend]', dlg), zoomLabel = $('[data-mp-zoomlabel]', dlg);
    const wa = t => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
    const flName = f => (f === 'g' ? tx('Ground floor', 'Этаж G') : tx(`Floor ${f}`, `Этаж ${f}`));
    let mf = '1', zoom = 1, mSel = null;
    const floorBtns = FLOORS.map(f => {
      const li = document.createElement('li'), b = document.createElement('button');
      const all = UNITS[f] || [], n = all.filter(u => statusOf(u[0]) === 'available').length;
      b.type = 'button';
      b.setAttribute('aria-label', f === 'g' ? tx('Ground floor, parking and lobby', 'Этаж G, парковка и лобби') : tx(`Floor ${f}, ${n} of ${all.length} available`, `Этаж ${f}, свободно ${n} из ${all.length}`));
      b.innerHTML = `<b aria-hidden="true">${f === 'g' ? 'G' : f}</b><span class="mp__fl"><span class="mp__flrow"><strong>${flName(f)}</strong><span>${f === 'g' ? tx('Parking', 'Парковка') : n + ' / ' + all.length}</span></span><span class="mp__bar" aria-hidden="true"><i style="width:${all.length ? Math.round(n / all.length * 100) : 0}%"></i></span></span>`;
      b.addEventListener('click', () => setFloor(f));
      li.append(b); $('[data-mp-floors]', dlg).append(li);
      return b;
    });
    const fit = () => {
      const cs = getComputedStyle(stage);
      const w = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      // phones: fill the stage height and pan sideways, so the numbers stay readable
      const base = matchMedia('(max-width: 800px)').matches ? h * RATIO : Math.min(w, h * RATIO);
      const fw = Math.max(200, base) * zoom;
      canvas.style.width = fw + 'px';
      canvas.style.height = fw / RATIO + 'px';
      zoomLabel.textContent = Math.round(zoom * 100) + '%';
      $('[data-mp-zoom="-1"]', dlg).disabled = zoom <= 1;
      $('[data-mp-zoom="1"]', dlg).disabled = zoom >= 3;
    };
    const setZoom = z => {
      const cx = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth, cy = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
      zoom = z; fit();
      stage.scrollLeft = cx * stage.scrollWidth - stage.clientWidth / 2;
      stage.scrollTop = cy * stage.scrollHeight - stage.clientHeight / 2;
    };
    const showCard = u => {
      mSel = u;
      $$('.mp-dot', canvas).forEach(d => d.setAttribute('aria-pressed', String(!!u && d.dataset.id === u[0])));
      mCard.hidden = !u; legend.hidden = !!u;
      if (!u) return;
      const [id, , , , , type] = u, t = TYPES[type], st = statusOf(id);
      const dot = $(`.mp-dot[data-id="${id}"]`, canvas);
      if (dot && stage.scrollWidth > stage.clientWidth) stage.scrollLeft = dot.offsetLeft + canvas.offsetLeft - stage.clientWidth / 2;
      $('[data-mp-id]', dlg).textContent = id;
      $('[data-mp-where]', dlg).textContent = tx(`Building ${id[0]} · Floor ${mf}`, `Корпус ${id[0]} · этаж ${mf}`);
      const pill = $('[data-mp-status]', dlg);
      pill.textContent = STATUS[st]; pill.dataset.status = st;
      $('[data-mp-type]', dlg).textContent = t.name;
      $('[data-mp-size]', dlg).textContent = t.size;
      const cta = $('[data-mp-cta]', dlg);
      cta.href = wa(st === 'available'
        ? tx(`Hello, I'm interested in residence ${id} (${t.name}, Building ${id[0]}, floor ${mf}) at Wallaya Residence Nai Harn.`,
          `Здравствуйте! Меня интересует резиденция ${id} (${t.name}, корпус ${id[0]}, этаж ${mf}) в Wallaya Residence Nai Harn.`)
        : tx(`Hello, residence ${id} at Wallaya Residence Nai Harn is ${STATUS[st].toLowerCase()}. Please tell me about similar ${t.name.toLowerCase()} homes.`,
          `Здравствуйте! Резиденция ${id} в Wallaya Residence Nai Harn уже ${st === 'sold' ? 'продана' : 'забронирована'}. Расскажите, пожалуйста, о похожих вариантах (${t.name}).`));
      cta.textContent = st === 'available' ? tx(`Ask about ${id}`, `Узнать о ${id}`) : st === 'reserved' ? tx('Join the waitlist', 'Встать в лист ожидания') : tx('Ask for similar homes', 'Похожие варианты');
      $('[data-mp-layout]', dlg).textContent = tx(`See the ${t.name.toLowerCase()} layout`, `Планировка: ${t.name}`);
    };
    const setFloor = f => {
      mf = f; zoom = 1; showCard(null);
      floorBtns.forEach((b, i) => b.setAttribute('aria-current', String(FLOORS[i] === f)));
      setImg(mImg, `assets/masterplan/floor-${f}.jpg`);
      mImg.alt = `${tx('Masterplan', 'Генплан')}, ${flName(f).toLowerCase()}`;
      $('[data-mp-title]', dlg).textContent = flName(f);
      $$('.mp-dot', canvas).forEach(d => d.remove());
      const here = UNITS[f] || [];
      here.forEach(u => {
        const [id, x1, x2, y1, y2, type] = u, st = statusOf(id);
        const d = document.createElement('button');
        d.type = 'button';
        d.className = `mp-dot is-${st}`;
        d.dataset.id = id;
        d.style.left = ((x1 + x2) / 2 / 14).toFixed(2) + '%';
        d.style.top = ((y1 + y2) / 2 / 9.89).toFixed(2) + '%';
        d.setAttribute('aria-label', `${id}, ${TYPES[type].name}, ${STATUS[st]}`);
        d.setAttribute('aria-pressed', 'false');
        d.innerHTML = `<i aria-hidden="true"></i><b aria-hidden="true">${id}</b>`;
        d.addEventListener('click', () => showCard(mSel === u ? null : u));
        canvas.append(d);
      });
      const n = here.filter(u => statusOf(u[0]) === 'available').length;
      legend.hidden = !here.length;
      $('[data-mp-sub]', dlg).innerHTML = f === 'g' ? tx('Parking, lobby and services', 'Парковка, лобби и сервисные помещения') : tx(`${n} of ${here.length} residences available<span class="mp__keys"> · Use ← → to change floor</span>`, `Свободно ${n} из ${here.length} резиденций<span class="mp__keys"> · Клавиши ← → меняют этаж</span>`);
      const fc = $('[data-mp-floorcta]', dlg);
      fc.textContent = f === 'g' ? tx('Ask about parking', 'Узнать о парковке') : tx(`Ask about floor ${f}`, `Узнать об этаже ${f}`);
      fc.href = wa(f === 'g'
        ? tx('Hello, I have a question about parking at Wallaya Residence Nai Harn.', 'Здравствуйте! У меня вопрос о парковке в Wallaya Residence Nai Harn.')
        : tx(`Hello, I'd like to know about the available residences on floor ${f} at Wallaya Residence Nai Harn.`, `Здравствуйте! Хочу узнать о свободных резиденциях на ${f}-м этаже Wallaya Residence Nai Harn.`));
      fit(); stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, 0);
    };
    $$('[data-mp-zoom]', dlg).forEach(b => b.addEventListener('click', () => {
      const d = +b.dataset.mpZoom;
      setZoom(d === 0 ? 1 : Math.min(3, Math.max(1, zoom + d * 0.5)));
    }));
    $('[data-mp-cardclose]', dlg).addEventListener('click', () => showCard(null));
    // "See the layout": close the viewer and show that residence in the unit detail below the plan
    $('[data-mp-layout]', dlg).addEventListener('click', () => {
      if (!mSel) return;
      const id = mSel[0];
      dlg.close();
      const fb = floors.find(b => b.dataset.floor === mf);
      if (fb && floor !== mf) fb.click();
      showUnit(id, mf);
      card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    });
    dlg.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.target.closest('.mp__zoom')) return;
      const i = FLOORS.indexOf(mf) + (e.key === 'ArrowRight' ? 1 : -1);
      if (i < 0 || i >= FLOORS.length) return;
      e.preventDefault(); setFloor(FLOORS[i]); floorBtns[i].focus();
    });
    window.addEventListener('resize', () => { if (dlg.open) fit(); });
    $('[data-plan-zoom]').addEventListener('click', () => {
      dlg.showModal();
      document.body.style.overflow = 'hidden';
      setFloor(floor);
      const u = (UNITS[floor] || []).find(x => x[0] === picked);
      if (u) showCard(u);
    });
    $('[data-dialog-close]', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => (document.body.style.overflow = ''));
  } else {
    $('[data-plan-zoom]').addEventListener('click', () => {
      const items = floors.map(b => ({ src: `assets/masterplan/floor-${b.dataset.floor}.jpg`, alt: `${tx('Masterplan', 'Генплан')}, ${floorName(b)}`, cap: `${tx('Masterplan', 'Генплан')}, ${floorName(b)}` }));
      openLb(items, floors.findIndex(b => b.getAttribute('aria-selected') === 'true'));
    });
  }
  uc('plan').closest('figure').addEventListener('click', () => openLb([item(uc('plan'), uc('plan').alt)], 0));

  // Floor stack: available residences per floor, as a count and a bar
  let totalAvail = 0;
  floors.forEach(b => {
    const list = UNITS[b.dataset.floor] || [];
    const avail = list.filter(u => statusOf(u[0]) === 'available').length;
    totalAvail += avail;
    $('[data-floor-avail]', b).textContent = list.length ? avail : '–';
    $('[data-floor-bar]', b).style.width = list.length ? `${Math.round(avail / list.length * 100)}%` : '0%';
    b.setAttribute('aria-label', list.length ? tx(`Floor ${b.dataset.floor}, ${avail} of ${list.length} residences available`, `Этаж ${b.dataset.floor}, свободно ${avail} из ${list.length} резиденций`) : tx('Ground floor, parking', 'Этаж G, парковка'));
  });
  $('[data-total-avail]').textContent = totalAvail;
  $('[data-status-date]').textContent = STATUS_UPDATED;
  const selFloor = floors.find(b => b.getAttribute('aria-selected') === 'true'), rail0 = selFloor.parentElement;
  if (rail0.scrollWidth > rail0.clientWidth) rail0.scrollLeft = selFloor.offsetLeft - (rail0.clientWidth - selFloor.offsetWidth) / 2;
  drawSpots(floor);
  showUnit(picked, floor);

  /* Gallery images open in lightbox */
  [$$('.hs'), $$('.cards .card'), $$('.amenities__media figure')].forEach(group => {
    const items = group.map(f => item($('img', f)));
    group.forEach((f, i) => { f.style.cursor = 'zoom-in'; f.addEventListener('click', () => openLb(items, i)); });
  });

  /* Forms → email. Entries are sent to the sales inbox through FormSubmit (formsubmit.co).
     The very first entry triggers an activation email to that inbox: click its link once and
     every entry after that arrives by email. */
  const FORM_EMAIL = 'wallayaresidence@gmail.com';
  const sendForm = async (form, subject, fields) => {
    const btn = $('button[type="submit"]', form), status = $('[data-form-status]', form);
    const d = new FormData(form);
    if (d.get('_honey')) return; // filled by bots only
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = tx('Sending…', 'Отправка…');
    status.classList.remove('is-error');
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${FORM_EMAIL}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: RU ? `[RU] ${subject}` : subject, _template: 'table', _captcha: 'false', ...fields, ...(RU ? { Language: 'Russian (reply in Russian)' } : {}) })
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) === 'false') throw new Error(out.message || res.status);
      status.textContent = tx('Thank you! Your message has been sent. The Wallaya team will reply soon.', 'Спасибо! Сообщение отправлено. Команда Wallaya скоро ответит.');
      form.reset();
    } catch (err) {
      status.classList.add('is-error');
      status.innerHTML = tx(`Sorry, the message could not be sent. Please email <a href="mailto:${FORM_EMAIL}">${FORM_EMAIL}</a> or <a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">chat on WhatsApp</a>.`,
        `Не удалось отправить сообщение. Напишите на <a href="mailto:${FORM_EMAIL}">${FORM_EMAIL}</a> или <a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">в WhatsApp</a>.`);
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  };

  $('[data-form]').addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(e.target);
    sendForm(e.target, `Website enquiry from ${d.get('name')}`, {
      Name: d.get('name'), Phone: d.get('phone') || '-', Message: d.get('message'),
      email: d.get('email'), // FormSubmit uses this as the reply-to address
      Form: 'Footer contact form'
    });
  });

  /* Phone quick-contact bar: shows once the hero is scrolled past, hides while the footer (with its forms) is on screen */
  const mbar = $('[data-mbar]');
  if (mbar && 'IntersectionObserver' in window) {
    let pastHero = false, atFoot = false;
    const syncBar = () => {
      const on = pastHero && !atFoot;
      mbar.classList.toggle('is-on', on);
      document.body.classList.toggle('has-mbar', on);
    };
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; syncBar(); }).observe($('.hero'));
    new IntersectionObserver(([e]) => { atFoot = e.isIntersecting; syncBar(); }).observe($('footer.footer'));
  }

  /* Footer card: Contact us | Request price list tabs (links to #pricelist open the price list tab) */
  const fcTabs = $$('[data-fc-tab]');
  const fcShow = (name, focus) => fcTabs.forEach(t => {
    const on = t.dataset.fcTab === name;
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    if (on && focus) t.focus();
  });
  fcTabs.forEach((t, i) => {
    t.addEventListener('click', () => fcShow(t.dataset.fcTab));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = fcTabs[(i + (e.key === 'ArrowRight' ? 1 : fcTabs.length - 1)) % fcTabs.length];
      fcShow(n.dataset.fcTab, true);
    });
  });
  $$('a[href="#pricelist"]').forEach(a => a.addEventListener('click', () => fcShow('price')));

  /* Request price list (lead form) */
  const plForm = $('[data-pricelist-form]');
  if (plForm) plForm.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(plForm);
    sendForm(plForm, `Price list request from ${d.get('name')}`, {
      Name: d.get('name'), Country: d.get('country') || '-', Phone: d.get('phone') || '-',
      'Interested in': d.get('type'), 'Foreign buyer': d.get('foreign') ? 'Yes' : 'No',
      email: d.get('email'), // FormSubmit uses this as the reply-to address
      Form: 'Request price list'
    });
  });

  /* Contact pop-up: opened by the "Contact us" buttons; sends the details by email */
  const cModal = $('#contact-modal'), cForm = $('[data-contact-form]', cModal);
  let cLast = null;
  const cFocusables = () => $$('button, a[href], input, textarea', cModal).filter(el => !el.disabled && el.offsetParent !== null);
  const openContact = e => {
    if (e) e.preventDefault();
    cLast = document.activeElement;
    cModal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('input[name="name"]', cModal).focus(), 60);
  };
  const closeContact = () => { cModal.hidden = true; document.body.style.overflow = ''; if (cLast) cLast.focus(); };
  $$('[data-contact-open]').forEach(b => b.addEventListener('click', openContact));
  $('[data-contact-close]', cModal).addEventListener('click', closeContact);
  cModal.addEventListener('click', e => { if (e.target === cModal) closeContact(); });
  cModal.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); closeContact(); }
    if (e.key === 'Tab') {
      const f = cFocusables(), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  cForm.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(cForm);
    sendForm(cForm, `Website enquiry from ${d.get('name')}${d.get('visit') ? ' (visit request)' : ''}`, {
      Name: d.get('name'), Phone: d.get('phone') || '-',
      'Interested in': d.get('type'), 'Book a visit': d.get('visit') ? 'Yes' : 'No', Message: d.get('message'),
      email: d.get('email'), // FormSubmit uses this as the reply-to address
      Form: 'Contact pop-up'
    });
  });

  /* Construction update: latest month first, any month from the grid.
     Photos: assets/img/construction/2026-MM.jpg (overview) and 2026-MM-2.jpg … -5.jpg. Run tools/make-avif.sh after adding them.
     Notes are written from the aerial photos only: ask the site team to confirm before launch.
     To add a month: add its photos and one line to BUILD_EN and to BUILD_RU below. */
  const BUILD_EN = [
    ['January', '29 January 2026', 'Site cleared and fenced. Foundation work begins.'],
    ['February', '2 March 2026', 'Building C: foundations under way.'],
    ['March', '29 March 2026', 'Building C: foundations complete, base poured.'],
    ['April', '28 April 2026', 'Building C: structure starts to rise.'],
    ['May', 'May 2026', 'Building B: foundations begin.'],
    ['June', '29 June 2026', 'Building B: foundations under way.'],
    ['July', '31 July 2026', 'Building C: lower level complete.'],
    ['August', '31 August 2026', 'Building B: base poured.'],
    ['September', '30 September 2026', 'Building B: base complete.'],
    ['October', '2 November 2026', 'Building C: next floor under way. Building A: digging begins.'],
    ['November', '30 November 2026', 'Buildings B and C: ground-floor structure rising.'],
    ['December', 'December 2026', 'Building B: ground-floor structure in place. Building A: foundations under way.']
  ];
  // Russian: the same months, in the same order (month name, date the photos were taken, note)
  const BUILD_RU = [
    ['Январь', '29 января 2026', 'Участок расчищен и огорожен. Начаты работы по фундаменту.'],
    ['Февраль', '2 марта 2026', 'Корпус C: идёт фундамент.'],
    ['Март', '29 марта 2026', 'Корпус C: фундамент готов, залито основание.'],
    ['Апрель', '28 апреля 2026', 'Корпус C: начинает расти каркас.'],
    ['Май', 'май 2026', 'Корпус B: начат фундамент.'],
    ['Июнь', '29 июня 2026', 'Корпус B: идёт фундамент.'],
    ['Июль', '31 июля 2026', 'Корпус C: нижний уровень готов.'],
    ['Август', '31 августа 2026', 'Корпус B: залито основание.'],
    ['Сентябрь', '30 сентября 2026', 'Корпус B: основание готово.'],
    ['Октябрь', '2 ноября 2026', 'Корпус C: идёт следующий этаж. Корпус A: начаты земляные работы.'],
    ['Ноябрь', '30 ноября 2026', 'Корпуса B и C: растёт каркас первого этажа.'],
    ['Декабрь', 'декабрь 2026', 'Корпус B: каркас первого этажа готов. Корпус A: идёт фундамент.']
  ];
  const BUILD = tx(BUILD_EN, BUILD_RU);
  const buildEl = $('[data-build]');
  if (buildEl) {
    const bImg = $('[data-build-img]', buildEl), bThumbs = $('[data-build-thumbs]', buildEl);
    const photos = k => { const mm = String(k + 1).padStart(2, '0'); return [`assets/img/construction/2026-${mm}.jpg`, ...[2, 3, 4, 5].map(n => `assets/img/construction/2026-${mm}-${n}.jpg`)]; };
    const LAST = BUILD.length - 1;
    const MONTHS = tx(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']);
    // Show the last 3 months with photos, then the next month as "Coming soon"
    const SHOW = 3, nk = BUILD.length % 12, ny = 2026 + Math.floor(BUILD.length / 12);
    const steps = [];
    for (let k = Math.max(0, BUILD.length - SHOW); k < BUILD.length; k++) steps.push({ k, label: BUILD[k][0].slice(0, 3), date: `${BUILD[k][0]} 2026`, sub: k === LAST ? tx('Latest update', 'Последнее') : tx('Update', 'Обновление') });
    steps.push({ next: true, label: MONTHS[nk].slice(0, 3), date: `${MONTHS[nk]} ${ny}`, sub: tx('Coming soon', 'Скоро') });
    const latest = steps.length - 2;
    let bStep = latest, bAt = LAST, bShot = 0;
    const photoEl = $('[data-build-photo]', buildEl), waitEl = $('[data-build-wait]', buildEl), ctaEl = $('[data-build-cta]', buildEl);
    const stepsEl = $('[data-build-steps]', buildEl), ctaText = ctaEl.textContent;
    stepsEl.style.setProperty('--n', steps.length);
    $('[data-build-fill]', buildEl).style.width = `${latest / (steps.length - 1) * 100}%`;
    const stepBtns = steps.map((st, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab');
      if (st.next) b.classList.add('is-next'); else if (st.k === LAST) b.classList.add('is-latest');
      b.setAttribute('aria-label', `${st.date}, ${st.sub.toLowerCase()}`);
      b.innerHTML = `<i aria-hidden="true"></i><span>${st.label}</span><small>${st.sub}</small>`;
      b.addEventListener('click', () => { bStep = i; if (!st.next) { bAt = st.k; bShot = 0; } bShow(); });
      stepsEl.append(b);
      return b;
    });
    stepsEl.addEventListener('keydown', e => {
      const to = e.key === 'ArrowRight' ? Math.min(bStep + 1, steps.length - 1) : e.key === 'ArrowLeft' ? Math.max(bStep - 1, 0) : e.key === 'Home' ? 0 : e.key === 'End' ? steps.length - 1 : -1;
      if (to < 0) return;
      e.preventDefault(); stepBtns[to].click(); stepBtns[to].focus();
    });
    const bShow = () => {
      const st = steps[bStep];
      stepBtns.forEach((b, i) => { b.setAttribute('aria-selected', String(i === bStep)); b.tabIndex = i === bStep ? 0 : -1; });
      buildEl.classList.toggle('is-next', !!st.next);
      bImg.hidden = !!st.next; waitEl.hidden = !st.next; bThumbs.hidden = !!st.next;
      if (st.next) {
        const name = MONTHS[nk];
        $('[data-build-visit]', buildEl).textContent = tx(`${name} photos after the end-of-month site visit`, `Фото за ${name.toLowerCase()} — после выезда на объект в конце месяца`);
        $('[data-build-kicker]', buildEl).hidden = false;
        $('[data-build-kicker]', buildEl).textContent = st.date;
        $('[data-build-title]', buildEl).textContent = tx('Coming soon', 'Скоро');
        $('[data-build-note]', buildEl).textContent = tx(`The ${name} update is coming soon. New aerial photos go up a few days after the end-of-month site visit. Leave your details and we will send them to you.`,
          `Обновление за ${name.toLowerCase()} скоро появится. Новые аэрофото публикуются через несколько дней после выезда на объект в конце месяца. Оставьте контакты, и мы пришлём их вам.`);
        ctaEl.textContent = tx('Get the next update', 'Получить следующее обновление');
        return;
      }
      ctaEl.textContent = ctaText;
      const [name, , note] = BUILD[bAt], list = photos(bAt);
      setImg(bImg, list[bShot]); bImg.alt = tx(`Aerial view of the Wallaya Residence site, ${name} 2026${bShot ? `, photo ${bShot + 1}` : ''}`, `Аэрофото стройплощадки Wallaya Residence, ${name.toLowerCase()} 2026${bShot ? `, фото ${bShot + 1}` : ''}`);
      $('[data-build-badge]', buildEl).textContent = `${bAt === LAST ? tx('Latest update', 'Последнее обновление') : `${name} 2026`} · ${bShot + 1} / ${list.length}`;
      // Only the latest month gets a kicker line
      $('[data-build-kicker]', buildEl).hidden = bAt !== LAST;
      $('[data-build-kicker]', buildEl).textContent = bAt === LAST ? tx('Latest update', 'Последнее обновление') : '';
      $('[data-build-title]', buildEl).textContent = `${name} 2026`;
      $('[data-build-note]', buildEl).textContent = note;
      bThumbs.innerHTML = list.map((src, i) => `<button type="button" data-build-shot="${i}" aria-label="${tx(`Photo ${i + 1} of ${list.length}`, `Фото ${i + 1} из ${list.length}`)}" aria-pressed="${i === bShot}">${picture(src, '160px')}</button>`).join('');
    };
    bThumbs.addEventListener('click', e => { const b = e.target.closest('[data-build-shot]'); if (b) { bShot = +b.dataset.buildShot; bShow(); } });
    photoEl.addEventListener('click', () => {
      if (steps[bStep].next) return;
      const [name] = BUILD[bAt];
      openLb(photos(bAt).map((src, i) => ({ src, alt: tx(`Wallaya Residence construction, ${name} 2026`, `Строительство Wallaya Residence, ${name.toLowerCase()} 2026`), cap: `${tx('Construction', 'Строительство')} · ${name} 2026 · ${i + 1} / 5` })), bShot);
    });
    bShow();
  }

  /* Concierge chat: a topic home screen and a conversation, in English, Russian or Chinese.
     Answers come from the facts on this page; anything else goes to WhatsApp. */
  const chat = $('[data-chat]');
  if (chat) {
    const panel = $('#chat-panel'), log = $('[data-chat-log]', chat), home = $('[data-chat-home]', chat);
    const toggle = $('[data-chat-toggle]', chat), backBtn = $('[data-chat-back]', chat), input = $('[data-chat-input]', chat);
    const topicsEl = $('[data-chat-topics]', chat), langsEl = $('[data-chat-langs]', chat);
    const smallScreen = matchMedia('(max-width: 520px)');
    const wa = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
    const avail = () => ($('[data-total-avail]') || {}).textContent || '153';
    const ICONS = {
      sizes: 'M3 20V9l9-6 9 6v11M9 20v-6h6v6', avail: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', plan: 'M3 6h18v13H3zM3 10h18M7 15h4', price: 'M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01',
      amen: 'M2 12c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2',
      where: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', visit: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'
    };
    const HOME = ['sizes', 'price', 'plan', 'amen', 'where', 'visit'];
    const RELATED = { sizes: ['price', 'visit'], avail: ['sizes', 'price'], plan: ['price', 'visit'], price: ['plan', 'visit'], amen: ['where', 'visit'], where: ['amen', 'visit'], visit: ['where', 'sizes'], fallback: ['sizes', 'visit'] };
    const T = {
      en: {
        ui: { title: 'Wallaya concierge', status: 'Usually replies instantly', kicker: 'Wallaya Residence · Nai Harn', hello: 'Hello. How can we help?', helloSub: 'Pick a topic for an instant answer, or type your own question.',
          label: 'Your message', placeholder: 'Ask anything…', send: 'Send message', person: 'Talk to a person on WhatsApp', launch: 'Ask Wallaya', next: 'Next:', typing: 'Typing',
          back: 'Back to topics', close: 'Close chat', langs: 'Language', open: 'Open concierge chat', shut: 'Close concierge chat' },
        topics: {
          sizes: { label: 'Residences', hint: 'Studio to 3 bedrooms', q: 'What sizes are the residences?', text: 'Four layouts, each with a balcony:',
            rows: [['Studio', '≈ 36 m²'], ['1 Bedroom', '≈ 54 m²'], ['2 Bedrooms', '≈ 90 m²'], ['3 Bedrooms', '≈ 94 m²']], ctas: [{ label: 'See plans', href: '#residences' }] },
          avail: { label: 'Availability', hint: () => `${avail()} of 285 left`, q: 'What is still available?', text: () => `${avail()} of 285 residences are available across Buildings A, B and C. Choose a floor on the masterplan to see each one.`,
            ctas: [{ label: 'Open masterplan', href: '#masterplan' }] },
          plan: { label: 'Payment plan', hint: '5 steps with the build', q: 'How does the payment plan work?', text: 'You pay in five steps as the build progresses:',
            rows: [['Contract signing', '30%'], ['Superstructure complete', '30%'], ['Architecture complete', '15%'], ['Furniture complete', '15%'], ['Transfer', '10%']] },
          price: { label: 'Prices', hint: 'Get the latest price list', q: 'How much are the residences?', text: 'Prices depend on the residence type and floor. The sales team will send you the current price list and availability.',
            ctas: [{ label: 'Ask on WhatsApp', wa: 'Hello, could you send me the current price list for Wallaya Residence Nai Harn?' }] },
          amen: { label: 'Amenities', hint: 'Pool, spa, rooftop yoga', q: 'What amenities are there?', text: 'Resort-style amenities for everyday life:',
            rows: [['Pool', '32 × 10 m'], ['Family', 'Children’s pool'], ['Rooftop', 'Yoga and meditation'], ['Wellbeing', 'Spa and fitness club'], ['Dining', 'Restaurant and terrace'], ['Work', 'Coworking and kids club']],
            ctas: [{ label: 'See amenities', href: '#amenities' }] },
          where: { label: 'Location', hint: '5 min to the beach', q: 'Where is Wallaya Residence?', text: 'On Phuket’s quiet southern tip, between Nai Harn and Rawai, five minutes from both beaches.',
            ctas: [{ label: 'Open map', href: '#location' }] },
          visit: { label: 'Book a visit', hint: 'Open 9:00–18:00', q: 'I’d like to book a visit', text: 'The show unit is at our Nai Harn sales gallery, open 9:00–18:00. Leave your details and the team will confirm a time.',
            ctas: [{ label: 'Book a visit', contact: true }, { label: 'WhatsApp', wa: 'Hello, I’d like to book a visit to the Wallaya Residence show unit.', ghost: true }] }
        },
        fallback: q => ({ text: 'Thank you. The Wallaya team can answer that best. Send your question to them on WhatsApp, ready to go:',
          ctas: [{ label: 'Send on WhatsApp', wa: `Hello, I have a question about Wallaya Residence Nai Harn: ${q}` }] })
      },
      ru: {
        ui: { title: 'Консьерж Wallaya', status: 'Обычно отвечает сразу', kicker: 'Wallaya Residence · Най Харн', hello: 'Здравствуйте! Чем помочь?', helloSub: 'Выберите тему, чтобы получить ответ сразу, или задайте свой вопрос.',
          label: 'Ваше сообщение', placeholder: 'Спросите что угодно…', send: 'Отправить сообщение', person: 'Написать менеджеру в WhatsApp', launch: 'Спросить Wallaya', next: 'Далее:', typing: 'Печатает',
          back: 'Назад к темам', close: 'Закрыть чат', langs: 'Язык', open: 'Открыть чат с консьержем', shut: 'Закрыть чат с консьержем' },
        topics: {
          sizes: { label: 'Резиденции', hint: 'От студии до 3 спален', q: 'Какие площади у резиденций?', text: 'Четыре планировки, у каждой есть балкон:',
            rows: [['Студия', '≈ 36 м²'], ['1 спальня', '≈ 54 м²'], ['2 спальни', '≈ 90 м²'], ['3 спальни', '≈ 94 м²']], ctas: [{ label: 'Планировки', href: '#residences' }] },
          avail: { label: 'Свободные', hint: () => `Осталось ${avail()} из 285`, q: 'Что ещё свободно?', text: () => `Свободно ${avail()} из 285 резиденций в корпусах A, B и C. Выберите этаж на генплане, чтобы увидеть каждую.`,
            ctas: [{ label: 'Открыть генплан', href: '#masterplan' }] },
          plan: { label: 'План оплаты', hint: '5 этапов по ходу стройки', q: 'Как устроен план оплаты?', text: 'Оплата в пять этапов по ходу строительства:',
            rows: [['Подписание договора', '30%'], ['Каркас здания готов', '30%'], ['Архитектурные работы', '15%'], ['Мебель установлена', '15%'], ['Передача объекта', '10%']] },
          price: { label: 'Цены', hint: 'Актуальный прайс-лист', q: 'Сколько стоят резиденции?', text: 'Цена зависит от типа резиденции и этажа. Отдел продаж пришлёт актуальный прайс-лист и список свободных вариантов.',
            ctas: [{ label: 'Спросить в WhatsApp', wa: 'Здравствуйте! Пришлите, пожалуйста, актуальный прайс-лист Wallaya Residence Nai Harn.' }] },
          amen: { label: 'Удобства', hint: 'Бассейн, спа, йога на крыше', q: 'Какая есть инфраструктура?', text: 'Удобства курортного уровня для повседневной жизни:',
            rows: [['Бассейн', '32 × 10 м'], ['Для семьи', 'Детский бассейн'], ['Крыша', 'Йога и медитация'], ['Здоровье', 'Спа и фитнес-клуб'], ['Питание', 'Ресторан и терраса'], ['Работа', 'Коворкинг и детский клуб']],
            ctas: [{ label: 'Смотреть удобства', href: '#amenities' }] },
          where: { label: 'Расположение', hint: '5 минут до пляжа', q: 'Где находится Wallaya Residence?', text: 'На тихом юге Пхукета, между Най Харном и Раваем, в пяти минутах от обоих пляжей.',
            ctas: [{ label: 'Открыть карту', href: '#location' }] },
          visit: { label: 'Записаться', hint: 'Открыто 9:00–18:00', q: 'Хочу записаться на просмотр', text: 'Демо-квартира находится в нашем офисе продаж в Най Харне, открыто с 9:00 до 18:00. Оставьте контакты, и команда подтвердит время.',
            ctas: [{ label: 'Записаться', contact: true }, { label: 'WhatsApp', wa: 'Здравствуйте! Хочу записаться на просмотр демо-квартиры Wallaya Residence.', ghost: true }] }
        },
        fallback: q => ({ text: 'Спасибо! На этот вопрос лучше ответит команда Wallaya. Отправьте его в WhatsApp, текст уже готов:',
          ctas: [{ label: 'Отправить в WhatsApp', wa: `Здравствуйте! У меня вопрос о Wallaya Residence Nai Harn: ${q}` }] })
      },
      zh: {
        ui: { title: 'Wallaya 礼宾助手', status: '通常即时回复', kicker: 'Wallaya Residence · 奈汉', hello: '您好，有什么可以帮您？', helloSub: '选择一个话题即可立即获得解答，也可以直接输入您的问题。',
          label: '您的消息', placeholder: '请输入您的问题…', send: '发送消息', person: '通过 WhatsApp 联系顾问', launch: '咨询 Wallaya', next: '接下来：', typing: '正在输入',
          back: '返回话题', close: '关闭对话', langs: '语言', open: '打开礼宾对话', shut: '关闭礼宾对话' },
        topics: {
          sizes: { label: '房型', hint: '开间至三居室', q: '房型面积有多大？', text: '共有四种户型，均带阳台：',
            rows: [['开间', '≈ 36 m²'], ['一居室', '≈ 54 m²'], ['两居室', '≈ 90 m²'], ['三居室', '≈ 94 m²']], ctas: [{ label: '查看户型图', href: '#residences' }] },
          avail: { label: '可售房源', hint: () => `285 套中剩 ${avail()} 套`, q: '还有哪些房源可售？', text: () => `A、B、C 三栋楼共 285 套，目前尚有 ${avail()} 套可售。在总平面图上选择楼层即可查看每一套。`,
            ctas: [{ label: '打开总平面图', href: '#masterplan' }] },
          plan: { label: '付款计划', hint: '随施工进度分 5 期', q: '付款计划是怎样的？', text: '随施工进度分五期付款：',
            rows: [['签订合同', '30%'], ['主体结构完工', '30%'], ['建筑工程完工', '15%'], ['家具安装完成', '15%'], ['交房', '10%']] },
          price: { label: '价格', hint: '获取最新价目表', q: '房价是多少？', text: '价格取决于房型和楼层。销售团队会为您发送最新价目表和可售房源。',
            ctas: [{ label: '通过 WhatsApp 咨询', wa: '您好，请发送 Wallaya Residence Nai Harn 的最新价目表。' }] },
          amen: { label: '配套设施', hint: '泳池、水疗、屋顶瑜伽', q: '有哪些配套设施？', text: '度假式配套，融入日常生活：',
            rows: [['泳池', '32 × 10 米'], ['亲子', '儿童泳池'], ['屋顶', '瑜伽与冥想'], ['养生', '水疗与健身俱乐部'], ['餐饮', '餐厅与露台'], ['办公', '共享办公与儿童俱乐部']],
            ctas: [{ label: '查看配套', href: '#amenities' }] },
          where: { label: '位置', hint: '距海滩 5 分钟', q: 'Wallaya Residence 在哪里？', text: '位于普吉岛宁静的南端，介于奈汉与拉威之间，距两处海滩均约五分钟车程。',
            ctas: [{ label: '打开地图', href: '#location' }] },
          visit: { label: '预约参观', hint: '开放时间 9:00–18:00', q: '我想预约参观', text: '样板房位于奈汉销售中心，开放时间 9:00–18:00。留下您的联系方式，团队会与您确认时间。',
            ctas: [{ label: '预约参观', contact: true }, { label: 'WhatsApp', wa: '您好，我想预约参观 Wallaya Residence 样板房。', ghost: true }] }
        },
        fallback: q => ({ text: '谢谢！这个问题由 Wallaya 团队解答更合适。点击下方按钮，通过 WhatsApp 发送您的问题：',
          ctas: [{ label: '通过 WhatsApp 发送', wa: `您好，我想咨询 Wallaya Residence Nai Harn：${q}` }] })
      }
    };
    const MATCH = [
      [/price|cost|how much|baht|thb|฿|цен|стоим|стоит|бат|价|多少钱|费用|泰铢/i, 'price'],
      [/visit|show ?unit|appointment|tour|see it|просмотр|визит|посмотреть|демо|запис|参观|看房|样板|预约/i, 'visit'],
      [/pay|instal|deposit|down ?payment|оплат|рассроч|взнос|депозит|плат[её]ж|付款|分期|首付|定金|订金/i, 'plan'],
      [/avail|left|sold|reserv|свобод|налич|доступн|продан|брон|可售|剩|售出|预订|房源/i, 'avail'],
      [/size|studio|bed|m²|sqm|square|layout|plan|площад|студи|спал|кв\.? ?м|метр|планиров|面积|开间|居室|卧|平米|平方|户型/i, 'sizes'],
      [/pool|gym|fitness|spa|yoga|amenit|facilit|kids|cowork|restaurant|бассейн|спортзал|фитнес|спа(?![а-яё])|йог|инфраструкт|удобств|дет|коворк|ресторан|泳池|游泳|健身|水疗|瑜伽|设施|配套|儿童|共享办公|餐厅/i, 'amen'],
      [/where|location|beach|nai harn|rawai|airport|map|где|располож|пляж|най харн|равай|раваи|аэропорт|карт|哪里|位置|海滩|奈汉|拉威|机场|地图/i, 'where']
    ];
    const navLang = (navigator.language || '').toLowerCase().slice(0, 2);
    let lang = RU ? 'ru' : localStorage.getItem('wallaya-chat-lang');
    if (!T[lang]) lang = T[navLang] ? navLang : 'en';
    const L = () => T[lang];
    const val = v => (typeof v === 'function' ? v() : v);

    /* The conversation is kept as data, so it can be redrawn in another language */
    let history = [], queue = Promise.resolve(), round = 0;
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
    const scrollEnd = () => { log.scrollTop = log.scrollHeight; };
    const answerOf = m => (m.key ? L().topics[m.key] : L().fallback(m.q));
    const drawUser = (m, fresh) => { const n = el('div', `chat__msg chat__msg--user${fresh ? ' is-new' : ''}`); n.append(el('div', 'chat__bubble', m.key ? L().topics[m.key].q : m.q)); return n; };
    const drawBot = (m, fresh, isLast) => {
      const a = answerOf(m), n = el('div', `chat__msg${fresh ? ' is-new' : ''}`), b = el('div', 'chat__bubble');
      b.append(el('p', '', val(a.text)));
      if (a.rows) { const dl = el('dl', 'chat__rows'); a.rows.forEach(([k, v]) => { const r = el('div'); r.append(el('dt', '', k), el('dd', '', v)); dl.append(r); }); b.append(dl); }
      if (a.ctas) {
        const row = el('div', 'chat__ctas');
        a.ctas.forEach(c => {
          const link = el('a', `chat__cta${c.ghost ? ' chat__cta--ghost' : ''}`, c.label);
          if (!c.ghost) link.append(svg('M5 12h14M13 6l6 6-6 6'));
          if (c.wa) { link.href = wa(c.wa); link.target = '_blank'; link.rel = 'noopener'; }
          else if (c.contact) { link.href = '#contact'; link.addEventListener('click', e => { setChat(false); openContact(e); const v = $('#contact-modal input[name="visit"]'); if (v) v.checked = true; }); }
          else { link.href = c.href; link.addEventListener('click', () => { if (smallScreen.matches) setChat(false); }); }
          row.append(link);
        });
        b.append(row);
      }
      n.append(b);
      if (isLast) {
        const next = el('div', 'chat__next'); next.append(el('span', '', L().ui.next));
        RELATED[m.key || 'fallback'].forEach(k => { const btn = el('button', '', L().topics[k].label); btn.type = 'button'; btn.addEventListener('click', () => ask(k)); next.append(btn); });
        n.append(next);
      }
      return n;
    };
    const redraw = () => {
      log.innerHTML = '';
      const lastBot = history.map(m => m.who).lastIndexOf('bot');
      history.forEach((m, i) => log.append(m.who === 'user' ? drawUser(m) : drawBot(m, false, i === lastBot)));
      scrollEnd();
    };
    const showScreen = screen => {
      const onChat = screen === 'chat';
      home.hidden = onChat; log.hidden = !onChat; backBtn.hidden = !onChat;
      if (onChat) scrollEnd();
    };
    const exchange = (user, bot) => {
      const r = round;
      showScreen('chat');
      queue = queue.then(() => new Promise(done => {
        if (r !== round) return done();
        $$('.chat__next', log).forEach(n => n.remove());
        history.push(user); log.append(drawUser(user, true));
        const t = el('div', 'chat__msg is-new'), b = el('div', 'chat__bubble'), dots = el('span', 'chat__typing');
        b.setAttribute('aria-label', L().ui.typing); dots.append(el('i'), el('i'), el('i')); b.append(dots); t.append(b);
        log.append(t); scrollEnd();
        setTimeout(() => { t.remove(); if (r === round) { history.push(bot); log.append(drawBot(bot, true, true)); scrollEnd(); } done(); }, reduced ? 0 : 550);
      }));
    };
    const ask = key => exchange({ who: 'user', key }, { who: 'bot', key });

    /* Interface text, topic cards and the language switch follow the current language */
    const applyLang = () => {
      const u = L().ui;
      chat.lang = lang;
      $$('[data-t]', chat).forEach(n => { n.textContent = u[n.dataset.t]; });
      input.placeholder = u.placeholder;
      $('.chat__send', chat).setAttribute('aria-label', u.send);
      backBtn.setAttribute('aria-label', u.back);
      $('[data-chat-close]', chat).setAttribute('aria-label', u.close);
      langsEl.setAttribute('aria-label', u.langs);
      $$('button', langsEl).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
      toggle.setAttribute('aria-label', panel.hidden ? u.open : u.shut);
      topicsEl.innerHTML = '';
      HOME.forEach(k => {
        const tp = L().topics[k], b = el('button', 'chat__topic'), ic = el('span', 'chat__icon'), txt = el('span');
        b.type = 'button'; ic.append(svg(ICONS[k])); txt.append(el('b', '', tp.label), el('small', '', val(tp.hint)));
        b.append(ic, txt); b.addEventListener('click', () => ask(k)); topicsEl.append(b);
      });
      redraw();
    };
    const setLang = next => { if (next === lang || !T[next]) return; lang = next; localStorage.setItem('wallaya-chat-lang', lang); applyLang(); };
    langsEl.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
    applyLang();

    $('[data-chat-form]', chat).addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim(); if (!q) return;
      input.value = '';
      if (/[一-鿿]/.test(q)) setLang('zh'); /* Typed in Chinese or Russian: answer in that language */
      else if (/[а-яё]/i.test(q)) setLang('ru');
      const hit = MATCH.find(([re]) => re.test(q));
      exchange({ who: 'user', q }, hit ? { who: 'bot', key: hit[1] } : { who: 'bot', q });
    });

    const setChat = open => {
      panel.hidden = !open;
      chat.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? L().ui.shut : L().ui.open);
      document.body.style.overflow = open && smallScreen.matches ? 'hidden' : '';
      if (open) { scrollEnd(); if (!smallScreen.matches) input.focus({ preventScroll: true }); else $('[data-chat-close]', chat).focus(); }
      else if (chat.contains(document.activeElement)) toggle.focus();
    };
    toggle.addEventListener('click', () => setChat(panel.hidden));
    $('[data-chat-close]', chat).addEventListener('click', () => setChat(false));
    backBtn.addEventListener('click', () => { showScreen('home'); $('.chat__topic', chat).focus(); });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setChat(false); } });
  }

  $('[data-year]').textContent = new Date().getFullYear();
})();
